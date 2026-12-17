/**
 * Stripe Billing: subscriptions that renew automatically, for visitors outside Zimbabwe.
 * Paynow (worker/routes/payments.ts) stays the provider for Zimbabwe.
 *
 * Rules this module keeps (from Stripe's integration plan for this site):
 * - Access is granted only from state retrieved fresh from Stripe, never from a browser redirect
 *   or a webhook payload, so duplicated, late or out-of-order events cannot leave stale access.
 * - Every handler is idempotent: payments are keyed by the Stripe invoice id (UNIQUE reference),
 *   subscriptions are upserted, and a checkout row is written before Stripe is called and its id
 *   is the idempotency key.
 * - Secrets are read from env only and never logged or returned.
 */
import Stripe from 'stripe';
import { PLANS, PLAN_RANK, type BillingPeriod, type PlanId } from '@shared/config';
import { audit, nowIso } from './db';
import { newId } from './crypto';
import { planAfterPayment } from './plan-change';
import { creditCommission, notify } from './teaching';
import { unavailable } from './errors';

export type PaidPlan = Exclude<PlanId, 'free'>;

/** Stripe "Training Services – Self-study Web-based": eligible for Managed Payments. */
export const STRIPE_TAX_CODE = 'txcd_20060058';
/** Access runs a little past the billing date so a renewal that settles minutes late never locks anyone out. */
export const RENEWAL_GRACE_MS = 2 * 86_400_000;
/** Subscription states that keep access. past_due = Stripe is still retrying the card. */
export const ACTIVE_STATUSES = new Set(['active', 'trialing', 'past_due']);

export const lookupKey = (plan: PaidPlan, period: BillingPeriod) => `${plan}_${period}`;

/** Reads "plus_monthly" style lookup keys back into a plan and period. */
export function parseLookupKey(key: string | null | undefined): { plan: PaidPlan; period: BillingPeriod } | null {
  const m = /^(plus|academy)_(monthly|yearly)$/.exec(key ?? '');
  return m ? { plan: m[1] as PaidPlan, period: m[2] as BillingPeriod } : null;
}

export const stripeConfigured = (env: Env) => !!env.STRIPE_SECRET_KEY;
export const stripeTestMode = (env: Env) => (env.STRIPE_SECRET_KEY ?? '').startsWith('sk_test_') || (env.STRIPE_SECRET_KEY ?? '').startsWith('rk_test_');

/**
 * Who may use Stripe checkout right now. With a test key only admins can (so the live site never
 * sends real customers to a sandbox); STRIPE_CHECKOUT can force "off" or "admins".
 */
export function stripeOpenTo(env: Env): 'everyone' | 'admins' | 'nobody' {
  if (!stripeConfigured(env) || env.STRIPE_CHECKOUT === 'off') return 'nobody';
  if (env.STRIPE_CHECKOUT === 'admins' || stripeTestMode(env)) return 'admins';
  return 'everyone';
}

/**
 * Plans that can be bought by card. Managed Payments only covers self-study training, so Academy
 * (live classes) stays off card checkout in production until its tax set-up is decided:
 * STRIPE_CARD_PLANS="plus". Unset means every paid plan (sandbox and tests).
 */
export function stripeCardPlans(env: Env): ('plus' | 'academy')[] {
  const all = ['plus', 'academy'] as const;
  if (!env.STRIPE_CARD_PLANS?.trim()) return [...all];
  const wanted = new Set(env.STRIPE_CARD_PLANS.split(',').map((x) => x.trim().toLowerCase()));
  return all.filter((p) => wanted.has(p));
}

export function stripeClient(env: Env): Stripe {
  if (!env.STRIPE_SECRET_KEY) throw unavailable('Card payments are being set up. Please try again soon.');
  const base = env.STRIPE_API_BASE ? new URL(env.STRIPE_API_BASE) : null; // tests point this at a local mock
  return new Stripe(env.STRIPE_SECRET_KEY, {
    httpClient: Stripe.createFetchHttpClient(),
    maxNetworkRetries: 2,
    appInfo: { name: 'Global AI Academy', url: 'https://skurulearning.com' },
    ...(base ? { host: base.hostname, port: Number(base.port || (base.protocol === 'https:' ? 443 : 80)), protocol: base.protocol.replace(':', '') as 'http' | 'https' } : {}),
  });
}

export const webhookCrypto = Stripe.createSubtleCryptoProvider();

const idOf = (x: string | { id: string } | null | undefined) => (typeof x === 'string' ? x : x?.id ?? null);
const iso = (unixSeconds: number | null | undefined) => (unixSeconds ? new Date(unixSeconds * 1000).toISOString() : null);

