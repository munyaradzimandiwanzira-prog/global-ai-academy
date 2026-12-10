// A small scripted stand-in for the Stripe API on :12111, for end-to-end tests of the worker.
// It keeps customers, checkout sessions, subscriptions and invoices in memory, and has two test
// controls: POST /__test/pay/:session (completes a checkout as if the customer paid) and
// POST /__test/state/:sub (changes a subscription's status), each returning the ids involved.
import http from 'node:http';

const PORT = Number(process.env.STRIPE_MOCK_PORT ?? 12111);
let n = 0;
const id = (p) => `${p}_${Date.now().toString(36)}${(n++).toString(36)}`;
const now = () => Math.floor(Date.now() / 1000);
const PRICES = Object.fromEntries(['plus_monthly', 'plus_yearly', 'academy_monthly', 'academy_yearly'].map((k) => [k, {
  id: `price_${k}`, object: 'price', lookup_key: k, active: true, currency: 'usd',
  unit_amount: { plus_monthly: 3500, plus_yearly: 35000, academy_monthly: 5500, academy_yearly: 55000 }[k],
  recurring: { interval: k.endsWith('yearly') ? 'year' : 'month' },
}]));
const db = { customers: {}, sessions: {}, subs: {}, invoices: {}, idem: {}, deleted: [] };
const log = [];

function parseForm(body) {
  const out = {};
  for (const [k, v] of new URLSearchParams(body)) {
    const path = k.replace(/\]/g, '').split('[');
    let o = out;
    path.forEach((p, i) => {
      if (i === path.length - 1) { if (p === '') o.push?.(v); else o[p] = v; }
      else { o[p] ??= path[i + 1] === '' || /^\d+$/.test(path[i + 1]) ? [] : {}; o = o[p]; }
    });
  }
  return out;
}
const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json', 'request-id': id('req') }); res.end(JSON.stringify(obj)); };
const err = (res, code, type, message, extra = {}) => send(res, code, { error: { type, message, ...extra } });

function subFor(customer, priceKey, meta) {
  const sid = id('sub');
  db.subs[sid] = {
    id: sid, object: 'subscription', customer, status: 'active', cancel_at_period_end: false, ended_at: null, metadata: meta ?? {},
    items: { object: 'list', data: [{ id: id('si'), current_period_end: now() + 30 * 86400, price: PRICES[priceKey] }] },
  };
  const inv = id('in');
  const amount = PRICES[priceKey].unit_amount;
  db.invoices[inv] = { id: inv, object: 'invoice', status: 'paid', customer, currency: 'usd', amount_paid: amount + Math.round(amount * 0.13), total_excluding_tax: amount, number: `INV-${n}`, metadata: {}, parent: { subscription_details: { subscription: sid } } };
  return { sid, inv };
}

