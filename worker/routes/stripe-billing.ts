/**
 * Stripe Billing routes (mounted at /api/payments/stripe).
 *
 *   POST /checkout          start a subscription: redirect URL to Stripe-hosted Checkout (Managed Payments)
 *   GET  /session/:id       the signed-in user's checkout status after returning from Stripe
 *   POST /portal            open Stripe's customer portal (change card, cancel, invoices)
 *   GET  /summary           the user's Stripe subscription, for Settings
 *   POST /webhook           Stripe events (signature-verified on the raw body; CSRF-exempt)
 */
import type Stripe from 'stripe';
import { createRouter, body, requireUser, type Ctx } from '../app';
import { stripeCheckoutSchema } from '@shared/schemas';
import { PLANS, PLAN_RANK } from '@shared/config';
import { audit, effectivePlan, nowIso, type UserRow } from '../lib/db';
import { newId } from '../lib/crypto';
import { badRequest, conflict, forbidden, notFound, unavailable } from '../lib/errors';
import { hit } from '../lib/ratelimit';
import { appBase } from '../lib/urls';
import {
  ACTIVE_STATUSES, completeCheckout, handleStripeEvent, lookupKey, stripeCardPlans, stripeClient, stripeOpenTo, stripeTestMode, webhookCrypto,
} from '../lib/stripe';

const billing = createRouter();

function mayUseStripe(c: Ctx, user: UserRow) {
  const open = stripeOpenTo(c.env);
  if (open === 'nobody') throw unavailable('Card payments are being set up. Please try again soon.');
  if (open === 'admins' && user.role !== 'admin') throw forbidden('Card payments open soon.');
}

/** The user's Stripe customer, created once (idempotently) and stored as soon as Stripe returns it. */
async function customerFor(c: Ctx, stripe: Stripe, user: UserRow): Promise<string> {
  const db = c.env.DB;
  const row = await db.prepare('SELECT customer_id FROM stripe_customers WHERE user_id = ?').bind(user.id).first<{ customer_id: string }>();
  if (row) return row.customer_id;
  const customer = await stripe.customers.create(
    { email: user.email, name: user.name, metadata: { user_id: user.id } },
    { idempotencyKey: `customer-${user.id}` },
  );
  await db.prepare('INSERT OR IGNORE INTO stripe_customers (user_id, customer_id) VALUES (?, ?)').bind(user.id, customer.id).run();
  const saved = await db.prepare('SELECT customer_id FROM stripe_customers WHERE user_id = ?').bind(user.id).first<{ customer_id: string }>();
  return saved!.customer_id;
}

billing.post('/checkout', async (c) => {
  const user = requireUser(c);
  mayUseStripe(c, user);
  const input = await body(c, stripeCheckoutSchema);
  if (!stripeCardPlans(c.env).includes(input.plan)) {
    throw badRequest(`${PLANS[input.plan].name} can't be bought by card yet. Contact us and we'll set it up for you, or pay with EcoCash or OneMoney in Zimbabwe.`);
  }
  const db = c.env.DB;
  const current = effectivePlan(user);
  if (PLAN_RANK[current] > PLAN_RANK[input.plan]) {
    throw conflict(`You already have ${PLANS[current].name}${user.plan_expires_at ? ` until ${user.plan_expires_at.slice(0, 10)}` : ''}, which includes everything in ${PLANS[input.plan].name}.`);
  }
  const running = await db.prepare(`SELECT plan, status FROM stripe_subscriptions WHERE user_id = ? AND status IN (${[...ACTIVE_STATUSES].map(() => '?').join(',')}) LIMIT 1`).bind(user.id, ...ACTIVE_STATUSES).first<{ plan: string; status: string }>();
  if (running) throw conflict('You already have a card subscription. Change or cancel it from Settings → Plan → Manage billing.');
  await hit(db, `checkout:${user.id}`, 10, 3600, 'Too many payment attempts. Try again in an hour.');

  // A client retry with the same requestId gets the same Checkout Session back, never a second one.
  if (input.requestId) {
    const prior = await db.prepare("SELECT session_id FROM stripe_checkouts WHERE id = ? AND user_id = ? AND status = 'open'").bind(`chk_${input.requestId}`, user.id).first<{ session_id: string }>();
    if (prior?.session_id) {
      const stripe = stripeClient(c.env);
      const s = await stripe.checkout.sessions.retrieve(prior.session_id);
      if (s.status === 'open' && s.url) return c.json({ url: s.url });
    }
  }

  const stripe = stripeClient(c.env);
  const price = (await stripe.prices.list({ lookup_keys: [lookupKey(input.plan, input.period)], active: true, limit: 1 })).data[0];
  if (!price) throw unavailable('This plan isn’t available for card payment yet.');
  const customer = await customerFor(c, stripe, user);

  // Record the operation before calling Stripe; its id is the idempotency key.
  let checkoutId = input.requestId ? `chk_${input.requestId}` : `chk_${newId()}`;
  const existing = await db.prepare('SELECT user_id, status FROM stripe_checkouts WHERE id = ?').bind(checkoutId).first<{ user_id: string; status: string }>();
  // Reuse the id (and so the idempotency key) only for an attempt that never reached Stripe.
  if (existing && (existing.user_id !== user.id || existing.status !== 'created')) checkoutId = `chk_${newId()}`;
  await db.prepare('INSERT OR IGNORE INTO stripe_checkouts (id, user_id, plan, period) VALUES (?, ?, ?, ?)').bind(checkoutId, user.id, input.plan, input.period).run();
  const base = appBase(c.req.url, c.env.APP_URL);
  const metadata = { user_id: user.id, checkout_id: checkoutId, plan: input.plan, period: input.period };
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer,
    client_reference_id: user.id,
    line_items: [{ price: price.id, quantity: 1 }],
    metadata,
    subscription_data: { metadata },
    ...(c.env.STRIPE_MANAGED_PAYMENTS === 'off' ? {} : { managed_payments: { enabled: true } }),
    success_url: `${base}/billing/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/pricing?checkout=cancelled`,
  }, { idempotencyKey: `checkout-${checkoutId}` });
  await db.prepare("UPDATE stripe_checkouts SET session_id = ?, status = 'open', updated_at = ? WHERE id = ?").bind(session.id, nowIso(), checkoutId).run();
  await audit(db, user.id, 'stripe.checkout_started', session.id, { plan: input.plan, period: input.period, test: stripeTestMode(c.env) });
  if (!session.url) throw unavailable('Stripe didn’t return a checkout page. Please try again.');
  return c.json({ url: session.url });
});

