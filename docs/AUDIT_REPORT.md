# Audit report (2026-12-24, base bb84934)

## Fixed
| Severity | File | Root cause | Fix |
|---|---|---|---|
| Critical | dashboard.js | `\d` inside a template literal shipped as `d`; no chat ID validated, dashboard never loaded | escape as `\\d` |
| Critical | worker.js | `\\d` in a regex literal rejected every campaign action with channel IDs | `\d` |
| Critical | worker.js | "Not assessed" (empty label) made every campaign save fail | empty clears the label |
| High | dashboard.js | Profile buttons in four panels had no handler | delegated handler |
| High | wrangler.toml | Daily 03:15 UTC collection advertised, no cron in config | `[triggers]` added |
| High | worker.js | Partial webhook failure left edge counts wrong forever | idempotent writes, counts derived from events |
| High | worker.js | Posts stored and analysed after permission revoked/denied | skipped |
| Medium | worker.js | Archiving erased completion time | preserved |
| Medium | worker.js | "7d" and period deltas invented from too few samples | null until enough data |
| Medium | worker.js | No clickjacking protection; malformed cookie caused 500 | headers, safe decode |
| Medium | migrations | Base tables missing, fresh install failed | 0000 baseline (copied from production) |
| Low | dashboard.js | Hard-coded real channel ID | first registered channel |

## Open
- High: channels, edges and classifications are global, not workspace-scoped (blocks multi-workspace SaaS).
- High: snapshot collection loops up to 250 channels in one invocation; Workers subrequest limits may apply. Batch it.
- Medium: bot removal never clears `connected_at` (handle `my_chat_member`).
- Medium: changing the admin password does not revoke sessions.
- Medium: login rate limit is per IP and not atomic.
- Medium: campaign baseline/follow-up have no maximum distance from the target date; old actions outside the selected range show no baseline.
- Low: expired sessions are never purged; content under revoked consent that was stored earlier is kept.

## Recommended next
Workspace scoping, queued collection, date-tolerance for measurements, CSV export, per-campaign control channel (still descriptive, not causal).

## Verification
Code and local only: `npm test` (Node 22+, SQLite stand-in for D1) and a headless browser pass at 1280px and 390px on an empty database. Not verified: real D1, Cloudflare runtime, cron, Telegram, production.

## Before deploying
Checked read-only on 2026-12-24: production tables and columns already match, and the 03:15 cron exists. No migration is needed. There is no `d1_migrations` table, so do NOT run `db:migrations:remote` (0008 would fail on existing columns). Deploy with `npx wrangler deploy`; undo with `npx wrangler rollback`.
