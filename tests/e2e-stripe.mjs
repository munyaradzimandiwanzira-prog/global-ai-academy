// End-to-end checks for Stripe Billing through the real worker: checkout, signed webhooks
// (bad signatures, duplicates, out-of-order delivery), the return page, the customer portal,
// the Settings summary, school invoices, and cancelling billing when an account is deleted.
// Needs: npm run build && bash scripts/dev-mock.sh   (worker + OpenAI mock + Stripe mock on :12111)
import { createHmac } from 'node:crypto';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:8787';
const MOCK = 'http://127.0.0.1:12111';
const WHSEC = 'whsec_e2e_test_secret';
if (!/127\.0\.0\.1|localhost/.test(BASE)) throw new Error('Local only.');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ', m); } else { fail++; console.log('  FAIL', m); } };

function client() {
  let cookie = '';
  return async (method, path, body) => {
    const r = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', origin: BASE, cookie }, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { j = t; }
    return { s: r.status, j };
  };
}
const mockGet = async (path) => (await fetch(MOCK + path)).json();
const mockPost = async (path, body) => (await fetch(MOCK + path, { method: 'POST', body: body ? JSON.stringify(body) : undefined })).json();
let evtN = 0;
/** Posts a webhook signed the way Stripe signs them: t=…,v1=HMAC-SHA256(secret, "t.payload"). */
async function webhook(type, objectId, { id = `evt_e2e_${Date.now()}_${evtN++}`, secret = WHSEC, t = Math.floor(Date.now() / 1000), sig } = {}) {
  const payload = JSON.stringify({ id, object: 'event', type, created: t, api_version: '2026-11-18.endive', data: { object: { id: objectId } } });
  const v1 = createHmac('sha256', secret).update(`${t}.${payload}`).digest('hex');
  const r = await fetch(`${BASE}/api/payments/stripe/webhook`, { method: 'POST', headers: { 'content-type': 'application/json', 'stripe-signature': sig ?? `t=${t},v1=${v1}` }, body: payload });
  return { s: r.status, id };
}
const me = async (c) => (await c('GET', '/api/me')).j.user;

const stamp = Date.now();
const u = client(), other = client(), school = client();
let r = await u('POST', '/api/auth/signup', { name: 'Card Buyer', email: `card${stamp}@example.com`, password: 'Passw0rd1x', acceptTerms: true });
ok(r.s === 201 || r.s === 200, 'learner signs up');
await other('POST', '/api/auth/signup', { name: 'Someone Else', email: `else${stamp}@example.com`, password: 'Passw0rd1x', acceptTerms: true });

r = await u('GET', '/api/payments/config');
ok(r.s === 200 && r.j.stripe === true && r.j.provider === 'stripe', 'outside Zimbabwe, the server offers Stripe');
r = await u('GET', '/api/payments/stripe/summary');
ok(r.s === 200 && r.j.hasBilling === false && r.j.subscription === null, 'no card billing yet');
ok((await u('POST', '/api/payments/stripe/portal', {})).s === 404, 'no portal before any card billing');

