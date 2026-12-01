-- Signed certificates: each certificate can carry an Open Badges 3.0 credential signed as a VC-JWT.
-- Existing rows keep verifying as genuine but unsigned records.
ALTER TABLE certificates ADD COLUMN level TEXT NOT NULL DEFAULT 'certificate'; -- badge | certificate | diploma
ALTER TABLE certificates ADD COLUMN credential_jwt TEXT;
ALTER TABLE certificates ADD COLUMN kid TEXT;
ALTER TABLE certificates ADD COLUMN valid_until TEXT;
ALTER TABLE certificates ADD COLUMN status TEXT NOT NULL DEFAULT 'active'; -- active | revoked (never deleted)
ALTER TABLE certificates ADD COLUMN revoked_at TEXT;
ALTER TABLE certificates ADD COLUMN revoke_reason TEXT;
