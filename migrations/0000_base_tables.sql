-- Baseline for fresh installs (inferred from the Worker's queries). No-op where the tables exist.
CREATE TABLE IF NOT EXISTS channels (
  telegram_chat_id TEXT PRIMARY KEY, username TEXT, title TEXT, connected_at TEXT
);
CREATE TABLE IF NOT EXISTS channel_posts (
  telegram_chat_id TEXT NOT NULL, message_id INTEGER NOT NULL, post_date INTEGER, text TEXT, raw_update TEXT,
  UNIQUE (telegram_chat_id, message_id)
);
CREATE TABLE IF NOT EXISTS webhook_events (update_id INTEGER UNIQUE, event_type TEXT);
