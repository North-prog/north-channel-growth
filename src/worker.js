import { dashboard } from "./dashboard.js";
import { integrationStatus, testTelemetr, testTgstat, searchTelemetr, searchTgstat } from "./integrations.js";
import { landing } from "./landing.js";

const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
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

const SESSION_COOKIE = "north_session";
const SESSION_SECONDS = 7 * 24 * 60 * 60;

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomToken(bytes = 32) {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  return [...data].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function cookieValue(request, name) {
  const cookie = request.headers.get("Cookie") || "";
  const part = cookie.split(";").map((v) => v.trim()).find((v) => v.startsWith(name + "="));
  try { return part ? decodeURIComponent(part.slice(name.length + 1)) : null; } catch { return null; }
}

function sessionCookie(token, maxAge = SESSION_SECONDS) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Max-Age=${maxAge}; Path=/; HttpOnly; Secure; SameSite=Strict`;
}

async function getSession(request, db) {
  const token = cookieValue(request, SESSION_COOKIE);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const tokenHash = await sha256Hex(token);
  const row = await db.prepare(
    `SELECT s.email, s.workspace_id, u.email AS user_email, wm.role, w.name AS workspace_name
       FROM sessions s
       JOIN users u ON u.email = s.email
       JOIN workspace_members wm ON wm.email = s.email AND wm.workspace_id = s.workspace_id
       JOIN workspaces w ON w.id = s.workspace_id
      WHERE s.token_hash = ? AND s.revoked_at IS NULL
        AND s.expires_at > datetime('now')`
  ).bind(tokenHash).first();
  if (!row) return null;
  return { email: row.email, workspaceId: row.workspace_id, role: row.role, workspaceName: row.workspace_name, tokenHash };
}

function authRequired() {
  return json({ ok: false, error: "authentication_required" }, 401);
}

async function writeAudit(db, session, action, request, resourceType = "workspace", resourceId = null) {
  const ipHash = await sha256Hex(request.headers.get("CF-Connecting-IP") || "unknown");
  await db.prepare(
    `INSERT INTO audit_events (workspace_id, actor_email, action, resource_type, resource_id, ip_hash)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).bind(session.workspaceId, session.email, action, resourceType, resourceId, ipHash).run();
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

async function telegramApi(env, method, payload) {
  if (!env.BOT_TOKEN) throw new Error("telegram_bot_token_not_configured");
  const response = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000),
  });
  const data = await response.json();
  if (!response.ok || !data.ok) throw new Error(`telegram_${method}_failed`);
  return data.result;
}

function isValidForceJoinUrl(value) {
  return /^https:\/\/t\.me\/[A-Za-z0-9_+/-]+$/.test(String(value || "").trim());
}

async function checkForceJoinMembership(env, userId) {
  if (!env.FORCE_JOIN_CHANNEL_ID || !isValidForceJoinUrl(env.FORCE_JOIN_CHANNEL_URL)) {
    return { configured: false, member: false };
  }
  const member = await telegramApi(env, "getChatMember", {
    chat_id: String(env.FORCE_JOIN_CHANNEL_ID),
    user_id: Number(userId),
  });
  return {
    configured: true,
    member: ["creator", "administrator", "member"].includes(member.status) ||
      (member.status === "restricted" && member.is_member === true),
  };
}

async function sendForceJoinPrompt(env, chatId) {
  const joinUrl = String(env.FORCE_JOIN_CHANNEL_URL || "").trim();
  if (!env.FORCE_JOIN_CHANNEL_ID || !isValidForceJoinUrl(joinUrl)) {
    await telegramApi(env, "sendMessage", {
      chat_id: chatId,
      text: "قابلیت عضویت اجباری هنوز توسط مدیر ربات پیکربندی نشده است.",
    });
    return;
  }
  await telegramApi(env, "sendMessage", {
    chat_id: chatId,
    text: "برای استفاده از ربات، ابتدا عضو کانال شوید و سپس دکمهٔ بررسی عضویت را بزنید.",
    reply_markup: { inline_keyboard: [
      [{ text: "عضویت در کانال", url: joinUrl }],
      [{ text: "عضو شدم؛ بررسی کن", callback_data: "force_join:check" }],
    ] },
  });
}

async function handleTelegramUserUpdate(update, env) {
  const message = update.message;
  const callback = update.callback_query;
  const user = callback?.from || message?.from;
  const chat = callback?.message?.chat || message?.chat;
  const chatId = chat?.id;
  if (!user?.id || chatId == null || chat.type !== "private") return false;

  if (callback) {
    if (callback.data !== "force_join:check") return false;
    try {
      const membership = await checkForceJoinMembership(env, user.id);
      if (!membership.configured || !membership.member) {
        await telegramApi(env, "answerCallbackQuery", {
          callback_query_id: callback.id,
          text: !membership.configured ? "بررسی عضویت هنوز فعال نشده است." : "هنوز عضویت شما در کانال تأیید نشده است.",
          show_alert: true,
        });
        return true;
      }
      await telegramApi(env, "answerCallbackQuery", {
        callback_query_id: callback.id, text: "عضویت تأیید شد.",
      });
      await telegramApi(env, "sendMessage", {
        chat_id: chatId, text: "عضویت شما تأیید شد. دسترسی شما به ربات فعال است.",
      });
    } catch (error) {
      console.error("Force-join membership check failed", error);
      await telegramApi(env, "answerCallbackQuery", {
        callback_query_id: callback.id,
        text: "در حال حاضر امکان بررسی عضویت وجود ندارد؛ کمی بعد دوباره تلاش کنید.",
        show_alert: true,
      }).catch(() => {});
    }
    return true;
  }

  if (message) {
    try {
      const membership = await checkForceJoinMembership(env, user.id);
      if (membership.configured && membership.member) {
        await telegramApi(env, "sendMessage", {
          chat_id: chatId, text: "عضویت شما تأیید شده است. دسترسی شما به ربات فعال است.",
        });
      } else {
        await sendForceJoinPrompt(env, chatId);
      }
    } catch (error) {
      console.error("Force-join message gate failed", error);
      await telegramApi(env, "sendMessage", {
        chat_id: chatId, text: "بررسی عضویت موقتاً با خطا مواجه شد؛ لطفاً کمی بعد دوباره تلاش کنید.",
      }).catch(() => {});
    }
    return true;
  }
  return false;
}


