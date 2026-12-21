-- Research papers of the day: collected daily from Hugging Face Daily Papers and arXiv,
-- reviewed and rated by Zuva, and shown on the home page and /papers.
CREATE TABLE IF NOT EXISTS papers (
  id           TEXT PRIMARY KEY,              -- arXiv id, e.g. 2608.17981 (no version)
  title        TEXT NOT NULL,
  authors      TEXT NOT NULL DEFAULT '[]',    -- JSON array of names
  categories   TEXT NOT NULL DEFAULT '[]',    -- JSON array of arXiv categories
  abstract     TEXT NOT NULL DEFAULT '',
  published_at TEXT NOT NULL,
  upvotes      INTEGER NOT NULL DEFAULT 0,    -- Hugging Face Daily Papers upvotes (0 if only on arXiv)
  source       TEXT NOT NULL DEFAULT 'arxiv', -- hf | arxiv
  prescore     REAL NOT NULL DEFAULT 0,       -- decides review order; reviews cost money
  day          TEXT NOT NULL,                 -- UTC day it was collected (the "paper of the day" batch)
  status       TEXT NOT NULL DEFAULT 'new',   -- new | reviewed | failed | hidden
  attempts     INTEGER NOT NULL DEFAULT 0,
  claimed_at   TEXT,                          -- set when a review starts; stops two reviews of one paper
  review       TEXT,                          -- JSON PaperReview written by Zuva
  stars        REAL,
  topic        TEXT,
  level        TEXT,
  depth        TEXT,                          -- full_text | abstract: what Zuva read
  reviewed_at  TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_papers_queue ON papers(status, prescore DESC);
CREATE INDEX IF NOT EXISTS idx_papers_day ON papers(day, status, stars DESC);
CREATE INDEX IF NOT EXISTS idx_papers_stars ON papers(status, stars DESC, published_at DESC);
