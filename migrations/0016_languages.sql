-- Chinese ⇄ English courses (Mandarin for English speakers, English for Chinese speakers).
-- XP and streaks are shared across both courses; lessons and reviews are per course.

CREATE TABLE IF NOT EXISTS lang_settings (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL DEFAULT 'adult' CHECK (mode IN ('adult', 'kid')),
  daily_goal INTEGER NOT NULL DEFAULT 20,
  pinyin INTEGER NOT NULL DEFAULT 1,            -- show pinyin on Chinese text
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lang_progress (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course TEXT NOT NULL CHECK (course IN ('zh-for-en', 'en-for-zh')),
  lesson_id TEXT NOT NULL,
  best INTEGER NOT NULL DEFAULT 0,              -- best score, percent
  times INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT NOT NULL,
  PRIMARY KEY (user_id, course, lesson_id)
);

-- Spaced review (Leitner boxes 1-5). item is "w:<characters>" or "s:<sentence id>".
CREATE TABLE IF NOT EXISTS lang_review (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course TEXT NOT NULL,
  item TEXT NOT NULL,
  box INTEGER NOT NULL DEFAULT 1,
  due_at TEXT NOT NULL,
  right_count INTEGER NOT NULL DEFAULT 0,
  wrong_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, course, item)
);
CREATE INDEX IF NOT EXISTS idx_lang_review_due ON lang_review (user_id, course, due_at);

-- XP per learner per local day, for the daily goal and the streak.
CREATE TABLE IF NOT EXISTS lang_days (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day TEXT NOT NULL,                            -- YYYY-MM-DD in the learner's time zone
  xp INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
