# Telegram data access boundaries

## What the bot can observe

The Telegram Bot API delivers updates for chats where the bot is present and has the required access. For this project, channel posts are received when the bot is an administrator in the channel and Telegram sends the configured `channel_post` updates.

For a channel-origin forward, Telegram can provide `MessageOriginChannel` metadata, including the source channel and original message ID/date. This allows the system to record a channel-level provenance edge.

## What the bot cannot do

- It cannot passively monitor every public Telegram channel.
- It cannot read a channel's complete historical post archive merely because the channel is public.
- It cannot reliably identify every channel that forwarded a post unless updates or public data for those destination channels are available.
- It cannot reveal who viewed a post.
- It cannot expose private forwarding identities or private conversations.
- It cannot infer the real-world identity, location, or personal relationships of channel owners from forwarding activity.

## Coverage interpretation

The graph is an observed-data graph, not a complete Telegram social graph. An absent edge means only that this system has not observed a qualifying forward. It does not prove that no forward occurred.

## Privacy and safety

- Store channel-level origin metadata only.
- Do not persist user-origin or hidden-user-origin identity metadata.
- Do not attempt to deanonymize channel owners or map private relationships.
- Connect additional channels only with administrator authorization.
- Before a commercial multi-tenant launch, add authentication, tenant isolation, retention controls, deletion workflows, and an audit trail.


## Public username lookup

The dashboard can resolve a public channel username through Telegram \`getChat\` and place its public metadata in the review queue. This is not keyword search or passive discovery across Telegram. A bot can only observe future channel posts after an administrator adds it with the required permissions; no historical archive or private-channel access is implied.


## Multi-query public directory crawler

The scheduled Worker queries the public Telediscover directory for a bounded set of lifestyle-related terms and stores public channel/group listing metadata as review candidates. The dashboard can trigger an additional crawl with up to eight operator-supplied terms. Results are deduplicated by public username and retain a directory source link and matched search terms. The crawler respects HTTP 429/503 responses by stopping the current run rather than retrying aggressively. This is indexed-directory coverage, not a crawl of all Telegram: unlisted, private, new, or unindexed channels will be absent. Directory-provided names, descriptions, categories and counts are unverified third-party data. A listing does not grant Telegram access or permission to monitor posts.
