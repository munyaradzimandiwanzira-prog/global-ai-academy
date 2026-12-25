-- Security Watch: daily security news → Zuva briefing → self-updating course.
-- Switches live in settings (key 'secwatch', JSON); off until an admin turns them on.
CREATE TABLE IF NOT EXISTS sec_items (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  source       TEXT NOT NULL,
  url          TEXT NOT NULL UNIQUE,
  title        TEXT NOT NULL,
  summary      TEXT NOT NULL DEFAULT '',
  kind         TEXT NOT NULL,             -- news | advisory | kev | package
  severity     TEXT,
  published_at TEXT NOT NULL,
  score        REAL NOT NULL DEFAULT 0,
  also         TEXT NOT NULL DEFAULT '[]', -- other sources that reported the same story
  day          TEXT NOT NULL,             -- UTC day it was collected
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_sec_items_day ON sec_items(day, score DESC);

CREATE TABLE IF NOT EXISTS sec_briefs (
  day          TEXT PRIMARY KEY,
  status       TEXT NOT NULL,             -- held | published | failed | unpublished
  brief        TEXT,                      -- JSON Brief (validated)
  sources      TEXT NOT NULL DEFAULT '[]',-- JSON array of sec_items ids
  problems     TEXT NOT NULL DEFAULT '[]',-- JSON: why checks failed
  published_at TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_sec_briefs_status ON sec_briefs(status, day DESC);

CREATE TABLE IF NOT EXISTS sec_lessons (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  day        TEXT NOT NULL,
  slug       TEXT NOT NULL UNIQUE,
  audience   TEXT NOT NULL,               -- developer | executive | platform
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  checklist  TEXT NOT NULL DEFAULT '[]',
  quiz       TEXT NOT NULL DEFAULT '[]',
  status     TEXT NOT NULL DEFAULT 'held',-- held | live | archived
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_sec_lessons ON sec_lessons(status, audience, day DESC);

CREATE TABLE IF NOT EXISTS sec_runs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  day        TEXT NOT NULL,
  stage      TEXT NOT NULL,               -- collect | brief | course | publish | video | post:<network>
  status     TEXT NOT NULL,               -- ok | skipped | failed | held
  detail     TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_sec_runs ON sec_runs(day DESC, id DESC);
