-- Admins also get their sign-in code by email at each login (in addition to the authenticator app).
-- The code belongs to one sign-in attempt (challenge), is stored only as a hash, and is used once.
ALTER TABLE mfa_challenges ADD COLUMN email_code_hash TEXT;
ALTER TABLE mfa_challenges ADD COLUMN email_sends INTEGER NOT NULL DEFAULT 0;
ALTER TABLE mfa_challenges ADD COLUMN email_sent_at TEXT;
