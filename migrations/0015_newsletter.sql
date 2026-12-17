-- Newsletter: double opt-in. An address is only added to the Brevo list after its owner clicks
-- the confirmation link. Brevo handles unsubscribes from the emails it sends.
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  email TEXT PRIMARY KEY,                 -- lower-cased
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed')),
  token_hash TEXT,                        -- sha256 of the confirmation token, cleared on confirm
  source TEXT NOT NULL DEFAULT '',        -- page the form was on
  requested_at TEXT NOT NULL,
  confirmed_at TEXT,
  synced INTEGER NOT NULL DEFAULT 0       -- 1 once added to the Brevo list
);
CREATE INDEX IF NOT EXISTS idx_newsletter_token ON newsletter_subscribers (token_hash);
CREATE INDEX IF NOT EXISTS idx_newsletter_unsynced ON newsletter_subscribers (status, synced);