/** The billing date that ends the current period: on the items in current API versions, on the subscription in older ones. */
export function periodEndOf(sub: Stripe.Subscription): number | null {
  const fromItems = sub.items?.data?.map((i) => i.current_period_end).filter((n): n is number => typeof n === 'number');
  if (fromItems?.length) return Math.max(...fromItems);
  const legacy = (sub as unknown as { current_period_end?: number }).current_period_end;
  return typeof legacy === 'number' ? legacy : null;
}

/** Plan and period of a subscription, from its price's lookup key (portal plan changes keep this right), else its metadata. */
export function planOfSubscription(sub: Stripe.Subscription): { plan: PaidPlan; period: BillingPeriod } | null {
  for (const item of sub.items?.data ?? []) {
    const parsed = parseLookupKey(item.price?.lookup_key);
    if (parsed) return parsed;
  }
  const meta = sub.metadata ?? {};
  return parseLookupKey(meta.plan && meta.period ? `${meta.plan}_${meta.period}` : null);
}

/**
 * The plan and end date a user should have, given one of their Stripe subscriptions.
 * Never takes away anything else they hold: a higher plan that is still running stays, and an
 * end date further out (an admin grant, a Paynow payment) is kept.
 */
export function accessFromSubscription(
  current: { plan: PlanId; plan_expires_at: string | null },
  sub: { plan: PaidPlan; status: string; periodEnd: number | null; endedAt: number | null },
  now: number = Date.now(),
): { plan: PlanId; expiresAt: string | null } | null {
  const currentEnd = current.plan_expires_at ? Date.parse(current.plan_expires_at) : null;
  const currentActive = current.plan !== 'free' && (currentEnd === null || currentEnd > now);
  if (ACTIVE_STATUSES.has(sub.status) && sub.periodEnd) {
    const until = sub.periodEnd * 1000 + RENEWAL_GRACE_MS;
    if (currentActive && PLAN_RANK[current.plan] > PLAN_RANK[sub.plan]) return null; // a higher plan is running: leave it
    if (currentActive && current.plan === sub.plan && (currentEnd === null || currentEnd >= until)) return null; // already covered
    return { plan: sub.plan, expiresAt: new Date(until).toISOString() };
  }
  // Ended (cancelled now, or unpaid after Stripe's retries): stop the access this subscription gave.
  if (['canceled', 'unpaid', 'incomplete_expired'].includes(sub.status) && currentActive && current.plan === sub.plan && currentEnd !== null) {
    const stop = (sub.endedAt ?? Math.floor(now / 1000)) * 1000;
    // The most this subscription ever granted. Anything beyond it was paid for another way: keep it.
    const granted = (sub.periodEnd ? sub.periodEnd * 1000 : stop) + RENEWAL_GRACE_MS;
    if (currentEnd > granted + 60_000) return null;
    if (currentEnd > stop) return { plan: current.plan, expiresAt: new Date(stop).toISOString() };
  }
  return null;
}

type Db = D1Database;
type Biller = Pick<Stripe, 'subscriptions' | 'invoices' | 'checkout' | 'customers'>;

async function userForCustomer(db: Db, customerId: string): Promise<string | null> {
  const row = await db.prepare('SELECT user_id FROM stripe_customers WHERE customer_id = ?').bind(customerId).first<{ user_id: string }>();
  return row?.user_id ?? null;
}