async function storeChannelPost(update, env) {
  const post = update.channel_post;
  const destinationId = String(post.chat.id);
  const origin = channelOrigin(post);
  const fingerprint = origin && origin.chatId !== destinationId ? await contentFingerprint(post) : null;

  await registerChannel(env.DB, post.chat, true);

  const consent = await env.DB.prepare(
    "SELECT status FROM channel_access_consents WHERE telegram_chat_id = ?"
  ).bind(destinationId).first();
  if (consent?.status === "permission_revoked" || consent?.status === "permission_denied") return;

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

  await env.DB.prepare(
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

  // Both writes below are safe to repeat, so a Telegram retry repairs a partial failure.
  if (fingerprint) {
    const normalizedLength = String(post.text ?? post.caption ?? "")
      .normalize("NFKC").replace(/\s+/g, " ").trim().length;
    await env.DB.prepare(
      `INSERT OR IGNORE INTO forward_content_fingerprints (forward_event_id, fingerprint, normalized_length)
       SELECT id, ?, ? FROM forward_events WHERE destination_chat_id = ? AND destination_message_id = ?`
    ).bind(fingerprint, normalizedLength, destinationId, post.message_id).run();
  }

  await env.DB.prepare(
    `INSERT INTO channel_edges
      (source_chat_id, source_username, source_title, destination_chat_id, destination_username,
       destination_title, forward_count, first_seen_at, last_seen_at)
     SELECT ?, ?, ?, ?, ?, ?, COUNT(*), MIN(observed_at), MAX(observed_at)
       FROM forward_events WHERE source_chat_id = ? AND destination_chat_id = ?
     HAVING COUNT(*) > 0
     ON CONFLICT(source_chat_id, destination_chat_id) DO UPDATE SET
       source_username = COALESCE(excluded.source_username, channel_edges.source_username),
       source_title = COALESCE(excluded.source_title, channel_edges.source_title),
       destination_username = COALESCE(excluded.destination_username, channel_edges.destination_username),
       destination_title = COALESCE(excluded.destination_title, channel_edges.destination_title),
       forward_count = excluded.forward_count,
       last_seen_at = excluded.last_seen_at`
  ).bind(
    origin.chatId, origin.username, origin.title,
    destinationId, post.chat.username ?? null, post.chat.title ?? null,
    origin.chatId, destinationId
  ).run();
}

async function getNetwork(db, root, depth) {
  const visited = new Set([root]);
  let frontier = new Set([root]);
  const selected = new Map();

  for (let level = 0; level < depth && frontier.size; level += 1) {
    const ids = [...frontier];
    const result = await db.prepare(
      `SELECT source_chat_id, source_username, source_title,
              destination_chat_id, destination_username, destination_title,
              forward_count, first_seen_at, last_seen_at
         FROM channel_edges
        WHERE source_chat_id IN (SELECT value FROM json_each(?1))
           OR destination_chat_id IN (SELECT value FROM json_each(?1))
        ORDER BY forward_count DESC
        LIMIT 1000`
    ).bind(JSON.stringify(ids)).all();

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


// Broad public-directory discovery seeds. A rotating eight-query window keeps
// each Worker invocation bounded while covering more niches and languages over time.
const DISCOVERY_DEFAULT_QUERIES = [
  "کانال فارسی", "اخبار فارسی", "سرگرمی فارسی", "آموزش فارسی",
  "فناوری فارسی", "کسب و کار فارسی", "اقتصاد فارسی", "سرمایه گذاری فارسی",
  "سلامت فارسی", "ورزش فارسی", "فوتبال فارسی", "موسیقی فارسی",
  "فیلم فارسی", "کتاب فارسی", "آشپزی فارسی", "غذا فارسی",
  "زیبایی فارسی", "مد و لباس فارسی", "سبک زندگی فارسی", "سفر فارسی",
  "گردشگری ایران", "عکاسی فارسی", "هنر فارسی", "طراحی فارسی",
  "برنامه نویسی فارسی", "هوش مصنوعی فارسی", "دانشگاه فارسی", "دانشجو فارسی",
  "مهاجرت فارسی", "کسب درآمد فارسی", "بازاریابی فارسی", "تبلیغات فارسی",
  "طنز فارسی", "داستان فارسی", "شعر فارسی", "ادبیات فارسی",
  "روانشناسی فارسی", "خانواده فارسی", "مادر و کودک فارسی", "کانال ایرانی"
];

function inferDiscoveryLanguage(value, supplied) {
  const explicit = String(supplied || "").trim().toLowerCase();
  if (/^(fa|fas|per|persian|farsi)$/.test(explicit)) return "persian";
  if (explicit && explicit !== "unknown" && explicit !== "und") return null;
  // Conservative script-based detection: require Persian-specific letters to avoid
  // treating Arabic-language listings as Persian merely because they share a script.
  return /[پچژگکی]/u.test(String(value || "")) ? "persian" : null;
}

function discoveryScore(item, query) {
  const title = String(item.name || item.title || "").normalize("NFKC").toLowerCase();
  const description = String(item.short_description || item.description || "").normalize("NFKC").toLowerCase();
  const category = String(item.category || "").normalize("NFKC").toLowerCase();
  const username = String(item.username || "").toLowerCase();
  const corpus = [title, description, category, username].join(" ");
  const tokens = [...new Set(String(query || "").normalize("NFKC").toLowerCase().split(/\s+/).filter(token => token.length > 2))];
  const matched = tokens.filter(token => corpus.includes(token)).length;
  const relevance = tokens.length ? Math.round((matched / tokens.length) * 40) : 0;
  const completeness = (title ? 6 : 0) + (description.length >= 40 ? 8 : description.length ? 4 : 0) + (category ? 3 : 0) + (username ? 3 : 0);
  const rawMembers = Number(item.total_members ?? item.members_count ?? item.member_count ?? 0);
  const members = Number.isFinite(rawMembers) && rawMembers > 0 ? rawMembers : 0;
  const audience = members ? Math.min(20, Math.round(Math.log10(members + 1) * 5)) : 0;
  const language = inferDiscoveryLanguage([title, description].join(" "), item.language);
  const languageConfidence = language ? 10 : 0;
  const categoryRelevance = category && tokens.some(token => category.includes(token)) ? 10 : 0;
  // This is a directory metadata-fit score, not a measure of engagement or channel quality.
  return Math.min(95, relevance + completeness + audience + languageConfidence + categoryRelevance);
}

async function discoveryQueries(db, supplied) {
  if (Array.isArray(supplied) && supplied.length) {
    return [...new Set(supplied.map(value => String(value).normalize("NFKC").trim()).filter(value => value.length >= 2 && value.length <= 80))].slice(0, 8);
  }

  const seeds = [...DISCOVERY_DEFAULT_QUERIES];
  const unique = [...new Map(seeds.map(query => [query.toLocaleLowerCase(), query])).values()];
  // Rotate by UTC day so repeated daily runs explore different slices of the catalogue.
  const day = Math.floor(Date.now() / 86400000);
  const offset = (day * 8) % unique.length;
  return Array.from({ length: Math.min(8, unique.length) }, (_, index) => unique[(offset + index) % unique.length]);
}

async function discoverPublicChannels(env, suppliedQueries) {
  const queries = await discoveryQueries(env.DB, suppliedQueries);
  const startedAt = new Date().toISOString();
  let candidatesSeen = 0;
  let errorCount = 0;
  let rateLimited = false;
  const errors = [];
  for (const query of queries) {
    if (rateLimited) break;
    try {
      const endpoint = "https://telediscover.com/api/v1/search/" + encodeURIComponent(query) + "?per_page=30";
      const response = await fetch(endpoint, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12000) });
      if (response.status === 429 || response.status === 503) {
        rateLimited = true;
        errorCount += 1;
        errors.push({ query, status: response.status, retry_after: response.headers.get("Retry-After") });
        continue;
      }
      if (!response.ok) {
        if (response.status !== 404) {
          errorCount += 1;
          errors.push({ query, status: response.status });
        }
        continue;
      }
      const payload = await response.json();
      const rawItems = Array.isArray(payload) ? payload : (payload.items || payload.results || payload.channels || payload.data || []);
      const items = Array.isArray(rawItems) ? rawItems : (Array.isArray(rawItems.items) ? rawItems.items : []);
      for (const item of items) {
        const username = String(item.username || item.handle || "").replace(/^@/, "").trim();
        if (!/^[A-Za-z0-9_]{5,32}$/.test(username)) continue;
        const title = String(item.name || item.title || username).slice(0, 200);
        const type = item.type === "supergroup" || item.type === "group" ? "supergroup" : "channel";
        const category = item.category == null ? null : String(item.category).slice(0, 80);
        const language = inferDiscoveryLanguage([title, item.short_description || item.description || ""].join(" "), item.language);
        if (language !== "persian") continue;
        const rawMembers = Number(item.total_members ?? item.members_count ?? item.member_count);
        const members = Number.isFinite(rawMembers) && rawMembers >= 0 ? Math.trunc(rawMembers) : null;
        const description = String(item.short_description || item.description || "").slice(0, 1000);
        const sourceUrl = "https://telediscover.com/" + type + "/" + encodeURIComponent(username.toLowerCase());
        const score = discoveryScore(item, query);
        await env.DB.prepare(
          "INSERT INTO discovery_candidates (username,title,listing_type,category,language,member_count,description,source_url,source_provider,match_score,matched_queries,first_seen_at,last_seen_at,status) VALUES (?,?,?,?,?,?,?,?,'telediscover',?,?,datetime('now'),datetime('now'),'candidate') ON CONFLICT(username) DO UPDATE SET title=excluded.title,listing_type=excluded.listing_type,category=COALESCE(excluded.category,discovery_candidates.category),language=COALESCE(excluded.language,discovery_candidates.language),member_count=COALESCE(excluded.member_count,discovery_candidates.member_count),description=COALESCE(excluded.description,discovery_candidates.description),source_url=excluded.source_url,match_score=MAX(discovery_candidates.match_score,excluded.match_score),matched_queries=CASE WHEN instr(COALESCE(discovery_candidates.matched_queries,''),excluded.matched_queries)=0 THEN trim(COALESCE(discovery_candidates.matched_queries || ', ','') || excluded.matched_queries,', ') ELSE discovery_candidates.matched_queries END,last_seen_at=datetime('now'),status=CASE WHEN discovery_candidates.status='dismissed' THEN 'dismissed' ELSE 'candidate' END"
        ).bind(username, title, type, category, language, members, description, sourceUrl, score, query).run();
        candidatesSeen += 1;
      }
    } catch (error) {
      errorCount += 1;
      errors.push({ query, error: String(error?.message || error).slice(0, 180) });
    }
  }
  const status = rateLimited ? "rate_limited" : errorCount ? (candidatesSeen ? "partial" : "failed") : "completed";
  await env.DB.prepare(
    "INSERT INTO discovery_crawl_runs (source,started_at,completed_at,query_count,candidates_seen,error_count,status,queries_json,notes) VALUES ('telediscover_public_directory',?,datetime('now'),?,?,?,?,?,?)"
  ).bind(startedAt, queries.length, candidatesSeen, errorCount, status, JSON.stringify(queries), JSON.stringify(errors).slice(0, 2000)).run();
  return { ok: !errorCount, source: "telediscover_public_directory", status, queries, candidates_seen: candidatesSeen, error_count: errorCount, errors };
}

async function collectGrowthSnapshots(env) {
  if (!env.BOT_TOKEN) throw new Error("telegram_bot_token_not_configured");
  const eligible = await env.DB.prepare(
    `SELECT c.telegram_chat_id
       FROM channels c
       JOIN channel_access_consents a ON a.telegram_chat_id = c.telegram_chat_id
      WHERE c.connected_at IS NOT NULL AND a.status = 'permission_received'
      ORDER BY c.telegram_chat_id LIMIT 250`
  ).all();
  let collected = 0, failed = 0;
  for (const row of eligible.results ?? []) {
    try {
      const response = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/getChatMemberCount`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: row.telegram_chat_id })
      });
      const data = await response.json();
      if (!response.ok || !data.ok || !Number.isInteger(data.result) || data.result < 0) {
        failed += 1;
        continue;
      }
      await env.DB.prepare(
        `INSERT INTO channel_growth_snapshots (telegram_chat_id, sample_date, member_count, captured_at, source)
         VALUES (?, date('now'), ?, datetime('now'), 'telegram_getChatMemberCount')
         ON CONFLICT(telegram_chat_id, sample_date) DO UPDATE SET
           member_count = excluded.member_count, captured_at = excluded.captured_at,
           source = excluded.source`
      ).bind(row.telegram_chat_id, data.result).run();
      collected += 1;
    } catch (error) {
      failed += 1;
      console.error("Growth snapshot collection failed for one eligible channel", error);
    }
  }
  return { eligible: eligible.results?.length ?? 0, collected, failed };
}

const LOGIN_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>North Channel Growth · Sign in</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#100e19;color:#e8eef3;font:15px Inter,system-ui,sans-serif;display:grid;place-items:center;padding:24px}.card{width:min(420px,100%);background:#181623;border:1px solid #2a2a42;border-radius:0;padding:30px;box-shadow:0 24px 80px #0007}.mark{color:#fa1e4e;font-size:12px;letter-spacing:.18em;font-weight:800}h1{text-transform:uppercase;font-family:Oxanium,system-ui;font-size:34px;color:#fa1e4e;margin:12px 0 6px}p{color:#9eacb8;line-height:1.55}.field{width:100%;margin:8px 0 14px;padding:13px;border-radius:9px;border:1px solid #34344f;background:#0a0a12;color:#fff;font:inherit}label{font-size:12px;color:#c5d0d8}button{width:100%;padding:13px;border:0;border-radius:9px;background:#fa1e4e;color:#14060a;font-weight:800;cursor:pointer}button:disabled{opacity:.6}#error{color:#ff9d9d;min-height:22px;font-size:13px}.note{font-size:12px;margin-top:22px;color:#788995}</style></head><body><main class="card"><div class="mark">NORTH / INTELLIGENCE</div><h1>Sign in</h1><p>Private workspace access. Your session is encrypted and expires automatically.</p><form id="login"><label for="email">WORKSPACE EMAIL</label><input class="field" id="email" type="email" autocomplete="username" required><label for="password">PASSWORD</label><input class="field" id="password" type="password" autocomplete="current-password" required><button id="submit" type="submit">CONTINUE</button></form><div id="error" role="alert"></div><div class="note">Invite-only private beta · North Channel Growth</div></main><script>
document.querySelector('#login').addEventListener('submit',async e=>{e.preventDefault();const b=document.querySelector('#submit'),err=document.querySelector('#error');b.disabled=true;b.textContent='SIGNING IN';err.textContent='';try{const r=await fetch('/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({email:document.querySelector('#email').value,password:document.querySelector('#password').value})});const d=await r.json();if(!r.ok||!d.ok)throw new Error(d.error||'Sign-in failed');location.replace('/')}catch(x){err.textContent=x.message||'Unable to sign in'}finally{b.disabled=false;b.textContent='CONTINUE'}});
</script></body></html>`;

const app = {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(Promise.allSettled([
      collectGrowthSnapshots(env),
      discoverPublicChannels(env)
    ]).then(results => {
      for (const result of results) if (result.status === "rejected") console.error("Scheduled intelligence task failed", result.reason);
    }));
  },
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
        },
      });
    }

    if (url.pathname === "/auth/login" && request.method === "POST") {
      const origin = request.headers.get("Origin");
      if (origin && origin !== url.origin) return json({ ok: false, error: "invalid_origin" }, 403);
      if (!env.NORTH_ADMIN_EMAIL || !env.NORTH_ADMIN_PASSWORD) {
        return json({ ok: false, error: "owner_credentials_not_configured" }, 503);
      }
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, error: "invalid_json" }, 400); }
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const ipHash = await sha256Hex(request.headers.get("CF-Connecting-IP") || "unknown");
      const attempts = await env.DB.prepare(
        `SELECT COUNT(*) AS count FROM login_attempts
          WHERE ip_hash = ? AND attempted_at >= datetime('now', '-15 minutes') AND success = 0`
      ).bind(ipHash).first();
      if ((attempts?.count ?? 0) >= 5) return json({ ok: false, error: "too_many_attempts" }, 429);
      const emailOk = await verifyToken(email, String(env.NORTH_ADMIN_EMAIL).trim().toLowerCase());
      const passwordOk = await verifyToken(password, String(env.NORTH_ADMIN_PASSWORD));
      const valid = emailOk && passwordOk;
      await env.DB.prepare(
        `INSERT INTO login_attempts (email, ip_hash, success) VALUES (?, ?, ?)`
      ).bind(email.slice(0, 254), ipHash, valid ? 1 : 0).run();
      if (!valid) {
        await env.DB.prepare(`INSERT INTO audit_events (workspace_id, actor_email, action, resource_type, ip_hash) VALUES ('north-private', ?, 'login_failed', 'auth', ?)`)
          .bind(email.slice(0, 254) || "unknown", ipHash).run();
        return json({ ok: false, error: "invalid_credentials" }, 401);
      }
      await env.DB.prepare(`INSERT OR IGNORE INTO users (email) VALUES (?)`).bind(email).run();
      await env.DB.prepare(`INSERT OR IGNORE INTO workspaces (id, name) VALUES ('north-private', 'North Private Workspace')`).run();
      await env.DB.prepare(`INSERT OR IGNORE INTO workspace_members (workspace_id, email, role) VALUES ('north-private', ?, 'owner')`).bind(email).run();
      const token = randomToken();
      const tokenHash = await sha256Hex(token);
      await env.DB.prepare(
        `INSERT INTO sessions (token_hash, email, workspace_id, expires_at)
         VALUES (?, ?, 'north-private', datetime('now', '+7 days'))`
      ).bind(tokenHash, email).run();
      const session = { email, workspaceId: "north-private" };
      await writeAudit(env.DB, session, "login_success", request, "auth", email);
      await env.DB.prepare(`DELETE FROM login_attempts WHERE attempted_at < datetime('now', '-1 day')`).run();
      return new Response(JSON.stringify({ ok: true, email, workspace: "North Private Workspace" }), {
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Set-Cookie": sessionCookie(token) }
      });
    }

    if (url.pathname === "/auth/logout" && request.method === "POST") {
      const origin = request.headers.get("Origin");
      if (origin && origin !== url.origin) return json({ ok: false, error: "invalid_origin" }, 403);
      const session = await getSession(request, env.DB);
      if (session) {
        await env.DB.prepare(`UPDATE sessions SET revoked_at = datetime('now') WHERE token_hash = ?`).bind(session.tokenHash).run();
        await writeAudit(env.DB, session, "logout", request, "auth", session.email);
      }
      return new Response(JSON.stringify({ ok: true }), {
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Set-Cookie": sessionCookie("", 0) }
      });
    }

    if (url.pathname === "/auth/me" && request.method === "GET") {
      const session = await getSession(request, env.DB);
      if (!session) return authRequired();
      return json({ ok: true, email: session.email, role: session.role, workspace: session.workspaceName });
    }

    const isDashboard = (url.pathname === "/" || url.pathname === "/dashboard" || url.pathname === "/login") && request.method === "GET";
    const isApi = url.pathname.startsWith("/api/");
    const session = (isDashboard || isApi) ? await getSession(request, env.DB) : null;
    if (isDashboard && !session) {
      return new Response(url.pathname === "/" ? landing : LOGIN_HTML, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Content-Security-Policy": "frame-ancestors 'none'", "Referrer-Policy": "strict-origin-when-cross-origin" }
      });
    }
    if (isApi && !session) return authRequired();
    if (session && isApi) {
      await env.DB.prepare(`UPDATE sessions SET last_seen_at = datetime('now') WHERE token_hash = ?`).bind(session.tokenHash).run();
    }
    if (isDashboard && session) {
      return new Response(dashboard, {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Content-Security-Policy": "frame-ancestors 'none'", "Referrer-Policy": "strict-origin-when-cross-origin" }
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
        if (update.message || update.callback_query) {
          await handleTelegramUserUpdate(update, env);
        }

        const member = update.my_chat_member;
        if (member?.chat?.type === "channel" && member.new_chat_member?.status === "administrator") {
          await registerChannel(env.DB, member.chat, true);
        }

        await env.DB.prepare(
          `INSERT OR IGNORE INTO webhook_events (update_id, event_type)
           VALUES (?, ?)`
        ).bind(
          update.update_id ?? null,
          update.channel_post ? "channel_post" : member ? "my_chat_member" : update.callback_query ? "callback_query" : update.message ? "message" : "other"
        ).run();

        return json({ ok: true });
      } catch (error) {
        console.error("Webhook processing failed", error);
        return json({ ok: false, error: "webhook processing failed" }, 500);
      }
    }

    if (url.pathname === "/api/integrations/status" && request.method === "GET") {
      return json({ ok: true, ...integrationStatus(env) });
    }

    if (url.pathname === "/api/integrations/test" && request.method === "POST") {
      if (!["owner", "admin"].includes(session.role)) return json({ ok: false, error: "forbidden" }, 403);
      const results = {};
      for (const [id, check] of [["telemetr", testTelemetr], ["tgstat", testTgstat]]) {
        try { results[id] = await check(env); }
        catch (error) { results[id] = { ok: false, status: "error", error: String(error?.message || error).slice(0, 120) }; }
      }
      await writeAudit(env.DB, session, "integration_connection_test", request, "integrations", null);
      return json({ ok: true, results });
    }

    if (url.pathname === "/api/integrations/search" && request.method === "POST") {
      if (!["owner", "admin"].includes(session.role)) return json({ ok: false, error: "forbidden" }, 403);
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, error: "invalid_json" }, 400); }
      const term = String(body.query || "").normalize("NFKC").trim();
      const provider = String(body.provider || "").toLowerCase();
      if (term.length < 2 || term.length > 80 || !/[پچژگکی]/u.test(term)) return json({ ok: false, error: "query_must_be_persian" }, 400);
      if (!["telemetr", "tgstat"].includes(provider)) return json({ ok: false, error: "unsupported_provider" }, 400);
      try {
        const candidates = provider === "telemetr"
          ? await searchTelemetr(env, term, 30)
          : await searchTgstat(env, term, 30);
        await writeAudit(env.DB, session, "integration_discovery_preview", request, "provider", provider);
        return json({ ok: true, provider, query: term, candidates, persisted: false,
          note: "Preview only. Candidates are not saved until provider schema and Persian-language classification are verified." });
      } catch (error) {
        return json({ ok: false, provider, error: String(error?.message || error).slice(0, 160) }, 502);
      }
    }

    if (url.pathname === "/api/workspace" && request.method === "GET") {
      const [workspace, members] = await Promise.all([
        env.DB.prepare(`SELECT id, name, created_at FROM workspaces WHERE id = ?`).bind(session.workspaceId).first(),
        env.DB.prepare(`SELECT email, role, created_at FROM workspace_members WHERE workspace_id = ? ORDER BY created_at ASC`).bind(session.workspaceId).all()
      ]);
      return json({ ok: true, workspace, members: members.results ?? [], access_mode: "single-owner-private-beta" });
    }

    if (url.pathname === "/api/audit" && request.method === "GET") {
      if (!["owner", "admin"].includes(session.role)) return json({ ok: false, error: "forbidden" }, 403);
      const requestedLimit = Number(url.searchParams.get("limit") || 50);
      const limit = Number.isFinite(requestedLimit) ? Math.min(200, Math.max(1, Math.trunc(requestedLimit))) : 50;
      const result = await env.DB.prepare(
        `SELECT actor_email, action, resource_type, resource_id, created_at
           FROM audit_events WHERE workspace_id = ?
          ORDER BY created_at DESC LIMIT ?`
      ).bind(session.workspaceId, limit).all();
      return json({ ok: true, events: result.results ?? [] });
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
        `SELECT c.telegram_chat_id, c.username, c.title, c.connected_at,
                CASE WHEN c.connected_at IS NOT NULL THEN 1 ELSE 0 END AS connected,
                cc.category AS category, cc.notes AS classification_notes,
                ca.status AS access_status
           FROM channels c
           LEFT JOIN channel_classifications cc ON cc.telegram_chat_id = c.telegram_chat_id
           LEFT JOIN channel_access_consents ca ON ca.telegram_chat_id = c.telegram_chat_id
          ORDER BY connected DESC, COALESCE(c.title, c.username, c.telegram_chat_id) COLLATE NOCASE
          LIMIT 250`
      ).all();
      return json({ ok: true, channels: result.results ?? [] });
    }


    if (url.pathname === "/api/channel-access" && request.method === "POST") {
      if (!["owner", "admin"].includes(session.role)) return json({ ok: false, error: "forbidden" }, 403);
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, error: "invalid_json" }, 400); }
      const chatId = String(body.chat_id || "").trim();
      const status = String(body.status || "").trim();
      const allowedStatuses = ["permission_received", "permission_revoked", "permission_denied", "pending"];
      if (!/^-?\d+$/.test(chatId)) return json({ ok: false, error: "invalid_chat_id" }, 400);
      if (!allowedStatuses.includes(status)) return json({ ok: false, error: "invalid_status" }, 400);
      const exists = await env.DB.prepare("SELECT telegram_chat_id FROM channels WHERE telegram_chat_id = ?").bind(chatId).first();
      if (!exists) return json({ ok: false, error: "channel_not_found" }, 404);
      const notes = String(body.notes || "").trim().slice(0, 500);
      await env.DB.prepare(
        `INSERT INTO channel_access_consents (telegram_chat_id, status, notes, recorded_by, updated_at)
         VALUES (?, ?, ?, ?, datetime('now'))
         ON CONFLICT(telegram_chat_id) DO UPDATE SET
           status = excluded.status, notes = excluded.notes,
           recorded_by = excluded.recorded_by, updated_at = datetime('now')`
      ).bind(chatId, status, notes || null, session.email).run();
      await writeAudit(env.DB, session, "channel_access_" + status, request, "channel", chatId);
      return json({ ok: true, chat_id: chatId, status, note: "This records an administrator's confirmation; it does not add the bot to Telegram or grant access." });
    }

    if (url.pathname === "/api/channel-classifications" && request.method === "POST") {
      if (!["owner", "admin"].includes(session.role)) return json({ ok: false, error: "forbidden" }, 403);
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, error: "invalid_json" }, 400); }
      const chatId = String(body.chat_id || "").trim();
      const category = String(body.category || "").trim();
      const allowed = ["lifestyle", "personal-daily", "fashion-beauty", "music-entertainment", "local-community", "other", "unclassified"];
      if (!/^-?\d+$/.test(chatId)) return json({ ok: false, error: "invalid_chat_id" }, 400);
      if (!allowed.includes(category)) return json({ ok: false, error: "invalid_category" }, 400);
      const exists = await env.DB.prepare("SELECT telegram_chat_id FROM channels WHERE telegram_chat_id = ?").bind(chatId).first();
      if (!exists) return json({ ok: false, error: "channel_not_found" }, 404);
      if (category === "unclassified") {
        await env.DB.prepare("DELETE FROM channel_classifications WHERE telegram_chat_id = ?").bind(chatId).run();
      } else {
        const notes = String(body.notes || "").trim().slice(0, 280);
        await env.DB.prepare("INSERT INTO channel_classifications (telegram_chat_id, category, notes, reviewed_by, updated_at) VALUES (?, ?, ?, ?, datetime('now')) ON CONFLICT(telegram_chat_id) DO UPDATE SET category = excluded.category, notes = excluded.notes, reviewed_by = excluded.reviewed_by, updated_at = datetime('now')").bind(chatId, category, notes || null, session.email).run();
      }
      await writeAudit(env.DB, session, "channel_classified", request, "channel", chatId);
      return json({ ok: true, chat_id: chatId, category });
    }
    if (url.pathname === "/api/discovery/lookup" && request.method === "POST") {
      if (!["owner", "admin"].includes(session.role)) return json({ ok: false, error: "forbidden" }, 403);
      if (!env.BOT_TOKEN) return json({ ok: false, error: "telegram_bot_token_not_configured" }, 503);
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, error: "invalid_json" }, 400); }
      let username = String(body.username || "").trim();
      username = username.replace(/^https?:\/\/(www\.)?t\.me\//i, "").replace(/^@/, "").replace(/\/$/, "");
      if (!/^[A-Za-z0-9_]{5,32}$/.test(username)) {
        return json({ ok: false, error: "enter_a_public_telegram_channel_username" }, 400);
      }
      let telegramResponse;
      try {
        telegramResponse = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/getChat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: "@" + username })
        });
      } catch {
        return json({ ok: false, error: "telegram_lookup_unavailable" }, 502);
      }
      let telegramData;
      try { telegramData = await telegramResponse.json(); } catch { telegramData = null; }
      if (!telegramResponse.ok || !telegramData?.ok || !telegramData.result) {
        return json({ ok: false, error: "public_channel_not_found_or_not_accessible" }, 404);
      }
      const chat = telegramData.result;
      if (chat.type !== "channel" || !chat.username) {
        return json({ ok: false, error: "username_does_not_resolve_to_a_public_channel" }, 422);
      }
      await registerChannel(env.DB, chat, false);
      await writeAudit(env.DB, session, "discovery_public_lookup", request, "channel", String(chat.id));
      return json({
        ok: true,
        candidate: {
          telegram_chat_id: String(chat.id),
          username: chat.username,
          title: chat.title ?? null,
          connected: false,
          discovery_source: "public_username_lookup",
          note: "Public metadata lookup only. The bot is not added to this channel and no posts are monitored."
        }
      });
    }

    if (url.pathname === "/api/discovery/crawl" && request.method === "POST") {
      if (!["owner", "admin"].includes(session.role)) return json({ ok: false, error: "forbidden" }, 403);
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, error: "invalid_json" }, 400); }
      const supplied = Array.isArray(body.queries) ? body.queries : null;
      if (supplied && (supplied.length > 8 || supplied.some(value => typeof value !== "string" || value.trim().length < 2 || value.trim().length > 80))) {
        return json({ ok: false, error: "queries_must_contain_up_to_8_terms_of_2_to_80_characters" }, 400);
      }
      const result = await discoverPublicChannels(env, supplied);
      await writeAudit(env.DB, session, "discovery_crawl", request, "discovery", result.status);
      return json(result, result.status === "failed" ? 502 : 200);
    }

    if (url.pathname === "/api/discovery" && request.method === "GET") {
      const root = url.searchParams.get("root");
      const category = url.searchParams.get("category");
      const validCategories = ["lifestyle", "personal-daily", "fashion-beauty", "music-entertainment", "local-community", "other", "unclassified", "lifestyle_scope"];
      if (category && !validCategories.includes(category)) return json({ ok: false, error: "invalid_category_filter" }, 400);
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
      const categoryFilter = category === "unclassified"
        ? "AND cc.category IS NULL"
        : category === "lifestyle_scope"
          ? "AND cc.category IN ('lifestyle','personal-daily','fashion-beauty','music-entertainment','local-community')"
          : category ? "AND cc.category = ?" : "";
      if (category && category !== "unclassified" && category !== "lifestyle_scope") params.push(category);

      const result = await env.DB.prepare(
        `SELECT c.telegram_chat_id, c.username, c.title, c.connected_at,
                cc.category AS category, cc.notes AS classification_notes,
                ca.status AS access_status, ca.notes AS access_notes, ca.updated_at AS access_updated_at,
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
           LEFT JOIN channel_classifications cc ON cc.telegram_chat_id = c.telegram_chat_id
           LEFT JOIN channel_access_consents ca ON ca.telegram_chat_id = c.telegram_chat_id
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
          WHERE c.connected_at IS NULL ${rootFilter} ${categoryFilter}
          ORDER BY observed_forwards DESC, last_seen_at DESC
          LIMIT ?`
      ).bind(...params, limit).all();

      const publicCategoryFilter = category === "unclassified"
        ? "AND category IS NULL"
        : category === "fashion-beauty"
          ? "AND (lower(COALESCE(category,'')) LIKE '%fashion%' OR lower(COALESCE(category,'')) LIKE '%beauty%')"
          : category === "music-entertainment"
            ? "AND (lower(COALESCE(category,'')) LIKE '%music%' OR lower(COALESCE(category,'')) LIKE '%entertainment%' OR lower(COALESCE(category,'')) LIKE '%dance%')"
            : category === "personal-daily"
              ? "AND (lower(COALESCE(category,'')) LIKE '%personal%' OR lower(COALESCE(category,'')) LIKE '%blog%')"
              : category === "lifestyle_scope"
                ? "AND (lower(COALESCE(category,'')) LIKE '%lifestyle%' OR lower(COALESCE(category,'')) LIKE '%fashion%' OR lower(COALESCE(category,'')) LIKE '%beauty%' OR lower(COALESCE(category,'')) LIKE '%music%' OR lower(COALESCE(category,'')) LIKE '%dance%')"
                : category === "local-community"
                  ? "AND (lower(COALESCE(category,'')) LIKE '%local%' OR lower(COALESCE(category,'')) LIKE '%community%')"
                  : category ? "AND lower(COALESCE(category,'')) LIKE ?" : "";
      const publicParams = category && !["unclassified", "fashion-beauty", "music-entertainment", "personal-daily", "lifestyle_scope", "local-community"].includes(category)
        ? ["%" + category.toLowerCase() + "%", limit]
        : [limit];
      const publicResult = await env.DB.prepare(
        "SELECT username,title,listing_type,category,language,member_count,description,source_url,source_provider,match_score,matched_queries,first_seen_at,last_seen_at FROM discovery_candidates WHERE status='candidate' AND lower(COALESCE(language,'')) IN ('persian','farsi','fa','fas') " + publicCategoryFilter + " ORDER BY match_score DESC,member_count DESC,last_seen_at DESC LIMIT ?"
      ).bind(...publicParams).all();
      const lastCrawl = await env.DB.prepare(
        "SELECT source,started_at,completed_at,query_count,candidates_seen,error_count,status,queries_json FROM discovery_crawl_runs ORDER BY id DESC LIMIT 1"
      ).first();
      return json({
        ok: true,
        root: root ?? null,
        candidates: result.results ?? [],
        public_candidates: publicResult.results ?? [],
        last_crawl: lastCrawl ?? null,
        note: "Public directory results are third-party indexed candidates, not a complete Telegram census. The bot is not added to these channels and does not monitor their posts."
      });
    }


    if (url.pathname === "/api/network-insights" && request.method === "GET") {
      const requestedLimit = Number(url.searchParams.get("limit") || 12);
      const limit = Number.isFinite(requestedLimit) ? Math.min(50, Math.max(5, Math.trunc(requestedLimit))) : 12;
      const category = url.searchParams.get("category") || "lifestyle_scope";
      const allowed = ["lifestyle_scope", "all", "lifestyle", "personal-daily", "fashion-beauty", "music-entertainment", "local-community"];
      if (!allowed.includes(category)) return json({ ok: false, error: "invalid_category_filter" }, 400);
      const categorySql = category === "all" ? "" : category === "lifestyle_scope"
        ? "AND cc.category IN ('lifestyle','personal-daily','fashion-beauty','music-entertainment','local-community')"
        : "AND cc.category = ?";
      const params = category === "all" || category === "lifestyle_scope" ? [limit] : [category, limit];
      const result = await env.DB.prepare(
        `WITH inbound AS (
           SELECT destination_chat_id AS chat_id, COUNT(*) AS inbound_partners, SUM(forward_count) AS inbound_forwards
             FROM channel_edges GROUP BY destination_chat_id
         ), outbound AS (
           SELECT source_chat_id AS chat_id, COUNT(*) AS outbound_partners, SUM(forward_count) AS outbound_forwards
             FROM channel_edges GROUP BY source_chat_id
         )
         SELECT c.telegram_chat_id AS chat_id, c.username, c.title, cc.category,
                COALESCE(i.inbound_partners, 0) AS inbound_partners,
                COALESCE(o.outbound_partners, 0) AS outbound_partners,
                COALESCE(i.inbound_forwards, 0) AS inbound_forwards,
                COALESCE(o.outbound_forwards, 0) AS outbound_forwards,
                COALESCE(i.inbound_partners, 0) + COALESCE(o.outbound_partners, 0) AS total_partners
           FROM channels c
           LEFT JOIN channel_classifications cc ON cc.telegram_chat_id = c.telegram_chat_id
           LEFT JOIN inbound i ON i.chat_id = c.telegram_chat_id
           LEFT JOIN outbound o ON o.chat_id = c.telegram_chat_id
          WHERE (COALESCE(i.inbound_partners, 0) + COALESCE(o.outbound_partners, 0)) > 0
            ${categorySql}
          ORDER BY COALESCE(i.inbound_partners, 0) * COALESCE(o.outbound_partners, 0) DESC,
                   total_partners DESC,
                   (COALESCE(i.inbound_forwards, 0) + COALESCE(o.outbound_forwards, 0)) DESC
          LIMIT ?`
      ).bind(...params).all();
      const ranked = (result.results ?? []).map((row) => {
        const inbound = Number(row.inbound_partners || 0), outbound = Number(row.outbound_partners || 0);
        return { ...row, bridge_score: inbound * outbound,
          network_role: inbound > 0 && outbound > 0 ? "BRIDGE" : inbound > 0 ? "DISTRIBUTION HUB" : "SOURCE HUB" };
      }).sort((a, b) => b.bridge_score - a.bridge_score || b.total_partners - a.total_partners ||
        (Number(b.inbound_forwards) + Number(b.outbound_forwards)) - (Number(a.inbound_forwards) + Number(a.outbound_forwards))
      ).slice(0, limit);
      return json({ ok: true, category, rankings: ranked,
        score_note: "Bridge score is inbound partner count × outbound partner count. It is a structural two-sided-connectivity proxy, not formal betweenness centrality, audience reach, influence, or proof of causal forwarding." });
    }


    if (url.pathname === "/api/growth-measurements" && request.method === "GET") {
      const requestedDays = Number(url.searchParams.get("days") || 90);
      const days = Number.isFinite(requestedDays) ? Math.min(365, Math.max(7, Math.trunc(requestedDays))) : 90;
      const requestedWindow = Number(url.searchParams.get("window_days") || 7);
      const windowDays = [7, 14, 30].includes(requestedWindow) ? requestedWindow : 7;
      const [channels, snapshots, actions] = await Promise.all([
        env.DB.prepare(
          `SELECT c.telegram_chat_id, c.username, c.title, cc.category
             FROM channels c
             JOIN channel_access_consents a ON a.telegram_chat_id = c.telegram_chat_id
             LEFT JOIN channel_classifications cc ON cc.telegram_chat_id = c.telegram_chat_id
            WHERE c.connected_at IS NOT NULL AND a.status = 'permission_received'
            ORDER BY COALESCE(c.title, c.username, c.telegram_chat_id) COLLATE NOCASE`
        ).all(),
        env.DB.prepare(
          `SELECT telegram_chat_id, sample_date, member_count, captured_at
             FROM channel_growth_snapshots
            WHERE sample_date >= date('now', ?)
            ORDER BY telegram_chat_id, sample_date ASC`
        ).bind(`-${days} days`).all(),
        env.DB.prepare(
          `SELECT id, title, source_action_type, priority, status, channel_ids_json, created_at, completed_at,
                    hypothesis, success_metric, measurement_window_days, outcome_label
             FROM growth_campaign_actions WHERE workspace_id = ?
            ORDER BY created_at DESC LIMIT 100`
        ).bind(session.workspaceId).all()
      ]);
      const history = snapshots.results ?? [];
      const grouped = new Map();
      for (const row of history) {
        if (!grouped.has(row.telegram_chat_id)) grouped.set(row.telegram_chat_id, []);
        grouped.get(row.telegram_chat_id).push(row);
      }
      const channelMetrics = (channels.results ?? []).map(channel => {
        const points = grouped.get(channel.telegram_chat_id) ?? [];
        const first = points[0] ?? null, latest = points[points.length - 1] ?? null;
        const weekCutoff = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
        const weekBase = [...points].reverse().find(point => point.sample_date <= weekCutoff) ?? null;
        const expectedSamples = first && latest
          ? Math.max(1, Math.round((Date.parse(latest.sample_date + "T00:00:00Z") - Date.parse(first.sample_date + "T00:00:00Z")) / 86400000) + 1)
          : points.length;
        const gaps = points.slice(1).map((point, index) =>
          Math.max(0, Math.round((Date.parse(point.sample_date + "T00:00:00Z") - Date.parse(points[index].sample_date + "T00:00:00Z")) / 86400000) - 1)
        );
        const sampleCoveragePct = expectedSamples
          ? Number((points.length / expectedSamples * 100).toFixed(1))
          : null;
        return {
          ...channel, snapshots: points,
          sample_count: points.length,
          expected_daily_samples: expectedSamples,
          sample_coverage_pct: sampleCoveragePct,
          longest_sample_gap_days: gaps.length ? Math.max(...gaps) : 0,
          latest_count: latest?.member_count ?? null,
          latest_date: latest?.sample_date ?? null,
          total_change: points.length > 1 ? latest.member_count - first.member_count : null,
          total_change_pct: points.length > 1 && first.member_count > 0 && latest ? Number(((latest.member_count - first.member_count) / first.member_count * 100).toFixed(2)) : null,
          seven_day_change: weekBase && latest ? latest.member_count - weekBase.member_count : null,
          first_date: first?.sample_date ?? null
        };
      });
      const campaignActions = (actions.results ?? []).map(action => ({
        ...action,
        channel_ids: (() => { try { return JSON.parse(action.channel_ids_json || "[]").map(String); } catch { return []; } })()
      })).map(action => {
        const actionDate = action.created_at.slice(0, 10);
        const actionWindowDays = [7, 14, 30].includes(Number(action.measurement_window_days))
          ? Number(action.measurement_window_days) : windowDays;
        const followupTarget = new Date(Date.parse(actionDate + "T00:00:00Z") + actionWindowDays * 86400000).toISOString().slice(0, 10);
        const impacts = action.channel_ids.map(id => {
          const points = grouped.get(id) ?? [];
          const baseline = [...points].reverse().find(point => point.sample_date <= actionDate);
          const followup = points.find(point => point.sample_date >= followupTarget);
          if (!baseline) return { chat_id: id, member_change: null, measurement_status: "awaiting_baseline", followup_target_date: followupTarget };
          if (!followup) return { chat_id: id, member_change: null, baseline_date: baseline.sample_date, baseline_count: baseline.member_count, measurement_status: "awaiting_followup", followup_target_date: followupTarget };
          return {
            chat_id: id, baseline_date: baseline.sample_date, baseline_count: baseline.member_count,
            measured_date: followup.sample_date, measured_count: followup.member_count,
            member_change: followup.member_count - baseline.member_count,
            measurement_status: "measured", followup_target_date: followupTarget,
            actual_elapsed_days: Math.round((Date.parse(followup.sample_date + "T00:00:00Z") - Date.parse(actionDate + "T00:00:00Z")) / 86400000)
          };
        });
        return { ...action, measurement_window_days: actionWindowDays, measured_channels: impacts };
      });
      return json({
        ok: true, days, window_days: windowDays, channels: channelMetrics, campaign_actions: campaignActions,
        collection: { schedule: "Daily at 03:15 UTC", eligibility: "Only channels with connected bot observations and recorded permission_received consent are sampled.", latest_sample_date: history.length ? history[history.length - 1].sample_date : null },
        interpretation_note: "Member-count deltas are observed changes between Telegram Bot API snapshots. They are not unique audience, views, engagement, or proof that a campaign caused growth. Campaign comparisons are descriptive pre/post observations only."
      });
    }

    if (url.pathname === "/api/growth-measurements/collect" && request.method === "POST") {
      if (!["owner", "admin"].includes(session.role)) return json({ ok: false, error: "forbidden" }, 403);
      const result = await collectGrowthSnapshots(env);
      await writeAudit(env.DB, session, "growth_measurements_collected", request, "growth_measurements", null);
      return json({ ok: true, ...result });
    }

    if (url.pathname === "/api/campaign-performance" && request.method === "GET") {
      const [summary, byType, byPriority, recent] = await Promise.all([
        env.DB.prepare(
          `SELECT COUNT(*) AS total,
                  SUM(CASE WHEN status = 'planned' THEN 1 ELSE 0 END) AS planned,
                  SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress,
                  SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) AS blocked,
                  SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
                  SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) AS archived,
                  AVG(CASE WHEN status = 'completed' AND completed_at IS NOT NULL
                      THEN (julianday(completed_at) - julianday(created_at)) * 24.0 END) AS avg_completion_hours
             FROM growth_campaign_actions WHERE workspace_id = ?`
        ).bind(session.workspaceId).first(),
        env.DB.prepare(
          `SELECT source_action_type AS action_type, COUNT(*) AS total,
                  SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
                  SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) AS blocked,
                  SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress
             FROM growth_campaign_actions WHERE workspace_id = ?
            GROUP BY source_action_type ORDER BY total DESC, action_type`
        ).bind(session.workspaceId).all(),
        env.DB.prepare(
          `SELECT priority, COUNT(*) AS total,
                  SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
                  SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) AS blocked
             FROM growth_campaign_actions WHERE workspace_id = ?
            GROUP BY priority ORDER BY CASE priority WHEN 'HIGH' THEN 0 WHEN 'MEDIUM' THEN 1 ELSE 2 END`
        ).bind(session.workspaceId).all(),
        env.DB.prepare(
          `SELECT title, source_action_type AS action_type, priority, status, created_at, completed_at
             FROM growth_campaign_actions WHERE workspace_id = ? AND status IN ('completed','blocked')
            ORDER BY COALESCE(completed_at, updated_at) DESC LIMIT 8`
        ).bind(session.workspaceId).all()
      ]);
      const s = summary || {};
      const activeTotal = Number(s.total || 0) - Number(s.archived || 0);
      return json({
        ok: true,
        summary: {
          total: Number(s.total || 0), planned: Number(s.planned || 0),
          in_progress: Number(s.in_progress || 0), blocked: Number(s.blocked || 0),
          completed: Number(s.completed || 0), archived: Number(s.archived || 0),
          completion_rate: activeTotal > 0 ? Number((Number(s.completed || 0) / activeTotal * 100).toFixed(1)) : 0,
          avg_completion_hours: s.avg_completion_hours == null ? null : Number(Number(s.avg_completion_hours).toFixed(1))
        },
        by_type: byType.results ?? [], by_priority: byPriority.results ?? [],
        recent_review: recent.results ?? [],
        interpretation_note: "These are workflow execution metrics only. They do not measure channel growth, audience reach, follower gains, or causal impact. Outcomes remain free-text operator notes and are not scored."
      });
    }

    if (url.pathname === "/api/campaign-actions" && request.method === "GET") {
      const requestedLimit = Number(url.searchParams.get("limit") || 50);
      const limit = Number.isFinite(requestedLimit) ? Math.min(100, Math.max(1, Math.trunc(requestedLimit))) : 50;
      const status = url.searchParams.get("status");
      const allowedStatuses = ["planned", "in_progress", "blocked", "completed", "archived"];
      if (status && !allowedStatuses.includes(status)) return json({ ok: false, error: "invalid_status" }, 400);
      const result = await env.DB.prepare(
        `SELECT id, action_key, source_action_type, title, priority, evidence,
                channel_ids_json, status, notes, outcome, hypothesis, success_metric, measurement_window_days, outcome_label, created_by, updated_by,
                created_at, updated_at, completed_at
           FROM growth_campaign_actions
          WHERE workspace_id = ? AND (? IS NULL OR status = ?)
          ORDER BY CASE priority WHEN 'HIGH' THEN 0 WHEN 'MEDIUM' THEN 1 ELSE 2 END,
                   CASE status WHEN 'in_progress' THEN 0 WHEN 'planned' THEN 1 WHEN 'blocked' THEN 2 WHEN 'completed' THEN 3 ELSE 4 END,
                   updated_at DESC
          LIMIT ?`
      ).bind(session.workspaceId, status || null, status || null, limit).all();
      const actions = (result.results ?? []).map(row => ({
        ...row,
        channel_ids: (() => { try { return JSON.parse(row.channel_ids_json || "[]"); } catch { return []; } })()
      }));
      return json({ ok: true, actions });
    }

    if (url.pathname === "/api/campaign-actions" && request.method === "POST") {
      if (!["owner", "admin"].includes(session.role)) return json({ ok: false, error: "forbidden" }, 403);
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, error: "invalid_json" }, 400); }
      const type = String(body.source_action_type || "").trim();
      const title = String(body.title || "").trim().slice(0, 180);
      const priority = String(body.priority || "MEDIUM").toUpperCase();
      const evidence = String(body.evidence || "").trim().slice(0, 500);
      const hypothesis = String(body.hypothesis || "").trim().slice(0, 1000);
      const successMetric = String(body.success_metric || "").trim().slice(0, 300);
      const measurementWindowDays = [7, 14, 30].includes(Number(body.measurement_window_days)) ? Number(body.measurement_window_days) : 14;
      const actionKey = String(body.action_key || "").trim().slice(0, 300) || null;
      const channelIds = Array.isArray(body.channel_ids) ? body.channel_ids.map(String).slice(0, 5) : [];
      if (!["CLASSIFY_CANDIDATE", "REVIEW_NETWORK_BRIDGE", "REVIEW_CHANNEL_PAIR"].includes(type)) return json({ ok: false, error: "invalid_action_type" }, 400);
      if (!title) return json({ ok: false, error: "title_required" }, 400);
      if (!["HIGH", "MEDIUM", "LOW"].includes(priority)) return json({ ok: false, error: "invalid_priority" }, 400);
      if (channelIds.some(id => !/^-?\d+$/.test(id))) return json({ ok: false, error: "invalid_channel_ids" }, 400);
      const id = randomToken(16);
      await env.DB.prepare(
        `INSERT OR IGNORE INTO growth_campaign_actions
          (id, workspace_id, action_key, source_action_type, title, priority, evidence,
           channel_ids_json, status, hypothesis, success_metric, measurement_window_days, created_by, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'planned', ?, ?, ?, ?, ?)`
      ).bind(id, session.workspaceId, actionKey, type, title, priority, evidence || null,
        JSON.stringify(channelIds), hypothesis || null, successMetric || null, measurementWindowDays, session.email, session.email).run();
      const saved = actionKey
        ? await env.DB.prepare("SELECT id, status FROM growth_campaign_actions WHERE workspace_id = ? AND action_key = ?").bind(session.workspaceId, actionKey).first()
        : await env.DB.prepare("SELECT id, status FROM growth_campaign_actions WHERE id = ? AND workspace_id = ?").bind(id, session.workspaceId).first();
      await writeAudit(env.DB, session, "campaign_action_created", request, "campaign_action", saved?.id || id);
      return json({ ok: true, id: saved?.id || id, status: saved?.status || "planned", created: saved?.id === id });
    }

    if (url.pathname === "/api/campaign-actions" && request.method === "PATCH") {
      if (!["owner", "admin"].includes(session.role)) return json({ ok: false, error: "forbidden" }, 403);
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, error: "invalid_json" }, 400); }
      const id = String(body.id || "").trim();
      const status = String(body.status || "").trim();
      const allowedStatuses = ["planned", "in_progress", "blocked", "completed", "archived"];
      if (!/^[a-f0-9]{32}$/.test(id)) return json({ ok: false, error: "invalid_action_id" }, 400);
      if (!allowedStatuses.includes(status)) return json({ ok: false, error: "invalid_status" }, 400);
      const notes = body.notes == null ? null : String(body.notes).trim().slice(0, 2000);
      const outcome = body.outcome == null ? null : String(body.outcome).trim().slice(0, 2000);
      const hypothesis = body.hypothesis == null ? null : String(body.hypothesis).trim().slice(0, 1000);
      const successMetric = body.success_metric == null ? null : String(body.success_metric).trim().slice(0, 300);
      const measurementWindowDays = body.measurement_window_days == null ? null : ([7, 14, 30].includes(Number(body.measurement_window_days)) ? Number(body.measurement_window_days) : null);
      const clearLabel = body.outcome_label === "";
      const outcomeLabel = body.outcome_label == null || clearLabel ? null : String(body.outcome_label).trim();
      if (outcomeLabel != null && !["positive", "neutral", "negative", "inconclusive"].includes(outcomeLabel)) return json({ ok: false, error: "invalid_outcome_label" }, 400);
      const existing = await env.DB.prepare("SELECT id FROM growth_campaign_actions WHERE id = ? AND workspace_id = ?").bind(id, session.workspaceId).first();
      if (!existing) return json({ ok: false, error: "campaign_action_not_found" }, 404);
      await env.DB.prepare(
        `UPDATE growth_campaign_actions
            SET status = ?, notes = COALESCE(?, notes), outcome = COALESCE(?, outcome),
                hypothesis = COALESCE(?, hypothesis), success_metric = COALESCE(?, success_metric),
                measurement_window_days = COALESCE(?, measurement_window_days), outcome_label = CASE WHEN ? = 1 THEN NULL ELSE COALESCE(?, outcome_label) END,
                updated_by = ?, updated_at = datetime('now'),
                completed_at = CASE WHEN ? = 'completed' THEN COALESCE(completed_at, datetime('now')) WHEN ? = 'archived' THEN completed_at ELSE NULL END
          WHERE id = ? AND workspace_id = ?`
      ).bind(status, notes, outcome, hypothesis, successMetric, measurementWindowDays, clearLabel ? 1 : 0, outcomeLabel, session.email, status, status, id, session.workspaceId).run();
      await writeAudit(env.DB, session, "campaign_action_updated_" + status, request, "campaign_action", id);
      return json({ ok: true, id, status });
    }

    if (url.pathname === "/api/growth-actions" && request.method === "GET") {
      const requestedLimit = Number(url.searchParams.get("limit") || 20);
      const limit = Number.isFinite(requestedLimit) ? Math.min(40, Math.max(5, Math.trunc(requestedLimit))) : 20;
      const [unreviewed, bridges, pairs] = await Promise.all([
        env.DB.prepare(
          `SELECT c.telegram_chat_id AS chat_id, c.username, c.title,
                  COUNT(DISTINCT CASE WHEN e.source_chat_id = c.telegram_chat_id THEN e.destination_chat_id ELSE e.source_chat_id END) AS partner_count,
                  SUM(e.forward_count) AS observed_forwards
             FROM channels c
             JOIN channel_edges e ON e.source_chat_id = c.telegram_chat_id OR e.destination_chat_id = c.telegram_chat_id
             LEFT JOIN channel_classifications cc ON cc.telegram_chat_id = c.telegram_chat_id
            WHERE cc.telegram_chat_id IS NULL AND c.connected_at IS NULL
            GROUP BY c.telegram_chat_id, c.username, c.title
            ORDER BY observed_forwards DESC, partner_count DESC LIMIT ?`
        ).bind(limit).all(),
        env.DB.prepare(
          `SELECT c.telegram_chat_id AS chat_id, c.username, c.title, cc.category,
                  COUNT(DISTINCT CASE WHEN e.destination_chat_id = c.telegram_chat_id THEN e.source_chat_id END) AS inbound_partners,
                  COUNT(DISTINCT CASE WHEN e.source_chat_id = c.telegram_chat_id THEN e.destination_chat_id END) AS outbound_partners,
                  SUM(CASE WHEN e.destination_chat_id = c.telegram_chat_id THEN e.forward_count ELSE 0 END) AS inbound_forwards,
                  SUM(CASE WHEN e.source_chat_id = c.telegram_chat_id THEN e.forward_count ELSE 0 END) AS outbound_forwards
             FROM channels c JOIN channel_classifications cc ON cc.telegram_chat_id = c.telegram_chat_id
             JOIN channel_edges e ON e.source_chat_id = c.telegram_chat_id OR e.destination_chat_id = c.telegram_chat_id
            WHERE cc.category IN ('lifestyle','personal-daily','fashion-beauty','music-entertainment','local-community')
            GROUP BY c.telegram_chat_id, c.username, c.title, cc.category
            ORDER BY (COUNT(DISTINCT CASE WHEN e.destination_chat_id = c.telegram_chat_id THEN e.source_chat_id END) *
                      COUNT(DISTINCT CASE WHEN e.source_chat_id = c.telegram_chat_id THEN e.destination_chat_id END)) DESC
            LIMIT ?`
        ).bind(limit).all(),
        env.DB.prepare(
          `WITH memberships AS (
             SELECT source_chat_id AS channel_id, destination_chat_id AS neighbor_id FROM channel_edges
             UNION ALL
             SELECT destination_chat_id AS channel_id, source_chat_id AS neighbor_id FROM channel_edges
           )
           SELECT a.channel_id AS channel_a, b.channel_id AS channel_b,
                  COUNT(DISTINCT a.neighbor_id) AS shared_neighbors
             FROM memberships a JOIN memberships b
               ON b.neighbor_id = a.neighbor_id AND a.channel_id < b.channel_id
             JOIN channel_classifications ca ON ca.telegram_chat_id = a.channel_id
             JOIN channel_classifications cb ON cb.telegram_chat_id = b.channel_id
            WHERE ca.category IN ('lifestyle','personal-daily','fashion-beauty','music-entertainment','local-community')
              AND cb.category IN ('lifestyle','personal-daily','fashion-beauty','music-entertainment','local-community')
              AND NOT EXISTS (SELECT 1 FROM channel_edges x WHERE
                (x.source_chat_id=a.channel_id AND x.destination_chat_id=b.channel_id) OR
                (x.source_chat_id=b.channel_id AND x.destination_chat_id=a.channel_id))
            GROUP BY a.channel_id,b.channel_id
            ORDER BY shared_neighbors DESC LIMIT ?`
        ).bind(limit).all()
      ]);
      const actions = [];
      for (const c of unreviewed.results ?? []) actions.push({
        type: "CLASSIFY_CANDIDATE", priority: Number(c.observed_forwards) >= 5 ? "HIGH" : "MEDIUM",
        title: "Review and classify discovered channel",
        evidence: String(c.observed_forwards || 0) + " observed forwards · " + String(c.partner_count || 0) + " observed network partners",
        channel_ids: [c.chat_id], channel_label: c.username ? "@" + c.username : (c.title || c.chat_id),
        recommendation: "Review public channel content, then assign a human-reviewed category in Discovery. Do not infer owner attributes."
      });
      for (const c of bridges.results ?? []) {
        const inbound = Number(c.inbound_partners || 0), outbound = Number(c.outbound_partners || 0);
        if (inbound && outbound) actions.push({
          type: "REVIEW_NETWORK_BRIDGE", priority: inbound * outbound >= 6 ? "HIGH" : "MEDIUM",
          title: "Review two-sided network connector",
          evidence: inbound + " inbound partners · " + outbound + " outbound partners",
          channel_ids: [c.chat_id], channel_label: c.username ? "@" + c.username : (c.title || c.chat_id),
          recommendation: "Inspect the channel profile and observed connections. Treat this as a graph connector candidate, not proof of influence or reach."
        });
      }
      for (const p of pairs.results ?? []) actions.push({
        type: "REVIEW_CHANNEL_PAIR", priority: Number(p.shared_neighbors) >= 2 ? "MEDIUM" : "LOW",
        title: "Review a shared-neighbor channel pair",
        evidence: String(p.shared_neighbors) + " shared observed network neighbors",
        channel_ids: [p.channel_a, p.channel_b], channel_label: String(p.channel_a) + " ↔ " + String(p.channel_b),
        recommendation: "Review both profiles before considering an introduction or collaboration. Shared neighbors do not establish audience overlap or intent."
      });
      const priorityRank = { HIGH: 0, MEDIUM: 1, LOW: 2 };
      const typeRank = { CLASSIFY_CANDIDATE: 0, REVIEW_NETWORK_BRIDGE: 1, REVIEW_CHANNEL_PAIR: 2 };
      actions.sort((a,b) => priorityRank[a.priority] - priorityRank[b.priority] || typeRank[a.type] - typeRank[b.type]);
      return json({
        ok: true, actions: actions.slice(0, limit), count: Math.min(actions.length, limit),
        planning_note: "Priorities are operational review heuristics based only on observed channel-forward data and human classifications. They are not predictions of growth, audience size, owner identity, collaboration intent, or causal forwarding. Unreviewed discovered channels are not monitored automatically; explicit administrator permission is required before connecting the bot."
      });
    }

    if (url.pathname === "/api/growth-opportunities" && request.method === "GET") {
      const requestedLimit = Number(url.searchParams.get("limit") || 15);
      const limit = Number.isFinite(requestedLimit) ? Math.min(40, Math.max(5, Math.trunc(requestedLimit))) : 15;
      const category = url.searchParams.get("category") || "lifestyle_scope";
      const allowed = ["lifestyle_scope", "all", "lifestyle", "personal-daily", "fashion-beauty", "music-entertainment", "local-community"];
      if (!allowed.includes(category)) return json({ ok: false, error: "invalid_category_filter" }, 400);
      const categorySql = category === "all" ? "" : category === "lifestyle_scope"
        ? "AND caa.category IN ('lifestyle','personal-daily','fashion-beauty','music-entertainment','local-community') AND cbb.category IN ('lifestyle','personal-daily','fashion-beauty','music-entertainment','local-community')"
        : "AND caa.category = ? AND cbb.category = ?";
      const params = category === "all" || category === "lifestyle_scope" ? [limit] : [category, category, limit];
      const result = await env.DB.prepare(
        `WITH memberships AS (
           SELECT source_chat_id AS channel_id, destination_chat_id AS neighbor_id, forward_count
             FROM channel_edges
           UNION ALL
           SELECT destination_chat_id AS channel_id, source_chat_id AS neighbor_id, forward_count
             FROM channel_edges
         ),
         shared AS (
           SELECT a.channel_id AS channel_a, b.channel_id AS channel_b,
                  COUNT(DISTINCT a.neighbor_id) AS shared_neighbor_count,
                  SUM(a.forward_count + b.forward_count) AS shared_neighbor_forwards,
                  GROUP_CONCAT(DISTINCT a.neighbor_id) AS shared_neighbor_ids
             FROM memberships a
             JOIN memberships b
               ON b.neighbor_id = a.neighbor_id
              AND a.channel_id < b.channel_id
            GROUP BY a.channel_id, b.channel_id
         )
         SELECT ca.telegram_chat_id AS channel_a_id, ca.username AS channel_a_username,
                ca.title AS channel_a_title, caa.category AS channel_a_category,
                cb.telegram_chat_id AS channel_b_id, cb.username AS channel_b_username,
                cb.title AS channel_b_title, cbb.category AS channel_b_category,
                s.shared_neighbor_count, s.shared_neighbor_forwards, s.shared_neighbor_ids,
                CASE WHEN caa.category = cbb.category THEN 2 ELSE 0 END AS category_match_bonus,
                (s.shared_neighbor_count * 2) +
                  CASE WHEN caa.category = cbb.category THEN 2 ELSE 0 END AS opportunity_score
           FROM shared s
           JOIN channels ca ON ca.telegram_chat_id = s.channel_a
           JOIN channels cb ON cb.telegram_chat_id = s.channel_b
           JOIN channel_classifications caa ON caa.telegram_chat_id = ca.telegram_chat_id
           JOIN channel_classifications cbb ON cbb.telegram_chat_id = cb.telegram_chat_id
          WHERE NOT EXISTS (
            SELECT 1 FROM channel_edges direct
             WHERE (direct.source_chat_id = s.channel_a AND direct.destination_chat_id = s.channel_b)
                OR (direct.source_chat_id = s.channel_b AND direct.destination_chat_id = s.channel_a)
          )
            ${categorySql}
          ORDER BY opportunity_score DESC, s.shared_neighbor_count DESC,
                   s.shared_neighbor_forwards DESC
          LIMIT ?`
      ).bind(...params).all();
      return json({
        ok: true, category, opportunities: result.results ?? [],
        scoring_note: "Suggestions rank classified channel pairs with shared observed network neighbors and no directly observed edge between the pair. Same-category pairs receive a small ranking bonus. This is a discovery heuristic, not evidence of audience overlap, mutual interest, collaboration intent, or causal forwarding. Shared-neighbor IDs are included for transparent review."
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

export default {
  scheduled: app.scheduled,
  async fetch(request, env) {
    try {
      return await app.fetch(request, env);
    } catch (error) {
      console.error("Unhandled request error", error);
      return json({ ok: false, error: "internal_error" }, 500);
    }
  },
};
