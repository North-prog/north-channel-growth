# Implementation status

## Deployed

- GitHub repository: `North-prog/north-channel-growth`.
- Cloudflare Worker: `north-channel-growth`.
- Cloudflare D1: `north-channel-db`.
- Additive forward-network migration is applied to D1.
- Existing Worker D1 binding and secret bindings were retained during deployment.
- Worker logs and traces are enabled.
- Starting channel `@callmelittlecattt` (Bella) is registered in `channels`.
- Existing captured posts were retained; no existing rows were deleted.
- Dashboard is served at `/` and `/dashboard`.
- Dashboard includes network visualization, adjustable hop depth, connected/discovered channel counts, strongest observed connections, channel registry, and most-propagated-post ranking.
- APIs include `/api/overview`, `/api/channels`, `/api/network`, `/api/forwards`, `/api/spread`, `/api/discovery`, `/api/channel`, `/api/activity`, and `/api/propagation`.\n- Channel profiles include daily activity timelines and directional source/destination metrics.\n- Propagation analytics rank source posts in configurable time windows and calculate observed spread intervals and destinations per observed hour.\n- Dashboard propagation panel distinguishes bot-observation velocity from original publication-to-spread time.\n- Discovery queue ranks unconnected channels by observed inbound/outbound forward activity and can be scoped to channels directly adjacent to a selected root.\n- Dashboard discovery candidates include an Explore action to pivot the graph root to a discovered channel.

## Data collection boundaries

- New qualifying forwards are recorded only when Telegram delivers a channel-post update to the bot.
- Historical Telegram posts are not backfilled by the Bot API.
- A source channel discovered in a forward is registered as a node, but it is not monitored automatically.
- A destination channel's forwards of Bella posts are observable only if the bot receives that destination channel's `channel_post` updates.
- Forward counts are not views, impressions, or unique audience estimates.

## Not yet implemented

- Authenticated dashboard and user/workspace accounts.
- Explicit channel-owner consent and connection workflow. The discovery queue does not itself grant access; an administrator must add the bot to a channel.
- SaaS tenant isolation and billing.
- Historical import/backfill from authorized data exports.
- Public channel discovery crawler.
- Cross-channel propagation sequence reconstruction and repeated-post clustering.\n- Comparative channel performance over equivalent windows.\n- CSV export and export/data-retention controls.
- Export and data-retention controls.

## Validation status

Per the current project instruction, no new end-to-end or live Telegram test was run during this increment. Deployment was accepted by the Cloudflare API; runtime behavior remains unverified until a later test is authorized.
