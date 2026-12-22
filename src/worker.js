import { dashboard } from "./dashboard.js";

const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
    },
  });

async function verifyToken(provided, expected) {
  const encoder = new TextEncoder();
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const a = new Uint8Array(providedHash);
  const b = new Uint8Array(expectedHash);
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) difference |= a[i] ^ b[i];
  return difference === 0;
}

function channelOrigin(message) {
  const origin = message?.forward_origin;

  // Only channel-to-channel provenance is useful for this product.
  // Do not store user or hidden-user forward origins.
  if (origin?.type === "channel" && origin.chat?.id != null) {
    return {
      chatId: String(origin.chat.id),
      username: origin.chat.username ?? null,
      title: origin.chat.title ?? null,
      messageId: Number.isInteger(origin.message_id) ? origin.message_id : null,
      date: Number.isInteger(origin.date) ? origin.date : null,
    };
  }

  // Compatibility with older Bot API payloads.
  if (message?.forward_from_chat?.id != null) {
    return {
      chatId: String(message.forward_from_chat.id),
      username: message.forward_from_chat.username ?? null,
      title: message.forward_from_chat.title ?? null,
      messageId: Number.isInteger(message.forward_from_message_id)
        ? message.forward_from_message_id
        : null,
      date: Number.isInteger(message.forward_date) ? message.forward_date : null,
    };
  }

  return null;
}

async function registerChannel(db, chat, connected = false) {
  if (!chat?.id) return;
  await db.prepare(
    `INSERT INTO channels
      (telegram_chat_id, username, title, connected_at)
     VALUES (?, ?, ?, CASE WHEN ? = 1 THEN datetime('now') ELSE NULL END)
     ON CONFLICT(telegram_chat_id) DO UPDATE SET
       username = COALESCE(excluded.username, channels.username),
       title = COALESCE(excluded.title, channels.title),
       connected_at = CASE
         WHEN ? = 1 THEN COALESCE(channels.connected_at, datetime('now'))
         ELSE channels.connected_at
       END`
  ).bind(
    String(chat.id),
    chat.username ?? null,
    chat.title ?? null,
    connected ? 1 : 0,
    connected ? 1 : 0
  ).run();
}

