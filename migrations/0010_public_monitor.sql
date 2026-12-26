CREATE TABLE IF NOT EXISTS public_monitor (
  telegram_chat_id TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 1, member_count INTEGER,
  member_change INTEGER, avg_views INTEGER, recent_posts INTEGER, last_post_at TEXT, last_checked_at TEXT, status TEXT
);
CREATE TABLE IF NOT EXISTS public_monitor_snapshots (
  telegram_chat_id TEXT NOT NULL, sample_date TEXT NOT NULL, member_count INTEGER, avg_views INTEGER,
  PRIMARY KEY (telegram_chat_id, sample_date)
);