http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => (body += d));
  req.on('end', () => {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
    const p = url.pathname;
    const form = parseForm(body);
    log.push(`${req.method} ${p}`);
    if (!/^Bearer sk_/.test(req.headers.authorization ?? '') && !p.startsWith('/__test')) return err(res, 401, 'invalid_request_error', 'No API key');
    const key = req.headers['idempotency-key'];
    if (key && req.method === 'POST' && db.idem[key]) return send(res, 200, db.idem[key]);
    const remember = (obj) => { if (key && req.method === 'POST') db.idem[key] = obj; return obj; };
    let m;

    if (req.method === 'GET' && p === '/v1/prices') {
      const keys = url.searchParams.getAll('lookup_keys[]').concat(url.searchParams.getAll('lookup_keys[0]'));
      return send(res, 200, { object: 'list', data: keys.map((k) => PRICES[k]).filter(Boolean), has_more: false });
    }
    if (req.method === 'POST' && p === '/v1/customers') {
      const c = { id: id('cus'), object: 'customer', email: form.email, name: form.name, metadata: form.metadata ?? {} };
      db.customers[c.id] = c;
      return send(res, 200, remember(c));
    }
    if (req.method === 'DELETE' && (m = /^\/v1\/customers\/(\w+)$/.exec(p))) {
      if (!db.customers[m[1]]) return err(res, 404, 'invalid_request_error', 'No such customer', { code: 'resource_missing' });
      for (const s of Object.values(db.subs)) if (s.customer === m[1]) { s.status = 'canceled'; s.ended_at = now(); }
      delete db.customers[m[1]]; db.deleted.push(m[1]);
      return send(res, 200, { id: m[1], object: 'customer', deleted: true });
    }
    if (req.method === 'POST' && p === '/v1/checkout/sessions') {
      const price = Object.values(PRICES).find((x) => x.id === form.line_items?.[0]?.price);
      if (!price) return err(res, 400, 'invalid_request_error', 'Unknown price');
      if (form.managed_payments?.enabled !== 'true') return err(res, 400, 'invalid_request_error', 'Mock expects Managed Payments');
      const s = { id: id('cs_test'), object: 'checkout.session', mode: form.mode, status: 'open', payment_status: 'unpaid', customer: form.customer, client_reference_id: form.client_reference_id, metadata: form.metadata ?? {}, subscription: null, url: `https://checkout.stripe.test/${n}`, _price: price.lookup_key, _subMeta: form.subscription_data?.metadata ?? {} };
      db.sessions[s.id] = s;
      return send(res, 200, remember(s));
    }
    if (req.method === 'GET' && (m = /^\/v1\/checkout\/sessions\/([\w]+)$/.exec(p))) {
      const s = db.sessions[m[1]];
      return s ? send(res, 200, s) : err(res, 404, 'invalid_request_error', 'No such session', { code: 'resource_missing' });
    }
    if (req.method === 'GET' && (m = /^\/v1\/subscriptions\/(\w+)$/.exec(p))) {
      const s = db.subs[m[1]];
      return s ? send(res, 200, s) : err(res, 404, 'invalid_request_error', 'No such subscription', { code: 'resource_missing' });
    }
    if (req.method === 'GET' && (m = /^\/v1\/invoices\/(\w+)$/.exec(p))) {
      const i = db.invoices[m[1]];
      return i ? send(res, 200, i) : err(res, 404, 'invalid_request_error', 'No such invoice', { code: 'resource_missing' });
    }
    if (req.method === 'POST' && p === '/v1/billing_portal/sessions') {
      if (!db.customers[form.customer]) return err(res, 400, 'invalid_request_error', 'No such customer');
      return send(res, 200, { id: id('bps'), object: 'billing_portal.session', url: `https://billing.stripe.test/${form.customer}`, return_url: form.return_url });
    }
    // Test controls
    if (req.method === 'POST' && (m = /^\/__test\/pay\/(\w+)$/.exec(p))) {
      const s = db.sessions[m[1]];
      if (!s) return err(res, 404, 'x', 'no session');
      const { sid, inv } = subFor(s.customer, s._price, s._subMeta);
      Object.assign(s, { status: 'complete', payment_status: 'paid', subscription: sid });
      return send(res, 200, { session: s.id, subscription: sid, invoice: inv });
    }
    if (req.method === 'POST' && (m = /^\/__test\/state\/(\w+)$/.exec(p))) {
      const s = db.subs[m[1]];
      if (!s) return err(res, 404, 'x', 'no sub');
      Object.assign(s, JSON.parse(body || '{}'));
      return send(res, 200, s);
    }
    if (p === '/__test/log') return send(res, 200, { log, deleted: db.deleted });
    if (p === '/__test/sessions') return send(res, 200, Object.values(db.sessions).map(({ id: sid, customer, status, subscription }) => ({ id: sid, customer, status, subscription })));
    if (req.method === 'POST' && (m = /^\/__test\/invoice$/.exec(p))) {
      const inv = { id: id('in'), object: 'invoice', status: 'paid', currency: 'usd', parent: null, number: `INV-${n}`, ...JSON.parse(body || '{}') };
      db.invoices[inv.id] = inv;
      return send(res, 200, inv);
    }
    return err(res, 404, 'invalid_request_error', `Mock has no route for ${req.method} ${p}`);
  });
}).listen(PORT, '127.0.0.1', () => console.log(`stripe mock on ${PORT}`));
