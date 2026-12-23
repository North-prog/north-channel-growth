-- Human-reviewed channel taxonomy for lifestyle-focused discovery.
-- Categories describe public channel content, never the identity or demographics of people.
CREATE TABLE IF NOT EXISTS channel_classifications (
  telegram_chat_id TEXT PRIMARY KEY REFERENCES channels(telegram_chat_id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (
    category IN (
      'lifestyle',
      'personal-daily',
      'fashion-beauty',
      'music-entertainment',
      'local-community',
      'other'
    )
  ),
  notes TEXT,
  reviewed_by TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_channel_classifications_category
  ON channel_classifications(category, updated_at DESC);
