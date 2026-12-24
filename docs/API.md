# HTTP API reference

All API responses are JSON. The dashboard and API are served from the same Worker origin. Except for `/health`, all `/api/*` routes require a valid authenticated workspace session cookie. Unauthenticated requests receive HTTP 401.

## POST /auth/login

Accepts JSON `{ "email": "...", "password": "..." }` and sets a Secure, HttpOnly, SameSite=Strict session cookie. Owner credentials are read from Worker secrets and are never stored in D1. Failed attempts are rate-limited by a hash of the connecting IP.

## GET /auth/me

Returns the authenticated email, role, and workspace name. Requires a valid session.

## POST /auth/logout

Revokes the current server-side session and expires the cookie. Same-origin requests only.

## GET /api/workspace

Returns the authenticated workspace, its members and assigned roles. The current deployment provisions one owner-only workspace.

## GET /api/audit?limit=50

Returns recent workspace audit events. Restricted to owner and admin roles; limit is bounded from 1 to 200.

## GET /health

Returns Worker/database configuration status. It does not expose secret values.

## GET /api/overview

Returns aggregate system counts:

- `total_channels`
- `connected_channels`
- `discovered_channels`
- `network_connections`
- `observed_forwards`

A channel is connected after the Worker has received a channel-post update from it. A channel found only in forward-origin metadata is discovered.

## GET /api/channels

Returns up to 250 registered channels, connected first.

Each row includes Telegram chat ID, username/title when available, connected timestamp, and a boolean `connected`.

## GET /api/discovery?root=<chat_id>&limit=50&category=lifestyle_scope

Returns unconnected channels discovered through observed forwards. Optional `category` filters by `lifestyle`, `personal-daily`, `fashion-beauty`, `music-entertainment`, `local-community`, `other`, or `unclassified`. `lifestyle_scope` includes the first five lifestyle-oriented categories. Results include any reviewed category and classification notes. A label is a human review of public channel content, not an inference about the channel owner or audience. Results include inbound/outbound forward totals, connection counts, and first/last observed timestamps. When `root` is supplied, results are limited to discovered channels directly connected to that root. Limit is bounded from 1 to 200. This is a review queue only: it does not connect to or monitor a discovered channel.

## POST /api/channel-access

Owner/admin-only JSON endpoint: `{ "chat_id": "...", "status": "permission_received" }`. Supported statuses are `permission_received`, `permission_revoked`, `permission_denied`, and `pending`; optional `notes` are retained with the record. The endpoint requires the channel to exist in the observed channel registry and records the actor and timestamp. This is an auditable operator assertion of administrator permission, not a Telegram API action: it does not add the bot, change Telegram permissions, or start monitoring. The discovery queue returns `access_status`, `access_notes`, and `access_updated_at` when a record exists.

## POST /api/channel-classifications

Owner/admin-only JSON endpoint: `{ "chat_id": "...", "category": "personal-daily", "notes": "optional review note" }`. Categories are `lifestyle`, `personal-daily`, `fashion-beauty`, `music-entertainment`, `local-community`, and `other`. Set `category` to `unclassified` to clear a label. The channel must already exist in the observed channel registry. Changes are recorded in the workspace audit log.


## GET /api/activity?channel=<chat_id>&days=30

Returns daily observed forward counts, distinct source posts, and destination-channel counts for the last 7 to 180 days. The optional channel filter includes events where the channel is the source or destination. Dates are grouped in UTC; this is observed activity, not total Telegram activity.

## GET /api/channel?chat_id=<chat_id>

Returns one channel's intelligence profile: connection and forward totals by direction, first/last observed timestamps, strongest source and destination channels, recent observed forwards, and the channel's most propagated source posts. This is based only on forward events visible to the bot.

## GET /api/network-insights

