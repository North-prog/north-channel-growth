-- Baseline for fresh installs, copied from the production D1 schema. No-op where the tables exist.
CREATE TABLE IF NOT EXISTS channels (
  id INTEGER PRIMARY KEY AUTOINCREMENT, telegram_chat_id TEXT UNIQUE NOT NULL, username TEXT, title TEXT,
  connected_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS channel_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, telegram_chat_id TEXT NOT NULL, message_id INTEGER NOT NULL, post_date INTEGER,
  text TEXT, raw_update TEXT NOT NULL, received_at TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(telegram_chat_id, message_id)
);
CREATE TABLE IF NOT EXISTS webhook_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, update_id INTEGER UNIQUE, event_type TEXT NOT NULL,
  received_at TEXT DEFAULT CURRENT_TIMESTAMP
);