// ── Checkout ───────────────────────────────────────────────────────────────
ok((await client()('POST', '/api/payments/stripe/checkout', { plan: 'plus', period: 'monthly' })).s === 401, 'checkout needs sign-in');
ok((await u('POST', '/api/payments/stripe/checkout', { plan: 'premium', period: 'monthly' })).s === 400, 'unknown plans are refused');
const requestId = `req${stamp}`;
r = await u('POST', '/api/payments/stripe/checkout', { plan: 'plus', period: 'monthly', requestId });
ok(r.s === 200 && /^https:\/\/checkout\.stripe\.test\//.test(r.j.url), 'checkout returns the Stripe-hosted page (Managed Payments on)');
const url1 = r.j.url;
r = await u('POST', '/api/payments/stripe/checkout', { plan: 'plus', period: 'monthly', requestId });
ok(r.s === 200 && r.j.url === url1, 'a retried click with the same request id reuses the same checkout');
let log = (await mockGet('/__test/log')).log;
ok(log.filter((l) => l === 'POST /v1/customers').length === 1, 'one Stripe customer per account');
ok(log.filter((l) => l === 'POST /v1/checkout/sessions').length === 1, 'one Checkout Session for the retried click');

const session = (await mockGet('/__test/sessions')).at(-1);
ok((await other('GET', `/api/payments/stripe/session/${session.id}`)).s === 404, "another user can't read this checkout");
r = await u('GET', `/api/payments/stripe/session/${session.id}`);
ok(r.s === 200 && r.j.status === 'pending', 'returning before paying is not completion');
ok((await me(u)).plan === 'free', 'no access before payment');

// ── Webhooks ───────────────────────────────────────────────────────────────
const { subscription, invoice } = await mockPost(`/__test/pay/${session.id}`);
ok((await webhook('checkout.session.completed', session.id, { secret: 'whsec_wrong' })).s === 400, 'a webhook with a wrong signature is rejected');
ok((await webhook('checkout.session.completed', session.id, { sig: 'garbage' })).s === 400, 'a malformed signature is rejected');
ok((await webhook('checkout.session.completed', session.id, { t: Math.floor(Date.now() / 1000) - 3600 })).s === 400, 'an old (replayed) webhook is rejected');
const done = await webhook('checkout.session.completed', session.id);
ok(done.s === 200, 'a correctly signed webhook is accepted without an Origin header (CSRF-exempt)');
let user = await me(u);
ok(user.plan === 'plus' && Date.parse(user.planExpiresAt) > Date.now() + 29 * 86400_000, 'paying grants Plus until the billing date');
r = await u('GET', `/api/payments/stripe/session/${session.id}`);
ok(r.j.status === 'paid', 'the return page now reports paid');

ok((await webhook('invoice.paid', invoice)).s === 200, 'invoice.paid accepted');
ok((await webhook('invoice.paid', invoice)).s === 200, 'a second delivery of the same invoice is fine');
r = await u('GET', '/api/me/payments');
const stripePays = r.j.payments.filter((p) => p.reference === invoice);
ok(stripePays.length === 1 && stripePays[0].amount_cents === 3500 && stripePays[0].status === 'paid', 'the invoice is recorded once, at the pre-tax price');
ok((await webhook('checkout.session.completed', session.id, { id: done.id })).s === 200, 'replaying an already-applied event id is a no-op');

r = await u('GET', '/api/payments/stripe/summary');
ok(r.j.hasBilling === true && r.j.subscription?.plan === 'plus' && r.j.subscription.status === 'active', 'Settings shows the card subscription');
ok((await u('POST', '/api/payments/stripe/checkout', { plan: 'academy', period: 'monthly' })).s === 409, 'a second card subscription is refused (change it in the portal)');
r = await u('POST', '/api/payments/stripe/portal', {});
ok(r.s === 200 && /^https:\/\/billing\.stripe\.test\//.test(r.j.url), 'Manage billing opens the Stripe customer portal');

// Upgrade in the portal → subscription.updated with the Academy price.
await mockPost(`/__test/state/${subscription}`, { items: { object: 'list', data: [{ id: 'si_x', current_period_end: Math.floor(Date.now() / 1000) + 30 * 86400, price: { id: 'price_academy_monthly', lookup_key: 'academy_monthly' } }] } });
ok((await webhook('customer.subscription.updated', subscription)).s === 200, 'subscription.updated accepted');
ok((await me(u)).plan === 'academy', 'upgrading in the portal switches to Academy');

// Cancelled at period end → still active until then.
await mockPost(`/__test/state/${subscription}`, { cancel_at_period_end: true });
await webhook('customer.subscription.updated', subscription);
r = await u('GET', '/api/payments/stripe/summary');
ok(r.j.subscription.cancelsAtPeriodEnd === true && (await me(u)).plan === 'academy', 'cancelling at period end keeps access until the billing date');

// Ended → access stops; a late, older event can't bring it back.
await mockPost(`/__test/state/${subscription}`, { status: 'canceled', ended_at: Math.floor(Date.now() / 1000) });
await webhook('customer.subscription.deleted', subscription);
user = await me(u);
ok(Date.parse(user.planExpiresAt) <= Date.now() + 5000, 'a subscription that has ended stops the access it gave');
await webhook('customer.subscription.updated', subscription, { t: Math.floor(Date.now() / 1000) - 60 });
ok(Date.parse((await me(u)).planExpiresAt) <= Date.now() + 5000, 'a late older event cannot restore access (state is read fresh)');

// ── School invoice from the Dashboard ──────────────────────────────────────
await school('POST', '/api/auth/signup', { name: 'Harare Primary', email: `school${stamp}@example.com`, password: 'Passw0rd1x', acceptTerms: true });
const inv = await mockPost('/__test/invoice', { customer: 'cus_dashboard_school', customer_email: `school${stamp}@example.com`, amount_paid: 16500, total_excluding_tax: 16500, metadata: { plan: 'academy', months: '3' } });
ok((await webhook('invoice.paid', inv.id)).s === 200, 'a paid school invoice is accepted');
user = await me(school);
ok(user.plan === 'academy' && Date.parse(user.planExpiresAt) > Date.now() + 90 * 86400_000, 'a school invoice with plan + months grants that plan to the matching account');
const stray = await mockPost('/__test/invoice', { customer: 'cus_nobody', customer_email: `nobody${stamp}@example.com`, amount_paid: 500, metadata: {} });
ok((await webhook('invoice.paid', stray.id)).s === 200, 'an unmatched invoice is acknowledged (and grants nothing)');

// ── Unknown objects make Stripe retry ──────────────────────────────────────
ok((await webhook('customer.subscription.updated', 'sub_does_not_exist')).s === 500, 'an event whose object can’t be fetched returns 500 so Stripe retries');

// ── Deleting an account cancels card billing first ─────────────────────────
r = await u('POST', '/api/account/delete', { password: 'Passw0rd1x', confirm: 'DELETE' });
ok(r.s === 200, 'the learner can delete their account');
const after = await mockGet('/__test/log');
ok(after.deleted.length >= 1, 'deleting the account deleted the Stripe customer (which cancels its subscriptions)');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