Optional `category` supports `lifestyle_scope` (default), `all`, `lifestyle`, `personal-daily`, `fashion-beauty`, `music-entertainment`, and `local-community`. `limit` is clamped to 5–50. Returns observed inbound/outbound partner counts and forwards for classified channels. `bridge_score` is inbound partner count multiplied by outbound partner count; `network_role` labels two-sided connectors, inbound distribution hubs, and outbound source hubs. This is a structural proxy, not formal betweenness centrality, audience reach, influence, or causal lineage.

## GET /api/network?root=<chat_id>&depth=2

Returns a directed neighborhood around a numeric Telegram chat ID. Depth is bounded from 1 to 3. Edges are oriented from the channel where the original post was published to the channel where a forward was observed.

Response fields include `nodes`, `edges`, and a `coverage_note`.

## GET /api/forwards?channel=<chat_id>&limit=50

Returns recent individual forward events where the requested channel is either the source or destination. Limit is bounded from 1 to 100.

## GET /api/propagation?channel=<chat_id>&days=30&limit=20

Ranks source posts observed during the selected 7–180-day window. Returns distinct destination count, observed forward count, first/last observation timestamps, elapsed observation interval in seconds, and destinations per observed hour. The optional channel filter selects source posts from that channel. Velocity is calculated only when first and last observations differ; it is not publication-to-viral time or a total-reach estimate.

## GET /api/spread?channel=<chat_id>&limit=20

Ranks source posts by distinct destination channels across all retained observations. The optional channel filter restricts results to source posts from that channel. Limit is bounded from 1 to 100.

Each result includes source channel metadata, source message ID, distinct destination count, observed forward count, and first/last observation timestamps.

When the source channel has a public username, the dashboard constructs a Telegram message link. That link is a convenience and does not guarantee that the post remains publicly available.

## GET /api/content-clusters?days=30&limit=25

Groups newly observed forwards by exact normalized-text SHA-256 fingerprint and returns clusters seen with at least two distinct Telegram source channels. Text is normalized with Unicode NFKC, lowercase conversion, and whitespace collapsing; content shorter than 40 characters is excluded. The response includes source/destination channel counts and first/last observation timestamps. Fingerprints are one-way digests; message text is not returned.

## GET /api/content-cluster?fingerprint=<sha256>&days=30

Returns the ordered forward observations for one fingerprint, including source/destination channel IDs, message IDs, and observation timestamps. This is an observed sequence, not proof of a causal chain: identical text can be independently reposted.

## GET /api/compare?channels=<id1,id2>&days=30

Compares 1–10 numeric channel IDs over a 7–180-day window. Returns inbound/outbound observed forwards, inbound/outbound partner counts, distinct source posts, and total observed forwards. Results represent bot coverage, not audience size, views, or total channel performance.

## POST /telegram/webhook

Telegram webhook endpoint. Requires the configured `X-Telegram-Bot-Api-Secret-Token` header. The Worker processes `channel_post` updates and records channel-origin forwards only.


## GET /api/growth-opportunities

Optional `category` supports `lifestyle_scope` (default), `all`, `lifestyle`, `personal-daily`, `fashion-beauty`, `music-entertainment`, and `local-community`. `limit` is clamped to 5–40. Returns pairs of classified channels that share one or more observed network neighbors and do not yet have a directly observed edge between them. The score is twice the shared-neighbor count plus a small same-category bonus. Shared-neighbor IDs are returned for transparent review. These are exploratory growth/collaboration hypotheses only: they do not prove audience overlap, mutual interest, collaboration intent, or causal forwarding.


## GET /api/growth-actions

Optional `limit` is clamped to 5–40 (default 20). Returns prioritized operator actions generated from observed forward edges and human-reviewed channel classifications: classify high-activity discovered candidates, review two-sided network connectors, and inspect classified channel pairs sharing observed neighbors. Each action includes its type, priority, evidence, channel IDs, and a suggested review step. Priority is an operational heuristic, not a growth prediction or claim about audience size, owner identity, collaboration intent, or causal forwarding. Discovered channels are not monitored automatically; explicit administrator permission is required before connecting the bot.


