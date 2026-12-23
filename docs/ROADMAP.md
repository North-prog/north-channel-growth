# Product roadmap

## Completed — Phase 1: Forward graph foundation

- Telegram channel-post ingestion.
- Channel-origin forward extraction.
- Directed source-to-destination edges.
- Forward event deduplication.
- Cloudflare D1 persistence.
- Read-only graph and registry APIs.

## Completed — Phase 2: Network intelligence dashboard

- Root-channel network explorer with adjustable hop depth.
- Connected versus discovered channel registry.
- Strongest observed channel connections.
- Most widely redistributed source posts.
- Coverage and data-quality notices.
- BFS network lookup scoped to the selected root instead of scanning a global edge sample.

## Completed — Phase 3: Discovery operations

- Human-reviewed channel taxonomy for lifestyle, personal-daily, fashion/beauty, music/entertainment, local community, and other.
- Lifestyle-scope and category-specific discovery filters; owner/admin-only classification changes with audit events.
- Channel intelligence profile with inbound/outbound metrics, strongest source/destination partners, top propagated posts, and recent observed forwards.
- Explicit channel connection workflow and consent record, including an auditable permission status ledger (received, pending, denied, revoked).
- Discovered-channel review queue ranked by observed forwards, with root-adjacent filtering and one-click graph exploration.
- Derived first/last-seen timestamps and inbound/outbound connection counts for discovered candidates.
- Incremental graph expansion in both directions through the discovery queue.
- Date-window filtering and export.

- Lifestyle network-role rankings for manually classified channels, distinguishing two-sided bridge candidates from inbound distribution hubs and outbound source hubs.

## Completed — Phase 4: Content propagation analytics

- Time-windowed source-post propagation ranking.
- Distinct destination-channel and observed-forward counts.
- First/last observation interval and destinations-per-observed-hour metric.
- Dashboard propagation panel with observation-velocity context.

## Completed — Phase 4 follow-up: Cross-channel propagation intelligence

- Exact normalized-text SHA-256 matching across distinct Telegram source channels (minimum 40 characters).
- Repeated-content cluster ranking by source channels, destination channels, and observed forwards.
- Ordered observation traces for matched content, with an explicit distinction between observation order and proven causal lineage.
- Channel performance comparison for inbound/outbound forwards, partner counts, and distinct source posts across a shared time window.

## Phase 4 follow-up — Advanced propagation analytics

- Similarity-based matching for edited text and media fingerprints.
- Reconstructed multi-hop causal paths where Telegram provenance supports them.
- CSV export for cluster traces and comparison reports.
- Ranking by observed reach proxies, clearly separated from actual views.

## Phase 5 — SaaS readiness

- User authentication and workspace membership.
- Tenant-scoped data isolation.
- Role-based access and audit events.
- Data retention, export and deletion controls.
- Rate limits, usage metering and billing.

## Non-goals

- Identifying channel owners or private individuals.
- Monitoring private conversations.
- Claiming access to all public Telegram channels.
- Treating a missing observed edge as proof that no forward occurred.
- Equating forward counts with views, impressions or unique audience size.


## Growth Opportunity Engine

- [x] Rank classified Lifestyle channel pairs with shared observed network neighbors and no directly observed pairwise edge.
- [x] Expose shared-neighbor IDs and transparent heuristic score.
- [ ] Add operator notes and outcome tracking for reviewed collaboration hypotheses.
- [ ] Add time-window weighting after enough historical observations exist.


## Growth Action Planner

- [x] Generate prioritized operator actions from unclassified discovered candidates, two-sided network connectors, and classified shared-neighbor pairs.
- [x] Include evidence, priority band, channel references, and a safe next review step for each action.
- [x] Surface the planner in the dashboard; no automatic channel connection, outreach, or monitoring is triggered.


## Growth Campaign Manager

- [x] Persist selected recommendations as workspace-scoped campaign actions.
- [x] Track planned, in-progress, blocked, completed, and archived states.
- [x] Record operator notes and outcomes with audit events.
- [x] Add, filter, and update campaign actions from the dashboard without automated outreach.
