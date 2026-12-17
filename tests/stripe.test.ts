import { beforeEach, describe, expect, it } from 'vitest';
import type Stripe from 'stripe';
import { createD1 } from './helpers/d1';
import {
  accessFromSubscription, completeCheckout, handleStripeEvent, parseLookupKey, periodEndOf, planOfSubscription,
  recordPaidInvoice, RENEWAL_GRACE_MS, stripeCardPlans, stripeOpenTo, syncSubscription,
} from '../worker/lib/stripe';

const NOW = Date.parse('2026-12-10T00:00:00.000Z');
const sec = (ms: number) => Math.floor(ms / 1000);
const DAY = 86_400_000;

// ── Pure rules ────────────────────────────────────────────────────────────────

describe('lookup keys and subscription shape', () => {
  it('parses plan and period', () => {
    expect(parseLookupKey('plus_monthly')).toEqual({ plan: 'plus', period: 'monthly' });
    expect(parseLookupKey('academy_yearly')).toEqual({ plan: 'academy', period: 'yearly' });
    expect(parseLookupKey('premium_monthly')).toBeNull();
    expect(parseLookupKey(null)).toBeNull();
  });
  it('reads the billing date from items (current API) or the subscription (older API)', () => {
    expect(periodEndOf({ items: { data: [{ current_period_end: 200 }, { current_period_end: 300 }] } } as unknown as Stripe.Subscription)).toBe(300);
    expect(periodEndOf({ items: { data: [] }, current_period_end: 150 } as unknown as Stripe.Subscription)).toBe(150);
  });
  it('prefers the price lookup key over metadata (portal plan changes)', () => {
    const sub = { items: { data: [{ price: { lookup_key: 'academy_monthly' } }] }, metadata: { plan: 'plus', period: 'monthly' } } as unknown as Stripe.Subscription;
    expect(planOfSubscription(sub)).toEqual({ plan: 'academy', period: 'monthly' });
  });
});

describe('accessFromSubscription: never lose anything paid for', () => {
  const end = sec(NOW + 30 * DAY);
  const until = new Date(end * 1000 + RENEWAL_GRACE_MS).toISOString();
  it('a new active subscription grants the plan to the billing date plus grace', () => {
    expect(accessFromSubscription({ plan: 'free', plan_expires_at: null }, { plan: 'plus', status: 'active', periodEnd: end, endedAt: null }, NOW)).toEqual({ plan: 'plus', expiresAt: until });
  });
  it('past_due keeps access while Stripe retries the card', () => {
    expect(accessFromSubscription({ plan: 'free', plan_expires_at: null }, { plan: 'plus', status: 'past_due', periodEnd: end, endedAt: null }, NOW)?.plan).toBe('plus');
  });
  it('a running higher plan is never replaced by a lower subscription', () => {
    expect(accessFromSubscription({ plan: 'academy', plan_expires_at: new Date(NOW + 5 * DAY).toISOString() }, { plan: 'plus', status: 'active', periodEnd: end, endedAt: null }, NOW)).toBeNull();
  });
  it('an end date already further out (admin grant, Paynow) is kept', () => {
    expect(accessFromSubscription({ plan: 'plus', plan_expires_at: new Date(NOW + 90 * DAY).toISOString() }, { plan: 'plus', status: 'active', periodEnd: end, endedAt: null }, NOW)).toBeNull();
    expect(accessFromSubscription({ plan: 'plus', plan_expires_at: null }, { plan: 'plus', status: 'active', periodEnd: end, endedAt: null }, NOW)).toBeNull();
  });
  it('upgrading through the portal switches to the higher plan', () => {
    expect(accessFromSubscription({ plan: 'plus', plan_expires_at: until }, { plan: 'academy', status: 'active', periodEnd: end, endedAt: null }, NOW)?.plan).toBe('academy');
  });
  it('a cancelled subscription ends the access it gave, but not time paid for otherwise', () => {
    const ended = sec(NOW);
    expect(accessFromSubscription({ plan: 'plus', plan_expires_at: until }, { plan: 'plus', status: 'canceled', periodEnd: end, endedAt: ended }, NOW)).toEqual({ plan: 'plus', expiresAt: new Date(ended * 1000).toISOString() });
    expect(accessFromSubscription({ plan: 'plus', plan_expires_at: new Date(NOW + 200 * DAY).toISOString() }, { plan: 'plus', status: 'canceled', periodEnd: end, endedAt: ended }, NOW)).toBeNull();
  });
});