## GET /api/campaign-actions?status=planned&limit=50

Returns the authenticated workspace's saved growth campaign actions. Optional status is one of `planned`, `in_progress`, `blocked`, `completed`, or `archived`; limit is bounded to 1–100.

## POST /api/campaign-actions

Owner/admin-only. Saves a recommendation into the current workspace with `source_action_type`, `title`, `priority`, optional `evidence`, `channel_ids`, and an optional idempotency `action_key`. New items start as `planned`; repeated action keys do not create duplicates.

## PATCH /api/campaign-actions

Owner/admin-only JSON body: `{ "id": "...", "status": "in_progress", "notes": "...", "outcome": "..." }`. Updates status, operator notes, and outcome; changes are workspace-scoped and audited. No Telegram outreach or channel permission changes are performed.


## GET /api/campaign-performance

Returns workspace-scoped campaign execution metrics: counts by status, completion rate excluding archived actions, average elapsed time from action creation to completion, breakdowns by action type and priority, and recent completed/blocked items. This measures operational workflow progress only. It does not measure follower growth, reach, audience response, or causal campaign impact; free-text outcomes are not automatically scored.


## GET /api/growth-measurements?days=90&window_days=7

Returns daily Telegram member-count snapshots for channels that are both connected to the bot and have recorded `permission_received` consent. The `days` parameter is bounded from 7 to 365. Includes latest member counts, 7-day and selected-period changes, and campaign comparisons using a selectable 7-, 14-, or 30-day follow-up window. The baseline is the latest snapshot on or before campaign action creation; the follow-up is the first snapshot on or after the window target. Comparisons without both samples are explicitly marked as awaiting baseline or follow-up rather than using an earlier sample.

## POST /api/growth-measurements/collect

Owner/admin-only manual collection. Calls Telegram Bot API `getChatMemberCount` for eligible channels and upserts one daily snapshot per channel. Returns eligible, collected, and failed counts. A scheduled collection runs daily at 03:15 UTC.


## Real growth measurement endpoints

### GET /api/growth-measurements?days=90
Returns daily Telegram member-count snapshots and descriptive pre/post observations for saved campaign actions. The window is clamped to 7–365 days. Data is limited to channels with a non-null connected_at timestamp and an administrator-recorded `permission_received` consent. It reports member counts and deltas, not views, engagement, unique reach, or causal campaign impact.

### POST /api/growth-measurements/collect
Owner/admin-only manual collection. Calls Telegram Bot API `getChatMemberCount` for eligible channels and upserts one daily snapshot per channel. Returns eligible, collected, and failed counts. A scheduled collection runs daily at 03:15 UTC.

Growth-measurement channel records also include sample_count, expected_daily_samples, sample_coverage_pct, and longest_sample_gap_days. Coverage is calculated only between the first and latest stored daily samples in the selected lookback; it is a collection-completeness indicator, not a measure of channel activity.


## POST /api/discovery/lookup

Owner/admin-only JSON body: \`{ "username": "@publicchannel" }\` or a public \`t.me\` channel link. The Worker calls Telegram \`getChat\` and registers the public channel metadata as an unconnected discovery candidate. This is a manual public-username lookup, not a global Telegram search. It does not add the bot, grant permissions, or monitor posts. The candidate appears in the unconnected Discovery queue; administrator authorization is still required before monitoring.


## POST /api/discovery/crawl

Owner/admin-only. Optional JSON body: `{ "queries": ["fashion", "beauty"] }`. Accepts up to eight topic terms (2–80 characters each). When omitted, the Worker searches a bounded set of default lifestyle topics. Results are collected from the public Telediscover directory search API, deduplicated by public username, and stored as external discovery candidates with source URL, indexed category/language/member count when supplied, matched query terms, and a deterministic heuristic match score. The endpoint does not add the bot to channels or read channel posts. The scheduled daily task also runs the bounded default crawl. Directory coverage is incomplete and third-party metadata can be stale.
