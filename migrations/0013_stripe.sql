-- Stripe Billing: card subscriptions that renew automatically, for visitors outside Zimbabwe.
-- (Paynow stays for Zimbabwe.) Access still lives on users.plan / users.plan_expires_at; these
-- tables record what Stripe told us, so every webhook can be applied idempotently.

-- One Stripe customer per account. Written as soon as Stripe returns the id.
CREATE TABLE IF NOT EXISTS stripe_customers (
  user_id     TEXT PRIMARY KEY REFERENCES users(id),
  customer_id TEXT NOT NULL UNIQUE,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- One row per checkout attempt, written BEFORE Stripe is called. Its id is the idempotency key,
-- so a retried request can never open a second Checkout Session.
CREATE TABLE IF NOT EXISTS stripe_checkouts (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id),
  plan            TEXT NOT NULL,
  period          TEXT NOT NULL,
  session_id      TEXT UNIQUE,
  status          TEXT NOT NULL DEFAULT 'created', -- created | open | complete | expired
  subscription_id TEXT,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_stripe_checkouts_user ON stripe_checkouts(user_id, created_at DESC);

-- The latest state of each subscription, always copied from a fresh retrieve (never an event payload).
CREATE TABLE IF NOT EXISTS stripe_subscriptions (
  id                   TEXT PRIMARY KEY,
  user_id              TEXT NOT NULL REFERENCES users(id),
  customer_id          TEXT NOT NULL,
  plan                 TEXT NOT NULL,
  period               TEXT NOT NULL,
  status               TEXT NOT NULL,
  current_period_end   TEXT,
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
  updated_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_stripe_subscriptions_user ON stripe_subscriptions(user_id);

-- Webhook events already applied. Handlers are idempotent anyway; this skips repeat work.
CREATE TABLE IF NOT EXISTS stripe_events (
  id           TEXT PRIMARY KEY,
  type         TEXT NOT NULL,
  processed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