async function contentFingerprint(post) {
  const raw = post?.text ?? post?.caption ?? "";
  const normalized = String(raw)
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  // Short generic captions create false-positive clusters; only fingerprint
  // substantive text. The normalized content itself is never returned by APIs.
  if (normalized.length < 40) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function storeChannelPost(update, env) {
  const post = update.channel_post;
  const destinationId = String(post.chat.id);
  const origin = channelOrigin(post);
  const fingerprint = origin && origin.chatId !== destinationId ? await contentFingerprint(post) : null;

  await registerChannel(env.DB, post.chat, true);

  // Preserve the existing raw_update field while excluding non-channel
  // forward-origin identity metadata from the stored copy.
  const safePost = { ...post };
  if (post.forward_origin) {
    safePost.forward_origin = origin
      ? {
          type: "channel",
          chat: {
            id: Number(origin.chatId),
            username: origin.username,
            title: origin.title,
          },
          message_id: origin.messageId,
          date: origin.date,
        }
      : { type: post.forward_origin.type ?? "other" };
  }
  const safeUpdate = { ...update, channel_post: safePost };

  await env.DB.prepare(
    `INSERT OR IGNORE INTO channel_posts
      (telegram_chat_id, message_id, post_date, text, raw_update)
     VALUES (?, ?, ?, ?, ?)`
  ).bind(
    destinationId,
    post.message_id,
    post.date ?? null,
    post.text ?? post.caption ?? null,
    JSON.stringify(safeUpdate)
  ).run();

  if (!origin || origin.chatId === destinationId) return;

  // A forward is an observed directed content edge:
  // origin/source channel -> channel where this post appeared.
  await registerChannel(env.DB, {
    id: origin.chatId,
    username: origin.username,
    title: origin.title,
  }, false);

  const eventResult = await env.DB.prepare(
    `INSERT OR IGNORE INTO forward_events
      (source_chat_id, source_username, source_title, source_message_id,
       destination_chat_id, destination_username, destination_title,
       destination_message_id, forwarded_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    origin.chatId,
    origin.username,
    origin.title,
    origin.messageId ?? 0,
    destinationId,
    post.chat.username ?? null,
    post.chat.title ?? null,
    post.message_id,
    origin.date
  ).run();

  // Store a one-way fingerprint only for newly recorded channel-origin forwards.
  if ((eventResult.meta?.changes ?? 0) > 0 && fingerprint && eventResult.meta?.last_row_id) {
    const normalizedLength = String(post.text ?? post.caption ?? "")
      .normalize("NFKC")
      .replace(/\s+/g, " ")
      .trim().length;
    await env.DB.prepare(
      `INSERT OR IGNORE INTO forward_content_fingerprints
        (forward_event_id, fingerprint, normalized_length)
       VALUES (?, ?, ?)`
    ).bind(eventResult.meta.last_row_id, fingerprint, normalizedLength).run();
  }

  // Increment the aggregate only when a new forward event was inserted.
  if ((eventResult.meta?.changes ?? 0) > 0) {
    await env.DB.prepare(
      `INSERT INTO channel_edges
        (source_chat_id, source_username, source_title,
         destination_chat_id, destination_username, destination_title,
         forward_count, first_seen_at, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, datetime('now'), datetime('now'))
       ON CONFLICT(source_chat_id, destination_chat_id) DO UPDATE SET
         source_username = COALESCE(excluded.source_username, channel_edges.source_username),
         source_title = COALESCE(excluded.source_title, channel_edges.source_title),
         destination_username = COALESCE(excluded.destination_username, channel_edges.destination_username),
         destination_title = COALESCE(excluded.destination_title, channel_edges.destination_title),
         forward_count = channel_edges.forward_count + 1,
         last_seen_at = datetime('now')`
    ).bind(
      origin.chatId,
      origin.username,
      origin.title,
      destinationId,
      post.chat.username ?? null,
      post.chat.title ?? null
    ).run();
  }
}

async function getNetwork(db, root, depth) {
  const visited = new Set([root]);
  let frontier = new Set([root]);
  const selected = new Map();

  for (let level = 0; level < depth && frontier.size; level += 1) {
    const ids = [...frontier];
    const placeholders = ids.map(() => "?").join(", ");
    const result = await db.prepare(
      `SELECT source_chat_id, source_username, source_title,
              destination_chat_id, destination_username, destination_title,
              forward_count, first_seen_at, last_seen_at
         FROM channel_edges
        WHERE source_chat_id IN (${placeholders})
           OR destination_chat_id IN (${placeholders})
        ORDER BY forward_count DESC
        LIMIT 1000`
    ).bind(...ids, ...ids).all();

    const next = new Set();
    for (const edge of result.results ?? []) {
      const key = `${edge.source_chat_id}:${edge.destination_chat_id}`;
      if (!selected.has(key)) selected.set(key, { ...edge, depth: level + 1 });

      if (!visited.has(edge.source_chat_id)) {
        visited.add(edge.source_chat_id);
        next.add(edge.source_chat_id);
      }
      if (!visited.has(edge.destination_chat_id)) {
        visited.add(edge.destination_chat_id);
        next.add(edge.destination_chat_id);
      }
    }
    frontier = next;
  }

  const nodes = new Map();
  for (const edge of selected.values()) {
    nodes.set(edge.source_chat_id, {
      id: edge.source_chat_id,
      username: edge.source_username,
      title: edge.source_title,
    });
    nodes.set(edge.destination_chat_id, {
      id: edge.destination_chat_id,
      username: edge.destination_username,
      title: edge.destination_title,
    });
  }

  if (!nodes.has(root)) nodes.set(root, { id: root, username: null, title: null });

  return {
    root,
    depth,
    nodes: [...nodes.values()],
    edges: [...selected.values()],
    coverage_note:
      "Only channel-origin forwards observed by this bot in connected channels are represented. Missing edges do not imply no relationship.",
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, X-Telegram-Bot-Api-Secret-Token",
        },
      });
    }

    if ((url.pathname === "/" || url.pathname === "/dashboard") && request.method === "GET") {
      return new Response(dashboard, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "strict-origin-when-cross-origin",
        },
      });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return json({
        ok: true,
        service: "north-channel-growth",
        database: Boolean(env.DB),
        webhookSecretConfigured: Boolean(env.TELEGRAM_WEBHOOK_SECRET),
      });
    }

    if (url.pathname === "/telegram/webhook" && request.method === "POST") {
      if (!env.TELEGRAM_WEBHOOK_SECRET) {
        return json({ ok: false, error: "webhook secret not configured" }, 503);
      }

      const providedSecret = request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
      if (!(await verifyToken(providedSecret, env.TELEGRAM_WEBHOOK_SECRET))) {
        return new Response("Unauthorized", { status: 401 });
      }

      let update;
      try {
        update = await request.json();
      } catch {
        return json({ ok: false, error: "invalid JSON" }, 400);
      }

      try {
        if (update.channel_post?.chat?.id != null) {
          await storeChannelPost(update, env);
        }

        await env.DB.prepare(
          `INSERT OR IGNORE INTO webhook_events (update_id, event_type)
           VALUES (?, ?)`
        ).bind(
          update.update_id ?? null,
          update.channel_post ? "channel_post" : "other"
        ).run();

        return json({ ok: true });
      } catch (error) {
        console.error("Webhook processing failed", error);
        return json({ ok: false, error: "webhook processing failed" }, 500);
      }
    }

    if (url.pathname === "/api/overview" && request.method === "GET") {
      const [channelCounts, edgeCounts, forwardCounts] = await Promise.all([
        env.DB.prepare(
          `SELECT
             COUNT(*) AS total,
             SUM(CASE WHEN connected_at IS NOT NULL THEN 1 ELSE 0 END) AS connected,
             SUM(CASE WHEN connected_at IS NULL THEN 1 ELSE 0 END) AS discovered
           FROM channels`
        ).first(),
        env.DB.prepare("SELECT COUNT(*) AS total FROM channel_edges").first(),
        env.DB.prepare("SELECT COUNT(*) AS total FROM forward_events").first(),
      ]);
      return json({
        ok: true,
        total_channels: channelCounts?.total ?? 0,
        connected_channels: channelCounts?.connected ?? 0,
        discovered_channels: channelCounts?.discovered ?? 0,
        network_connections: edgeCounts?.total ?? 0,
        observed_forwards: forwardCounts?.total ?? 0,
      });
    }

    if (url.pathname === "/api/channels" && request.method === "GET") {
      const result = await env.DB.prepare(
        `SELECT telegram_chat_id, username, title, connected_at,
                CASE WHEN connected_at IS NOT NULL THEN 1 ELSE 0 END AS connected
           FROM channels
          ORDER BY connected DESC, COALESCE(title, username, telegram_chat_id) COLLATE NOCASE
          LIMIT 250`
      ).all();
      return json({ ok: true, channels: result.results ?? [] });
    }

    if (url.pathname === "/api/discovery" && request.method === "GET") {
      const root = url.searchParams.get("root");
      const requestedLimit = Number(url.searchParams.get("limit") || 50);
      const limit = Number.isFinite(requestedLimit)
        ? Math.min(200, Math.max(1, Math.trunc(requestedLimit)))
        : 50;
      if (root && !/^-?\d+$/.test(root)) {
        return json({ ok: false, error: "root must be a Telegram chat ID" }, 400);
      }

      const params = [];
      const rootFilter = root
        ? `AND EXISTS (
             SELECT 1 FROM channel_edges e
              WHERE (e.source_chat_id = c.telegram_chat_id AND e.destination_chat_id = ?)
                 OR (e.destination_chat_id = c.telegram_chat_id AND e.source_chat_id = ?)
           )`
        : "";
      if (root) params.push(root, root);

      const result = await env.DB.prepare(
        `SELECT c.telegram_chat_id, c.username, c.title, c.connected_at,
                COALESCE(o.outbound_forwards, 0) AS outbound_forwards,
                COALESCE(i.inbound_forwards, 0) AS inbound_forwards,
                COALESCE(o.outbound_connections, 0) AS outbound_connections,
                COALESCE(i.inbound_connections, 0) AS inbound_connections,
                COALESCE(o.outbound_forwards, 0) + COALESCE(i.inbound_forwards, 0) AS observed_forwards,
                COALESCE(o.outbound_connections, 0) + COALESCE(i.inbound_connections, 0) AS network_connections,
                CASE
                  WHEN o.first_seen_at IS NULL THEN i.first_seen_at
                  WHEN i.first_seen_at IS NULL THEN o.first_seen_at
                  WHEN o.first_seen_at < i.first_seen_at THEN o.first_seen_at
                  ELSE i.first_seen_at
                END AS first_seen_at,
                CASE
                  WHEN o.last_seen_at IS NULL THEN i.last_seen_at
                  WHEN i.last_seen_at IS NULL THEN o.last_seen_at
                  WHEN o.last_seen_at > i.last_seen_at THEN o.last_seen_at
                  ELSE i.last_seen_at
                END AS last_seen_at
           FROM channels c
           LEFT JOIN (
             SELECT source_chat_id AS chat_id, SUM(forward_count) AS outbound_forwards,
                    COUNT(*) AS outbound_connections, MIN(first_seen_at) AS first_seen_at,
                    MAX(last_seen_at) AS last_seen_at
               FROM channel_edges GROUP BY source_chat_id
           ) o ON o.chat_id = c.telegram_chat_id
           LEFT JOIN (
             SELECT destination_chat_id AS chat_id, SUM(forward_count) AS inbound_forwards,
                    COUNT(*) AS inbound_connections, MIN(first_seen_at) AS first_seen_at,
                    MAX(last_seen_at) AS last_seen_at
               FROM channel_edges GROUP BY destination_chat_id
           ) i ON i.chat_id = c.telegram_chat_id
          WHERE c.connected_at IS NULL ${rootFilter}
          ORDER BY observed_forwards DESC, last_seen_at DESC
          LIMIT ?`
      ).bind(...params, limit).all();

      return json({
        ok: true,
        root: root ?? null,
        candidates: result.results ?? [],
        note: "Discovered channels are candidates only. Add the bot with administrator permission to observe their channel posts; discovery does not grant access."
      });
    }

    if (url.pathname === "/api/activity" && request.method === "GET") {
      const channel = url.searchParams.get("channel");
      const requestedDays = Number(url.searchParams.get("days") || 30);
      const days = Number.isFinite(requestedDays)
        ? Math.min(180, Math.max(7, Math.trunc(requestedDays)))
        : 30;
      if (channel && !/^-?\d+$/.test(channel)) {
        return json({ ok: false, error: "channel must be a Telegram chat ID" }, 400);
      }
      const channelFilter = channel ? "AND (source_chat_id = ? OR destination_chat_id = ?)" : "";
      const params = channel ? [`-${days} days`, channel, channel] : [`-${days} days`];
      const result = await env.DB.prepare(
        `SELECT date(observed_at) AS day,
                COUNT(*) AS forward_count,
                COUNT(DISTINCT source_chat_id || ':' || source_message_id) AS distinct_posts,
                COUNT(DISTINCT destination_chat_id) AS destination_channels
           FROM forward_events
          WHERE observed_at >= datetime('now', ?)
            ${channelFilter}
          GROUP BY date(observed_at)
          ORDER BY day ASC`
      ).bind(...params).all();
      return json({ ok: true, channel: channel ?? null, days, timezone: "UTC", daily: result.results ?? [] });
    }

    if (url.pathname === "/api/channel" && request.method === "GET") {
      const chatId = url.searchParams.get("chat_id");
      if (!chatId || !/^-?\d+$/.test(chatId)) {
        return json({ ok: false, error: "chat_id must be a Telegram chat ID" }, 400);
      }
      const [channel, outbound, inbound, topDestinations, topSources, recent, propagated] = await Promise.all([
        env.DB.prepare(`SELECT telegram_chat_id, username, title, connected_at FROM channels WHERE telegram_chat_id = ?`).bind(chatId).first(),
        env.DB.prepare(`SELECT COUNT(*) AS connection_count, COALESCE(SUM(forward_count), 0) AS forward_count, MIN(first_seen_at) AS first_seen_at, MAX(last_seen_at) AS last_seen_at FROM channel_edges WHERE source_chat_id = ?`).bind(chatId).first(),
        env.DB.prepare(`SELECT COUNT(*) AS connection_count, COALESCE(SUM(forward_count), 0) AS forward_count, MIN(first_seen_at) AS first_seen_at, MAX(last_seen_at) AS last_seen_at FROM channel_edges WHERE destination_chat_id = ?`).bind(chatId).first(),
        env.DB.prepare(`SELECT destination_chat_id AS chat_id, destination_username AS username, destination_title AS title, forward_count, first_seen_at, last_seen_at FROM channel_edges WHERE source_chat_id = ? ORDER BY forward_count DESC LIMIT 10`).bind(chatId).all(),
        env.DB.prepare(`SELECT source_chat_id AS chat_id, source_username AS username, source_title AS title, forward_count, first_seen_at, last_seen_at FROM channel_edges WHERE destination_chat_id = ? ORDER BY forward_count DESC LIMIT 10`).bind(chatId).all(),
        env.DB.prepare(`SELECT source_chat_id, source_username, source_title, source_message_id, destination_chat_id, destination_username, destination_title, destination_message_id, forwarded_at, observed_at FROM forward_events WHERE source_chat_id = ? OR destination_chat_id = ? ORDER BY observed_at DESC LIMIT 20`).bind(chatId, chatId).all(),
        env.DB.prepare(`SELECT source_message_id, COUNT(DISTINCT destination_chat_id) AS destination_count, COUNT(*) AS forward_count, MIN(observed_at) AS first_observed_at, MAX(observed_at) AS last_observed_at FROM forward_events WHERE source_chat_id = ? GROUP BY source_message_id ORDER BY destination_count DESC, forward_count DESC LIMIT 10`).bind(chatId).all()
      ]);
      return json({
        ok: true,
        channel: channel ?? { telegram_chat_id: chatId, username: null, title: null, connected_at: null },
        metrics: {
          outbound_connections: outbound?.connection_count ?? 0,
          outbound_forwards: outbound?.forward_count ?? 0,
          inbound_connections: inbound?.connection_count ?? 0,
          inbound_forwards: inbound?.forward_count ?? 0,
          first_observed_at: [outbound?.first_seen_at, inbound?.first_seen_at].filter(Boolean).sort()[0] ?? null,
          last_observed_at: [outbound?.last_seen_at, inbound?.last_seen_at].filter(Boolean).sort().slice(-1)[0] ?? null
        },
        top_destinations: topDestinations.results ?? [],
        top_sources: topSources.results ?? [],
        recent_forwards: recent.results ?? [],
        propagated_posts: propagated.results ?? []
      });
    }

    if (url.pathname === "/api/network" && request.method === "GET") {
      const root = url.searchParams.get("root");
      const requestedDepth = Number(url.searchParams.get("depth") || 2);
      const depth = Number.isFinite(requestedDepth)
        ? Math.min(3, Math.max(1, Math.trunc(requestedDepth)))
        : 2;
      if (!root || !/^-?\d+$/.test(root)) {
        return json({ ok: false, error: "root must be a Telegram chat ID" }, 400);
      }
      const network = await getNetwork(env.DB, root, depth);
      return json({ ok: true, ...network });
    }

    if (url.pathname === "/api/spread" && request.method === "GET") {
      const channel = url.searchParams.get("channel");
      const requestedLimit = Number(url.searchParams.get("limit") || 20);
      const limit = Number.isFinite(requestedLimit)
        ? Math.min(100, Math.max(1, Math.trunc(requestedLimit)))
        : 20;

      const params = [];
      let where = "";
      if (channel) {
        if (!/^-?\d+$/.test(channel)) {
          return json({ ok: false, error: "channel must be a Telegram chat ID" }, 400);
        }
        where = "WHERE source_chat_id = ?";
        params.push(channel);
      }

      const result = await env.DB.prepare(
        `SELECT source_chat_id, source_username, source_title, source_message_id,
                COUNT(DISTINCT destination_chat_id) AS destination_count,
                COUNT(*) AS forward_count,
                MIN(observed_at) AS first_observed_at,
                MAX(observed_at) AS last_observed_at
           FROM forward_events
           ${where}
          GROUP BY source_chat_id, source_message_id
          ORDER BY destination_count DESC, forward_count DESC, last_observed_at DESC
          LIMIT ?`
      ).bind(...params, limit).all();

      return json({ ok: true, channel: channel ?? null, posts: result.results ?? [] });
    }

    if (url.pathname === "/api/propagation" && request.method === "GET") {
      const channel = url.searchParams.get("channel");
      const requestedDays = Number(url.searchParams.get("days") || 30);
      const days = Number.isFinite(requestedDays)
        ? Math.min(180, Math.max(7, Math.trunc(requestedDays)))
        : 30;
      const requestedLimit = Number(url.searchParams.get("limit") || 20);
      const limit = Number.isFinite(requestedLimit)
        ? Math.min(100, Math.max(1, Math.trunc(requestedLimit)))
        : 20;
      if (channel && !/^-?\d+$/.test(channel)) {
        return json({ ok: false, error: "channel must be a Telegram chat ID" }, 400);
      }
      const channelFilter = channel ? "AND source_chat_id = ?" : "";
      const params = channel ? [`-${days} days`, channel, limit] : [`-${days} days`, limit];
      const result = await env.DB.prepare(
        `SELECT source_chat_id, source_username, source_title, source_message_id,
                COUNT(DISTINCT destination_chat_id) AS destination_count,
                COUNT(*) AS forward_count,
                MIN(observed_at) AS first_observed_at,
                MAX(observed_at) AS last_observed_at,
                MAX(0, CAST((julianday(MAX(observed_at)) - julianday(MIN(observed_at))) * 86400 AS INTEGER)) AS spread_seconds,
                CASE
                  WHEN julianday(MAX(observed_at)) > julianday(MIN(observed_at))
                  THEN ROUND(
                    COUNT(DISTINCT destination_chat_id) /
                    ((julianday(MAX(observed_at)) - julianday(MIN(observed_at))) * 24.0),
                    2
                  )
                  ELSE NULL
                END AS destinations_per_hour
           FROM forward_events
          WHERE observed_at >= datetime('now', ?)
            ${channelFilter}
          GROUP BY source_chat_id, source_message_id
          ORDER BY destination_count DESC, destinations_per_hour DESC, forward_count DESC, last_observed_at DESC
          LIMIT ?`
      ).bind(...params).all();
      return json({
        ok: true,
        channel: channel ?? null,
        days,
        posts: result.results ?? [],
        metric_note: "Propagation speed uses the interval between first and last bot observation, not the original publication time or total Telegram reach."
      });
    }

    if (url.pathname === "/api/content-clusters" && request.method === "GET") {
      const requestedDays = Number(url.searchParams.get("days") || 30);
      const days = Number.isFinite(requestedDays)
        ? Math.min(180, Math.max(7, Math.trunc(requestedDays)))
        : 30;
      const requestedLimit = Number(url.searchParams.get("limit") || 25);
      const limit = Number.isFinite(requestedLimit)
        ? Math.min(100, Math.max(1, Math.trunc(requestedLimit)))
        : 25;
      const result = await env.DB.prepare(
        `SELECT f.fingerprint,
                COUNT(*) AS observed_forwards,
                COUNT(DISTINCT e.source_chat_id) AS source_channel_count,
                COUNT(DISTINCT e.destination_chat_id) AS destination_channel_count,
                MIN(e.observed_at) AS first_observed_at,
                MAX(e.observed_at) AS last_observed_at,
                GROUP_CONCAT(DISTINCT e.source_chat_id) AS source_chat_ids,
                GROUP_CONCAT(DISTINCT e.destination_chat_id) AS destination_chat_ids
           FROM forward_content_fingerprints f
           JOIN forward_events e ON e.id = f.forward_event_id
          WHERE e.observed_at >= datetime('now', ?)
          GROUP BY f.fingerprint
         HAVING COUNT(DISTINCT e.source_chat_id) >= 2
          ORDER BY source_channel_count DESC, destination_channel_count DESC,
                   observed_forwards DESC, last_observed_at DESC
          LIMIT ?`
      ).bind(`-${days} days`, limit).all();
      return json({
        ok: true,
        days,
        clusters: result.results ?? [],
        matching: "Exact normalized text fingerprint (NFKC, lowercase, whitespace-collapsed); short text under 40 characters is excluded.",
        note: "A match indicates identical normalized text observed with different Telegram source-channel provenance. It does not prove common authorship or a direct forwarding chain."
      });
    }

    if (url.pathname === "/api/content-cluster" && request.method === "GET") {
      const fingerprint = url.searchParams.get("fingerprint") || "";
      const requestedDays = Number(url.searchParams.get("days") || 30);
      const days = Number.isFinite(requestedDays)
        ? Math.min(180, Math.max(7, Math.trunc(requestedDays)))
        : 30;
      if (!/^[a-f0-9]{64}$/.test(fingerprint)) {
        return json({ ok: false, error: "fingerprint must be a SHA-256 hex digest" }, 400);
      }
      const result = await env.DB.prepare(
        `SELECT e.source_chat_id, e.source_username, e.source_title, e.source_message_id,
                e.destination_chat_id, e.destination_username, e.destination_title,
                e.destination_message_id, e.forwarded_at, e.observed_at
           FROM forward_content_fingerprints f
           JOIN forward_events e ON e.id = f.forward_event_id
          WHERE f.fingerprint = ?
            AND e.observed_at >= datetime('now', ?)
          ORDER BY e.observed_at ASC
          LIMIT 500`
      ).bind(fingerprint, `-${days} days`).all();
      return json({
        ok: true,
        fingerprint,
        days,
        observations: result.results ?? [],
        note: "Ordered bot-observation sequence. It is not a guaranteed causal chain; exact text can be independently reposted."
      });
    }

    if (url.pathname === "/api/compare" && request.method === "GET") {
      const rawChannels = (url.searchParams.get("channels") || "").split(",").map((id) => id.trim()).filter(Boolean);
      const ids = [...new Set(rawChannels)];
      if (!ids.length || ids.length > 10 || ids.some((id) => !/^-?\d+$/.test(id))) {
        return json({ ok: false, error: "channels must contain 1 to 10 comma-separated numeric Telegram chat IDs" }, 400);
      }
      const requestedDays = Number(url.searchParams.get("days") || 30);
      const days = Number.isFinite(requestedDays)
        ? Math.min(180, Math.max(7, Math.trunc(requestedDays)))
        : 30;
      const values = ids.map(() => "(?)").join(", ");
      const result = await env.DB.prepare(
        `WITH selected(chat_id) AS (VALUES ${values}),
         outbound AS (
           SELECT e.source_chat_id AS chat_id,
                  COUNT(*) AS forwards,
                  COUNT(DISTINCT e.destination_chat_id) AS partners,
                  COUNT(DISTINCT e.source_message_id) AS distinct_posts
             FROM forward_events e JOIN selected s ON s.chat_id = e.source_chat_id
            WHERE e.observed_at >= datetime('now', ?)
            GROUP BY e.source_chat_id
         ),
         inbound AS (
           SELECT e.destination_chat_id AS chat_id,
                  COUNT(*) AS forwards,
                  COUNT(DISTINCT e.source_chat_id) AS partners
             FROM forward_events e JOIN selected s ON s.chat_id = e.destination_chat_id
            WHERE e.observed_at >= datetime('now', ?)
            GROUP BY e.destination_chat_id
         )
         SELECT s.chat_id, c.username, c.title,
                COALESCE(o.forwards, 0) AS outbound_forwards,
                COALESCE(i.forwards, 0) AS inbound_forwards,
                COALESCE(o.partners, 0) AS outbound_partners,
                COALESCE(i.partners, 0) AS inbound_partners,
                COALESCE(o.distinct_posts, 0) AS distinct_source_posts,
                COALESCE(o.forwards, 0) + COALESCE(i.forwards, 0) AS total_observed_forwards
           FROM selected s
           LEFT JOIN channels c ON c.telegram_chat_id = s.chat_id
           LEFT JOIN outbound o ON o.chat_id = s.chat_id
           LEFT JOIN inbound i ON i.chat_id = s.chat_id
          ORDER BY total_observed_forwards DESC, s.chat_id`
      ).bind(...ids, `-${days} days`, `-${days} days`).all();
      return json({
        ok: true,
        days,
        channels: result.results ?? [],
        note: "Comparison is limited to forwards observed by this bot in the selected time window; it is not audience size, views, or total channel performance."
      });
    }

    if (url.pathname === "/api/forwards" && request.method === "GET") {
      const channel = url.searchParams.get("channel");
      const requestedLimit = Number(url.searchParams.get("limit") || 50);
      const limit = Number.isFinite(requestedLimit)
        ? Math.min(100, Math.max(1, Math.trunc(requestedLimit)))
        : 50;
      if (!channel || !/^-?\d+$/.test(channel)) {
        return json({ ok: false, error: "channel must be a Telegram chat ID" }, 400);
      }

      const result = await env.DB.prepare(
        `SELECT source_chat_id, source_username, source_title, source_message_id,
                destination_chat_id, destination_username, destination_title,
                destination_message_id, forwarded_at, observed_at
           FROM forward_events
          WHERE source_chat_id = ? OR destination_chat_id = ?
          ORDER BY observed_at DESC
          LIMIT ?`
      ).bind(channel, channel, limit).all();

      return json({
        ok: true,
        channel,
        forwards: result.results ?? [],
      });
    }

    return new Response("Not Found", { status: 404 });
  },
};
