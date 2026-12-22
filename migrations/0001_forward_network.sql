-- Additive migration. Keeps the existing channels, channel_posts and webhook_events tables.
-- A directed edge means: source channel -> destination channel where the forward was observed.

CREATE TABLE IF NOT EXISTS forward_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_chat_id TEXT NOT NULL,
  source_username TEXT,
  source_title TEXT,
  source_message_id INTEGER NOT NULL,
  destination_chat_id TEXT NOT NULL,
  destination_username TEXT,
  destination_title TEXT,
  destination_message_id INTEGER NOT NULL,
  forwarded_at INTEGER,
  observed_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(destination_chat_id, destination_message_id)
);

CREATE INDEX IF NOT EXISTS idx_forward_events_source
  ON forward_events(source_chat_id, observed_at DESC);

CREATE INDEX IF NOT EXISTS idx_forward_events_destination
  ON forward_events(destination_chat_id, observed_at DESC);

CREATE TABLE IF NOT EXISTS channel_edges (
  source_chat_id TEXT NOT NULL,
  source_username TEXT,
  source_title TEXT,
  destination_chat_id TEXT NOT NULL,
  destination_username TEXT,
  destination_title TEXT,
  forward_count INTEGER NOT NULL DEFAULT 0,
  first_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (source_chat_id, destination_chat_id),
  CHECK (source_chat_id <> destination_chat_id)
);

CREATE INDEX IF NOT EXISTS idx_channel_edges_destination
  ON channel_edges(destination_chat_id, forward_count DESC);

CREATE INDEX IF NOT EXISTS idx_channel_edges_source
  ON channel_edges(source_chat_id, forward_count DESC);
