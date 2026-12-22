-- Additive content fingerprint index for exact normalized-text matching across channel provenance.
-- Stores only a SHA-256 digest and normalized text length, never the normalized text.
CREATE TABLE IF NOT EXISTS forward_content_fingerprints (
  forward_event_id INTEGER PRIMARY KEY,
  fingerprint TEXT NOT NULL,
  normalized_length INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (forward_event_id) REFERENCES forward_events(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_forward_content_fingerprint
  ON forward_content_fingerprints(fingerprint, created_at DESC);
