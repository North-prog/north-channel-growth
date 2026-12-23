-- Structured experiment metadata for workspace campaign actions.
ALTER TABLE growth_campaign_actions ADD COLUMN hypothesis TEXT;
ALTER TABLE growth_campaign_actions ADD COLUMN success_metric TEXT;
ALTER TABLE growth_campaign_actions ADD COLUMN measurement_window_days INTEGER NOT NULL DEFAULT 14
  CHECK (measurement_window_days IN (7, 14, 30));
ALTER TABLE growth_campaign_actions ADD COLUMN outcome_label TEXT
  CHECK (outcome_label IS NULL OR outcome_label IN ('positive', 'neutral', 'negative', 'inconclusive'));