describe('who sees card checkout', () => {
  const env = (o: Partial<Env>) => o as Env;
  it('nobody without a key, admins only with a test key, everyone with a live key', () => {
    expect(stripeOpenTo(env({}))).toBe('nobody');
    expect(stripeOpenTo(env({ STRIPE_SECRET_KEY: 'sk_test_abc' }))).toBe('admins');
    expect(stripeOpenTo(env({ STRIPE_SECRET_KEY: 'sk_live_abc' }))).toBe('everyone');
    expect(stripeOpenTo(env({ STRIPE_SECRET_KEY: 'sk_live_abc', STRIPE_CHECKOUT: 'admins' }))).toBe('admins');
    expect(stripeOpenTo(env({ STRIPE_SECRET_KEY: 'sk_live_abc', STRIPE_CHECKOUT: 'off' }))).toBe('nobody');
  });
  it('sells only the plans listed for card (Academy waits while Plus is live)', () => {
    expect(stripeCardPlans(env({}))).toEqual(['plus', 'academy']);
    expect(stripeCardPlans(env({ STRIPE_CARD_PLANS: 'plus' }))).toEqual(['plus']);
    expect(stripeCardPlans(env({ STRIPE_CARD_PLANS: ' Academy , plus ' }))).toEqual(['plus', 'academy']);
    expect(stripeCardPlans(env({ STRIPE_CARD_PLANS: 'premium' }))).toEqual([]);
  });
});

// ── Handlers against a real (in-memory) database and a simulated Stripe ─────────

type Sub = Partial<Stripe.Subscription> & { id: string };
function fakeStripe() {
  const subs = new Map<string, Sub>();
  const invoices = new Map<string, Partial<Stripe.Invoice> & { id: string }>();
  const sessions = new Map<string, Partial<Stripe.Checkout.Session> & { id: string }>();
  const calls: string[] = [];
  const api = {
    subscriptions: { retrieve: async (id: string) => { calls.push(`sub:${id}`); const s = subs.get(id); if (!s) throw new Error('no such sub'); return structuredClone(s); } },
    invoices: { retrieve: async (id: string) => { const i = invoices.get(id); if (!i) throw new Error('no such invoice'); return structuredClone(i); } },
    checkout: { sessions: { retrieve: async (id: string) => { const s = sessions.get(id); if (!s) throw new Error('no such session'); return structuredClone(s); } } },
    customers: {},
  };
  return { api: api as unknown as Pick<Stripe, 'subscriptions' | 'invoices' | 'checkout' | 'customers'>, subs, invoices, sessions, calls };
}

const subscription = (id: string, o: { plan?: string; status?: string; end?: number; customer?: string; ended?: number | null; userId?: string } = {}): Sub => ({
  id, customer: o.customer ?? 'cus_1', status: (o.status ?? 'active') as Stripe.Subscription.Status, cancel_at_period_end: false, ended_at: o.ended ?? null,
  metadata: { user_id: o.userId ?? 'u1' },
  items: { data: [{ current_period_end: o.end ?? sec(Date.now() + 30 * DAY), price: { lookup_key: o.plan ?? 'plus_monthly' } }] } as unknown as Stripe.ApiList<Stripe.SubscriptionItem>,
});

