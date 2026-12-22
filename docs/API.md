# HTTP API reference

All API responses are JSON. The dashboard and API are served from the same Worker origin.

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

## GET /api/discovery?root=<chat_id>&limit=50

Returns unconnected channels discovered through observed forwards. Results include inbound/outbound forward totals, connection counts, and first/last observed timestamps. When `root` is supplied, results are limited to discovered channels directly connected to that root. Limit is bounded from 1 to 200. This is a review queue only: it does not connect to or monitor a discovered channel.

## GET /api/activity?channel=<chat_id>&days=30

Returns daily observed forward counts, distinct source posts, and destination-channel counts for the last 7 to 180 days. The optional channel filter includes events where the channel is the source or destination. Dates are grouped in UTC; this is observed activity, not total Telegram activity.

## GET /api/channel?chat_id=<chat_id>\n\nReturns one channel's intelligence profile: connection and forward totals by direction, first/last observed timestamps, strongest source and destination channels, recent observed forwards, and the channel's most propagated source posts. This is based only on forward events visible to the bot.\n\n## GET /api/network?root=<chat_id>&depth=2

Returns a directed neighborhood around a numeric Telegram chat ID. Depth is bounded from 1 to 3. Edges are oriented from the channel where the original post was published to the channel where a forward was observed.

Response fields include `nodes`, `edges`, and a `coverage_note`.

## GET /api/forwards?channel=<chat_id>&limit=50

Returns recent individual forward events where the requested channel is either the source or destination. Limit is bounded from 1 to 100.

## GET /api/propagation?channel=<chat_id>&days=30&limit=20\n\nRanks source posts observed during the selected 7–180-day window. Returns distinct destination count, observed forward count, first/last observation timestamps, elapsed observation interval in seconds, and destinations per observed hour. The optional channel filter selects source posts from that channel. Velocity is calculated only when first and last observations differ; it is not publication-to-viral time or a total-reach estimate.\n\n## GET /api/spread?channel=<chat_id>&limit=20

Ranks source posts by distinct destination channels across all retained observations. The optional channel filter restricts results to source posts from that channel. Limit is bounded from 1 to 100.

Each result includes source channel metadata, source message ID, distinct destination count, observed forward count, and first/last observation timestamps.

When the source channel has a public username, the dashboard constructs a Telegram message link. That link is a convenience and does not guarantee that the post remains publicly available.

## POST /telegram/webhook

Telegram webhook endpoint. Requires the configured `X-Telegram-Bot-Api-Secret-Token` header. The Worker processes `channel_post` updates and records channel-origin forwards only.
