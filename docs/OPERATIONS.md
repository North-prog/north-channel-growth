# Operations

## Local development

1. Install Node.js LTS.
2. Run `npm install`.
3. Authenticate Wrangler with the intended Cloudflare account.
4. Run `npm run dev`.

The Worker uses the existing D1 binding configured in `wrangler.toml`.

## Database migrations

Apply migrations locally:

`npm run db:migrations:local`

Apply migrations to the configured remote D1 database:

`npm run db:migrations:remote`

Do not re-run the initial additive SQL manually after Wrangler has recorded it in `d1_migrations`. For an already migrated database, Wrangler will skip the applied migration.

## Secrets

Configure secrets through Wrangler; never commit their values:

- `TELEGRAM_WEBHOOK_SECRET`
- `BOT_TOKEN`\n- `NORTH_ADMIN_EMAIL` — private-beta owner login email.\n- `NORTH_ADMIN_PASSWORD` — unique password of at least 20 characters; never commit it.

The webhook secret must match the secret configured in Telegram's webhook registration.

## Deploy

`npm run deploy`

After deployment, the dashboard is served at `/` and `/dashboard`. Both require login. Set the two owner secrets before inviting the owner to sign in. The first successful login provisions the private workspace and owner membership.

## Telegram channel onboarding

1. Obtain permission from the channel administrator.
2. Add the bot as a channel administrator with the minimum permissions required to receive channel posts.
3. Ensure the webhook is configured to receive `channel_post` updates.
4. Publish or forward content in the connected channel.
5. The channel is marked connected when an update is received.
6. A channel seen only as a forward source is registered as discovered, not connected.

The system does not automatically add the bot to discovered channels.
