-- Auditable record of administrator permission for channel onboarding.
-- Recording permission is an operator assertion; it does not grant Telegram access.
CREATE TABLE IF NOT EXISTS channel_access_consents (
  telegram_chat_id TEXT PRIMARY KEY REFERENCES channels(telegram_chat_id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('permission_received','permission_revoked','permission_denied','pending')),
  notes TEXT,
  recorded_by TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_channel_access_status ON channel_access_consents(status, updated_at DESC);
