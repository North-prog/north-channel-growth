CREATE TABLE IF NOT EXISTS discovery_candidates (
  username TEXT PRIMARY KEY COLLATE NOCASE,
  title TEXT NOT NULL,
  listing_type TEXT NOT NULL DEFAULT 'channel',
  category TEXT,
  language TEXT,
  member_count INTEGER,
  description TEXT,
  source_url TEXT NOT NULL,
  source_provider TEXT NOT NULL DEFAULT 'telediscover',
  match_score INTEGER NOT NULL DEFAULT 0,
  matched_queries TEXT,
  first_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status TEXT NOT NULL DEFAULT 'candidate'
    CHECK (status IN ('candidate', 'dismissed', 'reviewed'))
);
CREATE INDEX IF NOT EXISTS idx_discovery_candidates_status_score
  ON discovery_candidates(status, match_score DESC, member_count DESC, last_seen_at DESC);

CREATE TABLE IF NOT EXISTS discovery_crawl_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  started_at TEXT NOT NULL,
  completed_at TEXT,
  query_count INTEGER NOT NULL DEFAULT 0,
  candidates_seen INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  queries_json TEXT NOT NULL DEFAULT '[]',
  notes TEXT
);
CREATE INDEX IF NOT EXISTS idx_discovery_crawl_runs_started
  ON discovery_crawl_runs(started_at DESC);
