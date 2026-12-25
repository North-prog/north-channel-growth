const PERSIAN_MARKERS = /[پچژگکی]/u;

export function integrationStatus(env) {
  return {
    providers: [
      { id: "telediscover", kind: "public_directory", configured: true, status: "active", note: "Current public directory provider" },
      { id: "telemetr", kind: "analytics_and_discovery", configured: Boolean(env.TELEMETRIO_API_KEY), status: env.TELEMETRIO_API_KEY ? "configured" : "needs_api_key" },
      { id: "tgstat", kind: "analytics_and_discovery", configured: Boolean(env.TGSTAT_API_TOKEN), status: env.TGSTAT_API_TOKEN ? "configured" : "needs_api_token" },
      { id: "telegram_bot_api", kind: "bot_events_and_metadata", configured: Boolean(env.BOT_TOKEN), status: env.BOT_TOKEN ? "configured" : "needs_bot_token" },
      { id: "telegram_mtproto", kind: "user_account_client", configured: Boolean(env.MTPROTO_BRIDGE_URL && env.MTPROTO_BRIDGE_SECRET), status: env.MTPROTO_BRIDGE_URL && env.MTPROTO_BRIDGE_SECRET ? "bridge_configured" : "needs_external_bridge" },
    ],
    security: {
      secrets_stored_server_side: true,
      mtproto_runs_outside_worker: true,
      note: "Never send Telegram login codes, 2FA passwords, API hashes or session strings to the dashboard or commit them to source control."
    }
  };
}

async function requestJson(url, init, timeoutMs = 10000) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error("provider_http_" + response.status);
    error.status = response.status;
    throw error;
  }
  return body;
}

export async function testTelemetr(env) {
  if (!env.TELEMETRIO_API_KEY) return { ok: false, status: "not_configured" };
  const data = await requestJson("https://api.tlmtr.io/v1/usage/info", {
    headers: { "x-api-key": env.TELEMETRIO_API_KEY, Accept: "application/json" }
  });
  return { ok: true, status: "connected", usage: data };
}

export async function searchTelemetr(env, term, limit = 20) {
  if (!env.TELEMETRIO_API_KEY) throw new Error("telemetr_api_key_not_configured");
  const url = new URL("https://api.tlmtr.io/v1/channels/search");
  url.searchParams.set("term", term);
  url.searchParams.set("limit", String(Math.min(50, Math.max(1, limit))));
  const data = await requestJson(url, {
    headers: { "x-api-key": env.TELEMETRIO_API_KEY, Accept: "application/json" }
  });
  const rows = Array.isArray(data) ? data : data?.items || data?.results || data?.channels || data?.data || [];
  return rows.filter(row => {
    const text = [row.name, row.title, row.description, row.short_description].filter(Boolean).join(" ");
    const lang = String(row.language || "").toLowerCase();
    return /^(fa|fas|per|persian|farsi)$/.test(lang) || PERSIAN_MARKERS.test(text);
  }).map(row => ({
    username: String(row.username || row.link || "").replace(/^@/, "").replace(/^https?:\\/\\/t\\.me\\//, "").replace(/\\/$/, ""),
    title: String(row.name || row.title || "").slice(0, 200),
    language: "persian",
    member_count: Number(row.members_count ?? row.member_count ?? row.subscribers ?? 0) || null,
    description: String(row.description || row.short_description || "").slice(0, 1000),
    source_provider: "telemetr"
  })).filter(row => /^[A-Za-z0-9_]{5,32}$/.test(row.username));
}

export async function testTgstat(env) {
  if (!env.TGSTAT_API_TOKEN) return { ok: false, status: "not_configured" };
  const url = new URL("https://api.tgstat.ru/database/languages");
  url.searchParams.set("token", env.TGSTAT_API_TOKEN);
  const data = await requestJson(url, { headers: { Accept: "application/json" } });
  if (data?.status && data.status !== "ok") throw new Error("tgstat_api_rejected");
  return { ok: true, status: "connected" };
}

export async function searchTgstat(env, term, limit = 20) {
  if (!env.TGSTAT_API_TOKEN) throw new Error("tgstat_api_token_not_configured");
  const url = new URL("https://api.tgstat.ru/channels/search");
  url.searchParams.set("token", env.TGSTAT_API_TOKEN);
  url.searchParams.set("q", term);
  url.searchParams.set("search_by_description", "1");
  url.searchParams.set("peer_type", "channel");
  url.searchParams.set("country", "ir");
  url.searchParams.set("limit", String(Math.min(50, Math.max(1, limit))));
  const data = await requestJson(url, { headers: { Accept: "application/json" } });
  const rows = data?.response?.items || data?.items || [];
  return rows.filter(row => {
    const text = [row.title, row.about, row.description].filter(Boolean).join(" ");
    return String(row.lang || row.language || "").toLowerCase() === "fa" || PERSIAN_MARKERS.test(text);
  }).map(row => ({
    username: String(row.username || row.link || "").replace(/^@/, "").replace(/^https?:\\/\\/t\\.me\\//, "").replace(/\\/$/, ""),
    title: String(row.title || row.name || "").slice(0, 200),
    language: "persian",
    member_count: Number(row.participants_count ?? row.members_count ?? 0) || null,
    description: String(row.about || row.description || "").slice(0, 1000),
    source_provider: "tgstat"
  })).filter(row => /^[A-Za-z0-9_]{5,32}$/.test(row.username));
}
