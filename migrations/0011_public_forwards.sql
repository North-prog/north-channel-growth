CREATE TABLE IF NOT EXISTS public_forwards (
  destination_chat_id TEXT NOT NULL, message_id INTEGER NOT NULL, source_username TEXT NOT NULL,
  observed_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (destination_chat_id, message_id)
);
