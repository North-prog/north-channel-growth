# North Channel Growth

**Telegram channel forward-network intelligence.**

North Channel Growth maps how public channel content moves between Telegram channels. Start from one channel, inspect its observed sources and destinations, then expand outward as additional channels are connected with administrator authorization.

## Product scope

- Discover channel-to-channel forward relationships in both directions.
- Build a directed graph: **source channel → destination channel where the forward was observed**.
- Track individual forwarded posts and how many distinct destination channels they reached.
- Rank the strongest channel connections and most widely propagated source posts.
- Distinguish channels connected to the bot from channels merely discovered as forward sources.
- Keep the analysis channel-centric; do not identify private people or infer personal relationships.

## Dashboard

The Worker serves the dashboard at:

- `/`
- `/dashboard`

The dashboard includes a network explorer, adjustable hop depth, connected/discovered channel counts, a root-adjacent discovery queue with one-click graph exploration, human-reviewed lifestyle channel classification and filters, strongest observed connections, a channel registry, channel intelligence profiles, a most-propagated-posts panel, repeated-content cluster traces, and channel comparison.

## Private beta access

The dashboard and every `/api/*` endpoint require an authenticated session. Telegram's webhook and the non-sensitive health endpoint remain public for platform operation.

The first release is **single-owner, invite-only private beta**. It creates a private workspace for the configured owner; the schema includes workspace membership roles, sessions and audit events, but self-service signup, invitations, and multi-tenant data isolation are not yet enabled. Do not onboard external customers until those controls are implemented and reviewed.

Required Worker secrets:
- `NORTH_ADMIN_EMAIL` — owner login email.
- `NORTH_ADMIN_PASSWORD` — strong owner password (use a unique password of at least 20 characters).

Sessions use random opaque tokens stored only as SHA-256 hashes in D1, HttpOnly/Secure/SameSite=Strict cookies, seven-day expiry, server-side revocation, same-origin login/logout checks, and IP-hash-based login throttling. Passwords are never stored in D1 or Git.

## Deployment

Worker: [north-channel-growth](https://north-channel-growth.northprog.workers.dev)

Stack:
- Cloudflare Workers
- Cloudflare D1
- Telegram Bot API webhook

Existing bindings and secrets:
- D1 binding: `DB`
- Secret: `TELEGRAM_WEBHOOK_SECRET`
- Secret: `BOT_TOKEN` — Telegram Bot API token (required for bot interactions and force-join checks)
- Variable: `FORCE_JOIN_CHANNEL_ID` — numeric channel ID or `@public_channel_username` used by `getChatMember`.
- Variable: `FORCE_JOIN_CHANNEL_URL` — HTTPS `https://t.me/...` invite/public link shown to users.
- Secrets: `NORTH_ADMIN_EMAIL`, `NORTH_ADMIN_PASSWORD` (required for dashboard login)

Never put secret values in Git.

## API

- `GET /health` — service health and configured bindings.
- `POST /telegram/webhook` — authenticated Telegram webhook.
- `GET /api/overview` — connected/discovered channel, edge and forward totals.
- `GET /api/channels` — registered channel directory.
- `GET /api/network-insights?category=lifestyle_scope&limit=12` — ranks manually classified Lifestyle channels by two-sided network structure; bridge score is inbound partner count × outbound partner count, not formal betweenness or audience reach.
- `GET /api/discovery?root=<chat_id>&limit=50&category=lifestyle_scope` — unconnected channel candidates ranked by observed forward activity; optional root limits the queue to directly adjacent candidates. Lifestyle categories are manually reviewed, never inferred from personal identity.
- `POST /api/channel-classifications` — owner/admin-only manual classification of a discovered channel as lifestyle, personal-daily, fashion-beauty, music-entertainment, local-community, or other; use `unclassified` to clear a label.
- `POST /api/channel-access` — owner/admin-only audit record for administrator permission received, revoked, denied, or pending. This records an operator confirmation only; it does not add the bot or grant Telegram access.
- `GET /api/channel?chat_id=<chat_id>` — channel intelligence profile with directional metrics, top partners, propagated posts, and recent forwards.
- `GET /api/activity?channel=<chat_id>&days=30` — daily observed forward activity for a channel, in UTC.
- `GET /api/network?root=<chat_id>&depth=2` — directed network around a root channel; depth is capped at 3.
- `GET /api/forwards?channel=<chat_id>&limit=50` — recent observed forwards touching a channel.
- `GET /api/spread?channel=<chat_id>&limit=20` — source posts ranked by distinct destination channels across retained observations.
- `GET /api/propagation?channel=<chat_id>&days=30&limit=20` — time-windowed propagation with observed spread interval and destinations/hour.
- `GET /api/content-clusters?days=30&limit=25` — exact normalized-text matches observed with multiple source channels.
- `GET /api/content-cluster?fingerprint=<sha256>&days=30` — chronological observations for one matched-content cluster.
- `GET /api/compare?channels=<id1,id2>&days=30` — compare inbound/outbound activity for up to 10 channels.
- `GET /api/workspace` — current private workspace and membership.
- `GET /api/audit?limit=50` — owner/admin audit trail.

See [API reference](docs/API.md), [architecture](docs/ARCHITECTURE.md), [Telegram limitations](docs/TELEGRAM_LIMITATIONS.md), [operations](docs/OPERATIONS.md), and [roadmap](docs/ROADMAP.md).

## Local development

```bash
npm install
npm run dev
```

Deploy with:

```bash
npm run deploy
```

Apply D1 migrations with:

```bash
npm run db:migrations:remote
```

## Telegram bot force-join gate

Set `FORCE_JOIN_CHANNEL_ID` and `FORCE_JOIN_CHANNEL_URL` to enable the Persian-language membership gate for Telegram bot users. On `/start` or another incoming private message, the bot checks membership using `getChatMember`; non-members receive a channel-join link and a **عضو شدم؛ بررسی کن** button. The callback re-checks membership server-side before confirming access. `creator`, `administrator`, `member`, and `restricted` with `is_member=true` count as members; `left` and `kicked` do not.

**Telegram setup requirement:** add the bot to the required channel as an administrator (with no posting permissions required) so `getChatMember` can reliably inspect other users. Configure the webhook to receive `message` and `callback_query` updates. Keep the bot token in Worker Secrets and the channel ID/link in Worker Variables; never commit credentials. If either force-join variable is missing or the link is invalid, users are told the gate is not configured rather than being granted access.

This gate currently protects the Telegram bot interaction entry point. It does not gate the separate web dashboard login.

## Important coverage limitation

Telegram's Bot API does not provide passive access to every public channel or a complete historical archive. The bot receives channel posts only from channels where it is present and authorized. A discovered channel is not automatically monitored; an administrator must add the bot before its posts can contribute further edges.

The graph is an **observed-data graph**, not a complete Telegram network. Missing edges do not prove that no forwarding occurred. Forward counts are not views, impressions, or unique audience estimates.

## Dashboard and tests
Hash-routed views with a sidebar (bottom bar on mobile). Run `npm test`. See [docs/AUDIT_REPORT.md](docs/AUDIT_REPORT.md).