/** Retrieves a subscription fresh, stores it, and brings the user's access in line with it. */
export async function syncSubscription(env: Env, stripe: Biller, subscriptionId: string): Promise<'synced' | 'ignored'> {
  const db = env.DB;
  const sub = await stripe.subscriptions.retrieve(subscriptionId, { expand: ['items.data.price'] });
  const customerId = idOf(sub.customer);
  const userId = customerId ? await userForCustomer(db, customerId) : null;
  if (!userId) {
    // Created outside this site (for example by hand in the Dashboard): nothing to grant.
    await audit(db, null, 'stripe.subscription_unmatched', sub.id, { customer: customerId });
    return 'ignored';
  }
  if (sub.metadata?.user_id && sub.metadata.user_id !== userId) {
    await audit(db, null, 'stripe.subscription_user_mismatch', sub.id, { customer: customerId });
    throw new Error('Subscription belongs to a different user than its customer.');
  }
  const pp = planOfSubscription(sub);
  if (!pp) {
    await audit(db, null, 'stripe.subscription_unknown_price', sub.id);
    return 'ignored';
  }
  const end = periodEndOf(sub);
  await db.prepare(
    `INSERT INTO stripe_subscriptions (id, user_id, customer_id, plan, period, status, current_period_end, cancel_at_period_end, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET plan = excluded.plan, period = excluded.period, status = excluded.status,
       current_period_end = excluded.current_period_end, cancel_at_period_end = excluded.cancel_at_period_end, updated_at = excluded.updated_at`,
  ).bind(sub.id, userId, customerId, pp.plan, pp.period, sub.status, iso(end), sub.cancel_at_period_end ? 1 : 0, nowIso()).run();

  const user = await db.prepare('SELECT plan, plan_expires_at FROM users WHERE id = ?').bind(userId).first<{ plan: PlanId; plan_expires_at: string | null }>();
  if (!user) return 'ignored';
  const next = accessFromSubscription(user, { plan: pp.plan, status: sub.status, periodEnd: end, endedAt: sub.ended_at ?? null });
  if (next) {
    // Compare-and-set on what we read, so a concurrent update is never silently overwritten.
    await db.prepare('UPDATE users SET plan = ?, plan_expires_at = ?, updated_at = ? WHERE id = ? AND plan = ? AND plan_expires_at IS ?')
      .bind(next.plan, next.expiresAt, nowIso(), userId, user.plan, user.plan_expires_at).run();
    await audit(db, userId, 'stripe.access', sub.id, { status: sub.status, plan: next.plan, until: next.expiresAt });
  }
  return 'synced';
}

/** The subscription an invoice belongs to, across API versions. */
export function subscriptionOfInvoice(inv: Stripe.Invoice): string | null {
  const parent = inv.parent?.subscription_details?.subscription;
  return idOf(parent as string | { id: string } | null | undefined) ?? idOf((inv as unknown as { subscription?: string | { id: string } }).subscription);
}

/**
 * A paid invoice: records it in payments (once, keyed by invoice id) and credits teacher
 * commission on the amount before tax. Subscription invoices then re-sync access; one-off invoices
 * for schools grant the plan named in their metadata (plan + months), set when you create them.
 */
export async function recordPaidInvoice(env: Env, stripe: Biller, invoiceId: string): Promise<'recorded' | 'duplicate' | 'ignored'> {
  const db = env.DB;
  const inv = await stripe.invoices.retrieve(invoiceId, { expand: ['lines.data'] });
  if (inv.status !== 'paid') return 'ignored';
  const customerId = idOf(inv.customer);
  let userId = customerId ? await userForCustomer(db, customerId) : null;
  const subId = subscriptionOfInvoice(inv);
  let plan: PaidPlan | null = null;
  let period: BillingPeriod = 'monthly';
  let grantDays = 0;
  if (subId) {
    const sub = await stripe.subscriptions.retrieve(subId, { expand: ['items.data.price'] });
    const pp = planOfSubscription(sub);
    if (pp) ({ plan, period } = pp);
  } else {
    // A school invoice made in the Dashboard: metadata plan=academy|plus, months=1..24, optional user_email.
    const meta = inv.metadata ?? {};
    const months = Math.min(24, Math.max(0, Math.floor(Number(meta.months ?? 0))));
    if ((meta.plan === 'plus' || meta.plan === 'academy') && months > 0) {
      plan = meta.plan;
      period = months >= 12 ? 'yearly' : 'monthly';
      grantDays = months * 31;
    }
    const email = (meta.user_email || inv.customer_email || '').trim().toLowerCase();
    if (!userId && email) userId = (await db.prepare('SELECT id FROM users WHERE lower(email) = ? AND deleted_at IS NULL').bind(email).first<{ id: string }>())?.id ?? null;
  }
  if (!userId || !plan) {
    await audit(db, null, 'stripe.invoice_unmatched', inv.id, { customer: customerId, plan, hasSubscription: !!subId });
    return 'ignored';
  }

  const netCents = inv.total_excluding_tax ?? inv.amount_paid; // commission is on the price, not on tax collected
  const reference = inv.id!;
  const paymentId = newId();
  const ins = await db.prepare(
    `INSERT OR IGNORE INTO payments (id, user_id, provider, reference, plan, period, amount_cents, list_price_cents, currency, status, provider_ref)
     VALUES (?, ?, 'stripe', ?, ?, ?, ?, ?, ?, 'paid', ?)`,
  ).bind(paymentId, userId, reference, plan, period, netCents, netCents, (inv.currency ?? 'usd').toUpperCase(), inv.number ?? null).run();
  if (!ins.meta.changes) return 'duplicate';

  if (subId) await syncSubscription(env, stripe, subId);
  else {
    const user = await db.prepare('SELECT plan, plan_expires_at FROM users WHERE id = ?').bind(userId).first<{ plan: PlanId; plan_expires_at: string | null }>();
    const next = planAfterPayment(user, plan, grantDays);
    await db.prepare('UPDATE users SET plan = ?, plan_expires_at = ?, updated_at = ? WHERE id = ?').bind(next.plan, next.expiresAt, nowIso(), userId).run();
  }
  const pool = await creditCommission(db, { id: paymentId, user_id: userId, amount_cents: netCents, reference });
  await audit(db, userId, 'payment.paid', reference, { provider: 'stripe', plan, period, cents: netCents, commission: pool, subscription: subId });
  if (pool > 0) {
    const rows = await db.prepare("SELECT w.teacher_id, w.amount_cents, u.name FROM wallet_entries w JOIN users u ON u.id = w.student_id WHERE w.payment_id = ? AND w.kind = 'commission'").bind(paymentId).all<{ teacher_id: string; amount_cents: number; name: string }>();
    for (const r of rows.results) {
      await notify(env, [r.teacher_id], { kind: 'commission', title: `You earned $${(r.amount_cents / 100).toFixed(2)}`, body: `${r.name} paid for ${PLANS[plan].name}. Your share is in your wallet.`, link: '/teach/wallet' }).catch(() => {});
    }
  }
  return 'recorded';
}