describe('webhooks and checkout completion', () => {
  let env: Env;
  let s: ReturnType<typeof fakeStripe>;
  let db: ReturnType<typeof createD1>;
  const user = async (id: string, plan = 'free', exp: string | null = null) => {
    await db.prepare("INSERT INTO users (id, email, password_hash, name, plan, plan_expires_at) VALUES (?, ?, 'x', ?, ?, ?)").bind(id, `${id}@example.com`, `User ${id}`, plan, exp).run();
  };
  const plan = async (id: string) => db.prepare('SELECT plan, plan_expires_at FROM users WHERE id = ?').bind(id).first<{ plan: string; plan_expires_at: string | null }>();
  const event = (id: string, type: string, objectId: string) => ({ id, type, data: { object: { id: objectId } } }) as unknown as Stripe.Event;

  beforeEach(async () => {
    db = createD1();
    env = { DB: db } as unknown as Env;
    s = fakeStripe();
    await user('u1');
    await db.prepare("INSERT INTO stripe_customers (user_id, customer_id) VALUES ('u1', 'cus_1')").run();
  });

  it('a subscription event grants access from a fresh retrieve', async () => {
    s.subs.set('sub_1', subscription('sub_1'));
    await handleStripeEvent(env, s.api, event('evt_1', 'customer.subscription.created', 'sub_1'));
    expect((await plan('u1'))?.plan).toBe('plus');
    expect(s.calls).toContain('sub:sub_1');
  });

  it('a duplicate event is applied once', async () => {
    s.subs.set('sub_1', subscription('sub_1'));
    await handleStripeEvent(env, s.api, event('evt_1', 'customer.subscription.updated', 'sub_1'));
    const n = s.calls.length;
    await handleStripeEvent(env, s.api, event('evt_1', 'customer.subscription.updated', 'sub_1'));
    expect(s.calls.length).toBe(n); // skipped: no second retrieve
  });

  it('an older event arriving after cancellation cannot restore access (state is read fresh)', async () => {
    s.subs.set('sub_1', subscription('sub_1'));
    await handleStripeEvent(env, s.api, event('evt_new', 'customer.subscription.created', 'sub_1'));
    s.subs.set('sub_1', subscription('sub_1', { status: 'canceled', ended: sec(Date.now()) }));
    await handleStripeEvent(env, s.api, event('evt_del', 'customer.subscription.deleted', 'sub_1'));
    const afterCancel = await plan('u1');
    // A late "updated" event from before the cancellation: Stripe now says canceled, so nothing comes back.
    await handleStripeEvent(env, s.api, event('evt_old', 'customer.subscription.updated', 'sub_1'));
    expect(await plan('u1')).toEqual(afterCancel);
    expect(Date.parse(afterCancel!.plan_expires_at!)).toBeLessThanOrEqual(Date.now() + 1000);
  });

  it('a paid renewal invoice is recorded once and earns teacher commission on the pre-tax amount', async () => {
    await user('t1');
    await db.prepare("UPDATE users SET role = 'teacher' WHERE id = 't1'").run();
    await db.prepare("INSERT INTO teacher_students (teacher_id, student_id) VALUES ('t1', 'u1')").run();
    s.subs.set('sub_1', subscription('sub_1'));
    s.invoices.set('in_1', { id: 'in_1', status: 'paid', customer: 'cus_1', currency: 'usd', amount_paid: 3850, total_excluding_tax: 3500, parent: { subscription_details: { subscription: 'sub_1' } } as Stripe.Invoice.Parent });
    env = { DB: db, APP_URL: 'https://example.com' } as unknown as Env;
    expect(await recordPaidInvoice(env, s.api, 'in_1')).toBe('recorded');
    expect(await recordPaidInvoice(env, s.api, 'in_1')).toBe('duplicate');
    const pays = await db.prepare("SELECT amount_cents, provider, status, commission_cents FROM payments WHERE reference = 'in_1'").all<{ amount_cents: number; provider: string; status: string; commission_cents: number }>();
    expect(pays.results).toEqual([{ amount_cents: 3500, provider: 'stripe', status: 'paid', commission_cents: 350 }]);
    const wallet = await db.prepare("SELECT SUM(amount_cents) AS c FROM wallet_entries WHERE teacher_id = 't1'").first<{ c: number }>();
    expect(wallet?.c).toBe(350);
    expect((await plan('u1'))?.plan).toBe('plus');
  });

  it('a school invoice with plan and months metadata grants that plan to the matching account', async () => {
    await user('school');
    s.invoices.set('in_school', { id: 'in_school', status: 'paid', customer: 'cus_school', customer_email: 'school@example.com', currency: 'usd', amount_paid: 16500, total_excluding_tax: 16500, metadata: { plan: 'academy', months: '3' }, parent: null });
    expect(await recordPaidInvoice(env, s.api, 'in_school')).toBe('recorded');
    const p = await plan('school');
    expect(p?.plan).toBe('academy');
    expect(Date.parse(p!.plan_expires_at!) - Date.now()).toBeGreaterThan(90 * DAY);
  });

  it('an invoice nobody can be matched to grants nothing', async () => {
    s.invoices.set('in_x', { id: 'in_x', status: 'paid', customer: 'cus_unknown', customer_email: 'nobody@example.com', amount_paid: 100, total_excluding_tax: 100, metadata: {}, parent: null });
    expect(await recordPaidInvoice(env, s.api, 'in_x')).toBe('ignored');
    expect(await db.prepare('SELECT COUNT(*) AS n FROM payments').first('n')).toBe(0);
  });

  it('a subscription for an unknown customer is ignored, not granted', async () => {
    s.subs.set('sub_z', subscription('sub_z', { customer: 'cus_stranger' }));
    expect(await syncSubscription(env, s.api, 'sub_z')).toBe('ignored');
  });

  it('completing a checkout links the subscription; a session from another customer is refused', async () => {
    await db.prepare("INSERT INTO stripe_checkouts (id, user_id, plan, period, session_id, status) VALUES ('chk_1', 'u1', 'plus', 'monthly', 'cs_1', 'open')").run();
    s.subs.set('sub_1', subscription('sub_1'));
    s.sessions.set('cs_1', { id: 'cs_1', status: 'open', payment_status: 'unpaid', customer: 'cus_1', client_reference_id: 'u1', subscription: null });
    expect(await completeCheckout(env, s.api, 'cs_1')).toBe('pending'); // returning before payment isn't completion
    s.sessions.set('cs_1', { id: 'cs_1', status: 'complete', payment_status: 'paid', customer: 'cus_1', client_reference_id: 'u1', subscription: 'sub_1' });
    expect(await completeCheckout(env, s.api, 'cs_1')).toBe('complete');
    expect(await completeCheckout(env, s.api, 'cs_1')).toBe('complete'); // safe to repeat
    expect((await plan('u1'))?.plan).toBe('plus');

    await db.prepare("INSERT INTO stripe_checkouts (id, user_id, plan, period, session_id, status) VALUES ('chk_2', 'u1', 'plus', 'monthly', 'cs_2', 'open')").run();
    s.sessions.set('cs_2', { id: 'cs_2', status: 'complete', payment_status: 'paid', customer: 'cus_other', client_reference_id: 'u1', subscription: 'sub_1' });
    await expect(completeCheckout(env, s.api, 'cs_2')).rejects.toThrow();
  });

  it('a failing handler is not marked processed, so Stripe retries it', async () => {
    await expect(handleStripeEvent(env, s.api, event('evt_fail', 'customer.subscription.updated', 'sub_missing'))).rejects.toThrow();
    expect(await db.prepare("SELECT COUNT(*) AS n FROM stripe_events WHERE id = 'evt_fail'").first('n')).toBe(0);
  });
});
