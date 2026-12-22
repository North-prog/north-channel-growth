# North Channel Growth

Telegram channel forward-network intelligence, starting with one connected channel and expanding through observable public channel-to-channel forwards.

## Current scope

- Capture channel posts delivered to the Telegram bot webhook.
- Extract channel-origin forward metadata from Telegram's `forward_origin`.
- Record directed edges: **source channel → channel where the forwarded post appeared**.
- Store individual forward events and aggregate edge counts in Cloudflare D1.
- Expose read-only endpoints for network inspection.
- Keep the system channel-centric. It does not identify private individuals, infer personal relationships, or claim access to channels where the bot has no access.

## Important Telegram limitation

The Bot API only delivers updates for chats where the bot is present and authorized. This project cannot passively monitor every Telegram channel or reconstruct complete historical forward activity. Network coverage grows as additional channels are connected and their posts are received. For channels that forward a post from the starting channel, the bot must also receive updates from those destination channels to observe the forward.

## Stack

- Cloudflare Workers
- Cloudflare D1
- Telegram Bot API webhook

## Existing deployment

The initial Worker deployment is:

`https://north-channel-growth.northprog.workers.dev`

Expected Worker bindings/secrets:

- D1 binding: `DB`
- Secret: `BOT_TOKEN` (reserved for future Bot API calls; never commit it)
- Secret: `TELEGRAM_WEBHOOK_SECRET`

## Setup

1. Apply `migrations/0001_forward_network.sql` to the existing D1 database.
2. Deploy `src/worker.js` as the Worker entry point with the `DB` binding.
3. Configure the Telegram webhook to `/telegram/webhook`, with the same secret stored as `TELEGRAM_WEBHOOK_SECRET`.
4. Add the bot as an administrator to each channel whose posts should be observed, with the minimum permissions required to receive channel posts.
5. Publish a few test forwards between connected channels and inspect `/api/network` and `/api/forwards`.

## Endpoints

- `GET /health` — service and binding health.
- `POST /telegram/webhook` — authenticated Telegram webhook.
- `GET /api/network?root=<chat_id>&depth=2` — directed channel network around a root channel.
- `GET /api/forwards?channel=<chat_id>&limit=50` — recent observed forwards touching a channel.

All network results represent observed channel-origin forwards only. Missing edges do not prove that no forwarding relationship exists.

## Data model

- Existing `channels`, `channel_posts`, and `webhook_events` tables are retained.
- `forward_events` stores each observed forwarded channel post.
- `channel_edges` aggregates source-to-destination channel relationships.

See `docs/ARCHITECTURE.md` and `docs/TELEGRAM_LIMITATIONS.md`.
