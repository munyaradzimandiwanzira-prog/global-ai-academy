-- Sign-up wall and learner activity.
-- learner_page_activity: which pages each signed-in learner uses and for how long, per day,
-- so we can see what helps and where learners get stuck. Deleted with the account, included in
-- the data export, kept about 13 months.
CREATE TABLE IF NOT EXISTS learner_page_activity (
  user_id TEXT NOT NULL,
  day TEXT NOT NULL,
  path TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 0,
  ms INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day, path)
);
CREATE INDEX IF NOT EXISTS idx_learner_page_activity_day ON learner_page_activity (day, path);

-- signup_wall: how often the "create a free account" screen was shown on each page, and how many
-- accounts were created from it. Anonymous counts only.
CREATE TABLE IF NOT EXISTS signup_wall (
  day TEXT NOT NULL,
  path TEXT NOT NULL,
  shown INTEGER NOT NULL DEFAULT 0,
  signups INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path)
);
