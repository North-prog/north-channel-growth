-- Persistent, workspace-scoped manual growth campaign tracking.
CREATE TABLE IF NOT EXISTS growth_campaign_actions (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  action_key TEXT,
  source_action_type TEXT NOT NULL,
  title TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('HIGH','MEDIUM','LOW')),
  evidence TEXT,
  channel_ids_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','in_progress','blocked','completed','archived')),
  notes TEXT,
  outcome TEXT,
  created_by TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT,
  UNIQUE(workspace_id, action_key)
);
CREATE INDEX IF NOT EXISTS idx_growth_campaign_workspace_status
  ON growth_campaign_actions(workspace_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_growth_campaign_workspace_priority
  ON growth_campaign_actions(workspace_id, priority, created_at DESC);