/** Finishes a checkout from a fresh Checkout Session: links the subscription and syncs access. Safe to call repeatedly. */
export async function completeCheckout(env: Env, stripe: Biller, sessionId: string): Promise<'complete' | 'pending' | 'expired' | 'unknown'> {
  const db = env.DB;
  const row = await db.prepare('SELECT id, user_id, status FROM stripe_checkouts WHERE session_id = ?').bind(sessionId).first<{ id: string; user_id: string; status: string }>();
  if (!row) return 'unknown';
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const customerId = idOf(session.customer);
  const owner = customerId ? await userForCustomer(db, customerId) : null;
  if (owner !== row.user_id || (session.client_reference_id && session.client_reference_id !== row.user_id)) {
    await audit(db, null, 'stripe.checkout_mismatch', sessionId);
    throw new Error('Checkout session does not belong to the user who started it.');
  }
  if (session.status === 'expired') {
    await db.prepare("UPDATE stripe_checkouts SET status = 'expired', updated_at = ? WHERE id = ? AND status != 'complete'").bind(nowIso(), row.id).run();
    return 'expired';
  }
  const paid = session.status === 'complete' && (session.payment_status === 'paid' || session.payment_status === 'no_payment_required');
  if (!paid) return 'pending';
  const subId = idOf(session.subscription);
  await db.prepare("UPDATE stripe_checkouts SET status = 'complete', subscription_id = ?, updated_at = ? WHERE id = ?").bind(subId, nowIso(), row.id).run();
  if (subId) await syncSubscription(env, stripe, subId);
  return 'complete';
}

/** Applies one verified webhook event. Throws to make Stripe retry (for example if our own save isn't there yet). */
export async function handleStripeEvent(env: Env, stripe: Biller, event: Stripe.Event): Promise<void> {
  const db = env.DB;
  const seen = await db.prepare('SELECT 1 FROM stripe_events WHERE id = ?').bind(event.id).first();
  if (seen) return;
  const obj = event.data.object as { id: string };
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
    case 'checkout.session.expired':
    case 'checkout.session.async_payment_failed': {
      const result = await completeCheckout(env, stripe, obj.id);
      if (result === 'unknown') {
        // Started from somewhere else (a Payment Link, the Dashboard): nothing of ours to finish.
        await audit(db, null, 'stripe.checkout_unknown', obj.id);
      }
      break;
    }
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
    case 'customer.subscription.paused':
    case 'customer.subscription.resumed':
      await syncSubscription(env, stripe, obj.id);
      break;
    case 'invoice.paid':
      await recordPaidInvoice(env, stripe, obj.id);
      break;
    case 'invoice.payment_failed': {
      const inv = await stripe.invoices.retrieve(obj.id);
      const customerId = idOf(inv.customer);
      const userId = customerId ? await userForCustomer(db, customerId) : null;
      if (userId && subscriptionOfInvoice(inv)) {
        await notify(env, [userId], { kind: 'billing', title: 'We couldn’t renew your plan', body: 'Your card was declined. Stripe will try again over the next few days. Update your card in Settings → Plan → Manage billing to keep your access.', link: '/settings#billing' }).catch(() => {});
      }
      await audit(db, userId, 'stripe.payment_failed', obj.id);
      break;
    }
    default:
      break;
  }
  await db.prepare('INSERT OR IGNORE INTO stripe_events (id, type) VALUES (?, ?)').bind(event.id, event.type).run();
}
