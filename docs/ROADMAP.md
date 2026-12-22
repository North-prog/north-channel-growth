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

## In progress — Phase 3: Discovery operations

- Channel intelligence profile with inbound/outbound metrics, strongest source/destination partners, top propagated posts, and recent observed forwards.\n- Explicit channel connection workflow and consent record.
- Discovered-channel review queue ranked by observed forwards, with root-adjacent filtering and one-click graph exploration.
- Derived first/last-seen timestamps and inbound/outbound connection counts for discovered candidates.
- Incremental graph expansion in both directions through the discovery queue.
- Date-window filtering and export.

## Phase 4 — Content propagation analytics

- Source-post propagation counts across distinct destination channels.
- First-seen and last-seen timelines.
- Propagation velocity and time-window comparisons.
- Repeated-post and cross-channel spread analysis.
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
