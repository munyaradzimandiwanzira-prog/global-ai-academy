-- Skills Exchange: AI agent skills that passed the safety rules, Zuva's review and an admin's approval.

CREATE TABLE skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,                 -- the SKILL.md name; one owner per name
  owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',    -- pending (never approved) | live | unlisted | removed
  live_version_id INTEGER,
  downloads INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_skills_status ON skills(status, category);

CREATE TABLE skill_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  version INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  files TEXT NOT NULL,                       -- JSON [{path, content, sha256}]
  bundle_sha256 TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  notes TEXT NOT NULL DEFAULT '',            -- the submitter's note to reviewers (untrusted)
  status TEXT NOT NULL,                      -- rejected | error | pending_admin | approved | declined | superseded
  reason TEXT NOT NULL DEFAULT '',
  findings TEXT NOT NULL DEFAULT '[]',       -- the scanner's findings
  review TEXT,                               -- Zuva's review JSON
  decided_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  decided_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (skill_id, version)
);
CREATE INDEX idx_skill_versions_status ON skill_versions(status, created_at);
CREATE INDEX idx_skill_versions_owner ON skill_versions(owner_id, created_at);

-- Anything that looked like an attack: rejected uploads, attempts to fool Zuva, reports from users.
CREATE TABLE skill_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,                        -- malicious_upload | manipulation | report | review_error
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  skill_id INTEGER REFERENCES skills(id) ON DELETE SET NULL,
  version_id INTEGER REFERENCES skill_versions(id) ON DELETE SET NULL,
  detail TEXT NOT NULL,
  emailed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_skill_alerts_created ON skill_alerts(created_at DESC);

CREATE TABLE skill_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (skill_id, user_id)
);