/** After the redirect back from Stripe. Only the user who started the checkout can read it. */
billing.get('/session/:id', async (c) => {
  const user = requireUser(c);
  const id = c.req.param('id');
  if (!/^cs_[\w]+$/.test(id)) throw badRequest('Not a checkout session.');
  const db = c.env.DB;
  const row = await db.prepare('SELECT id, plan, status FROM stripe_checkouts WHERE session_id = ? AND user_id = ?').bind(id, user.id).first<{ id: string; plan: string; status: string }>();
  if (!row) throw notFound('Checkout not found.');
  // The webhook usually got here first; if not, finish from a fresh read of the session.
  const status = row.status === 'complete' ? 'complete' : await completeCheckout(c.env, stripeClient(c.env), id);
  return c.json({ status: status === 'complete' ? 'paid' : status === 'expired' ? 'failed' : 'pending', plan: row.plan });
});

billing.post('/portal', async (c) => {
  const user = requireUser(c);
  const row = await c.env.DB.prepare('SELECT customer_id FROM stripe_customers WHERE user_id = ?').bind(user.id).first<{ customer_id: string }>();
  if (!row) throw notFound('You don’t have card billing yet.');
  await hit(c.env.DB, `portal:${user.id}`, 20, 3600, 'Too many tries. Try again in a few minutes.');
  const portal = await stripeClient(c.env).billingPortal.sessions.create({
    customer: row.customer_id,
    ...(c.env.STRIPE_PORTAL_CONFIGURATION ? { configuration: c.env.STRIPE_PORTAL_CONFIGURATION } : {}),
    return_url: `${appBase(c.req.url, c.env.APP_URL)}/settings#billing`,
  });
  return c.json({ url: portal.url });
});

billing.get('/summary', async (c) => {
  const user = requireUser(c);
  const db = c.env.DB;
  const customer = await db.prepare('SELECT 1 FROM stripe_customers WHERE user_id = ?').bind(user.id).first();
  const sub = await db.prepare('SELECT plan, period, status, current_period_end, cancel_at_period_end FROM stripe_subscriptions WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1')
    .bind(user.id).first<{ plan: string; period: string; status: string; current_period_end: string | null; cancel_at_period_end: number }>();
  return c.json({
    available: stripeOpenTo(c.env) === 'everyone' || (stripeOpenTo(c.env) === 'admins' && user.role === 'admin'),
    hasBilling: !!customer,
    subscription: sub ? { plan: sub.plan, period: sub.period, status: sub.status, renewsOn: sub.current_period_end, cancelsAtPeriodEnd: !!sub.cancel_at_period_end } : null,
  });
});

/** Stripe → us. Authenticated by the signature over the exact raw body, not by cookies. */
billing.post('/webhook', async (c) => {
  const secret = c.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !c.env.STRIPE_SECRET_KEY) return c.text('not configured', 503);
  const signature = c.req.header('stripe-signature');
  if (!signature) return c.text('missing signature', 400);
  const raw = await c.req.text();
  const stripe = stripeClient(c.env);
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(raw, signature, secret, undefined, webhookCrypto);
  } catch {
    return c.text('bad signature', 400);
  }
  try {
    await handleStripeEvent(c.env, stripe, event);
  } catch (err) {
    console.error('[stripe:webhook]', event.type, event.id, err instanceof Error ? err.message : 'error');
    return c.text('retry', 500); // Stripe retries with backoff
  }
  return c.json({ received: true });
});

export default billing;
