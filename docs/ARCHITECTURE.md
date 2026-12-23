# Architecture

## Product boundary

The first release is a channel-to-channel content provenance explorer. It starts with the existing Bella channel connection and expands only when the bot can observe posts in additional channels.

The graph is directional:

`source channel → destination channel`

An edge is created when a post received in a connected destination channel contains Telegram channel-origin forward metadata identifying the source channel.

## Ingestion flow

1. Telegram sends a `channel_post` update to the Worker webhook.
2. The Worker validates `X-Telegram-Bot-Api-Secret-Token`.
3. The post is saved in the existing `channel_posts` table.
4. If `forward_origin.type === "channel"`, the source channel is registered and a unique forward event is inserted.
5. A new event increments the aggregate edge count in `channel_edges`.
6. The API exposes the observed edge list and neighborhood around a root channel.

Duplicate webhook deliveries are idempotent through `webhook_events` and the unique key on `forward_events(destination_chat_id, destination_message_id)`. Edge counts are incremented only when a new forward event is inserted.

## Graph semantics

- A -> B means a post originating in A was observed as a forward in B.
- It does not mean the owners know each other or have a personal relationship.
- Repeated forwards increase `forward_count`.
- `first_seen_at` and `last_seen_at` describe when this system observed the edge, not necessarily when the underlying relationship began.
- The API currently returns a bounded neighborhood (maximum depth 3 and maximum 1,000 candidate edges).

## Storage

### Existing tables retained

- `channels`
- `channel_posts`
- `webhook_events`

### New tables

- `forward_events`: one row per observed forwarded destination post.
- `channel_edges`: aggregated directed source/destination pair.

The raw update copy stored by this Worker sanitizes non-channel forward origins. Channel-origin metadata is retained because it is required to build the graph.

## Lifestyle discovery taxonomy

- Newly discovered channels remain unclassified until an owner/admin reviews their public channel content.
- The reviewer can assign a coarse content category: lifestyle, personal-daily, fashion/beauty, music/entertainment, local community, or other.
- The discovery queue can be filtered to the lifestyle scope or an individual category.
- Classification is a channel-content label only. The system does not infer a channel owner's age, gender, identity, relationships, or private traits.
- Classification changes are auditable and do not connect to or monitor the channel. Bot access still requires explicit administrator permission.

## Network role ranking

- A read-only insight endpoint ranks manually classified Lifestyle channels using observed inbound and outbound partner counts.
- Bridge score is the product of inbound and outbound partner counts. It highlights nodes with links on both sides, but is not formal betweenness centrality or a measure of reach, popularity, or influence.
- Rankings are limited to data observed by the bot in channels where it has access; category labels remain human-reviewed.

## Channel access permission ledger

- The discovery queue separates content classification from administrator permission.
- Owner/admin operators can record permission received, pending, denied, or revoked for a discovered channel.
- Each change stores the operator, timestamp, optional note, and an audit event.
- A permission record is not proof independently verified by Telegram and does not add the bot or grant access. The bot becomes connected only after Telegram delivers a channel post update.

## Expansion strategy

1. Keep the existing starting channel connected.
2. Add another channel only with its administrator's permission and bot access.
3. Observe posts in that channel.
4. Add graph edges when source-channel metadata is present.
5. Repeat outward from channels discovered through forwards, subject to access and consent.

A discovered source channel is not automatically monitored. The bot must be added to that channel to observe its own posts and outgoing forwards.

## Private-beta authentication boundary

- Dashboard HTML and all analytics APIs require a valid D1-backed session; the Telegram webhook remains independently authenticated by Telegram's secret-token header.
- Owner credentials are Worker secrets, not database values. Sessions are random opaque tokens; only SHA-256 token hashes are persisted.
- Sessions expire after seven days and can be revoked server-side. Cookies are Secure, HttpOnly and SameSite=Strict.
- Login attempts are throttled by hashed client IP; login success/failure and logout create audit events.
- The initial workspace is single-owner and invite-only. Workspace/member/role tables are present, but channel rows and analytics are still one shared dataset. This release is not multi-tenant and must not be sold or opened to external workspaces yet.

## Future work

- Add a channel connection registry with explicit owner consent and verification.
- Add pagination and date filters to the network API.
- Add graph centrality and time-window trend calculations.
- Add an authenticated dashboard and tenant-scoped access controls before offering SaaS.
- Add automated tests against mocked Telegram updates and D1.
