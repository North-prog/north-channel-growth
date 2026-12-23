-- Daily Telegram member-count observations for explicitly consented, connected channels.
CREATE TABLE IF NOT EXISTS channel_growth_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  telegram_chat_id TEXT NOT NULL REFERENCES channels(telegram_chat_id) ON DELETE CASCADE,
  sample_date TEXT NOT NULL,
  member_count INTEGER NOT NULL CHECK (member_count >= 0),
  captured_at TEXT NOT NULL DEFAULT (datetime('now')),
  source TEXT NOT NULL DEFAULT 'telegram_getChatMemberCount',
  UNIQUE (telegram_chat_id, sample_date)
);
CREATE INDEX IF NOT EXISTS idx_growth_snapshots_channel_date
  ON channel_growth_snapshots(telegram_chat_id, sample_date DESC);
CREATE INDEX IF NOT EXISTS idx_growth_snapshots_date
  ON channel_growth_snapshots(sample_date DESC);
