# Telegram integrations

## Providers

- **Telediscover** remains the existing public-directory source.
- **Telemetr.io** adapter uses `GET /v1/usage/info` for a credential check and `GET /v1/channels/search` for discovery previews.
- **TGStat** adapter uses its channel search and language dictionary endpoints.
- **Telegram Bot API** remains the webhook and permitted bot-metadata integration.
- **MTProto / Telethon** must run as a separate long-lived service. Cloudflare Workers are not a suitable host for a persistent MTProto client connection.

## Worker secrets

Configure these as encrypted Worker secrets, never as repository files or frontend variables:

- `TELEMETRIO_API_KEY`
- `TGSTAT_API_TOKEN`
- `MTPROTO_BRIDGE_URL`
- `MTPROTO_BRIDGE_SECRET`

Existing `BOT_TOKEN` and `TELEGRAM_WEBHOOK_SECRET` continue to serve the Bot API integration.

## Endpoints

- `GET /api/integrations/status` — reports which providers are configured.
- `POST /api/integrations/test` — checks Telemetr and TGStat credentials.
- `POST /api/integrations/search` with `{"provider":"telemetr"|"tgstat","query":"عبارت فارسی"}` — returns a Persian-filtered preview. It deliberately does not persist results yet.

All endpoints require an authenticated workspace session; test and search are owner/admin only.

## MTProto deployment boundary

Run Telethon in a separate Python service (for example a small always-on container). The bridge should authenticate to this Worker using `MTPROTO_BRIDGE_SECRET`, use an allowlist of permitted operations, enforce Telegram flood-wait responses, and send only public channel metadata or data from chats/channels where the account has legitimate access. Never expose login codes, 2FA passwords, API hashes, or session strings to the browser or logs.

The account API ID/hash are separate from the phone number and require Telegram's API application registration. A Telegram account session is not needed for the Bot API or analytics provider adapters.

## Persian-language classification

Provider language metadata is preferred. Script-based fallback requires Persian-specific characters to avoid treating Arabic-only text as Persian. This conservative rule can miss Persian channels whose metadata contains only shared Arabic-script characters; review uncertain results rather than silently accepting them.

## Billing and limits

Telemetr and TGStat may require API entitlements or paid quotas. Credential checks and preview searches should be run sparingly. Never assume a plan grants access to every endpoint.
