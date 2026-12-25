import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";
import { dashboard } from "../src/dashboard.js";

function d1() {
  const db = new DatabaseSync(":memory:");
  for (const f of readdirSync("migrations").sort()) db.exec(readFileSync("migrations/" + f, "utf8"));
  return { prepare(sql) {
    let args = [];
    const q = {
      bind(...a) { args = a; return q; },
      async first() { return db.prepare(sql).get(...args) ?? null; },
      async all() { return { results: db.prepare(sql).all(...args) }; },
      async run() { const r = db.prepare(sql).run(...args); return { meta: { changes: r.changes } }; },
    };
    return q;
  } };
}
const env = { DB: d1(), NORTH_ADMIN_EMAIL: "a@b.co", NORTH_ADMIN_PASSWORD: "pw", TELEGRAM_WEBHOOK_SECRET: "s", BOT_TOKEN: "test-token" };
let cookie = "";
const call = (path, method = "GET", body, headers = {}) => worker.fetch(new Request("https://x.test" + path, {
  method, headers: { Cookie: cookie, ...headers }, body: body && JSON.stringify(body) }), env);

test("dashboard script parses and keeps its digit regex", () => {
  new Function(dashboard.split("<script>")[1].split("</script>")[0]);
  assert.ok(dashboard.includes("/^-?\\d+$/"));
});
test("auth, webhook idempotency, campaign flow", async () => {
  assert.equal((await call("/api/overview")).status, 401);
  const login = await call("/auth/login", "POST", { email: "a@b.co", password: "pw" });
  cookie = login.headers.get("Set-Cookie").split(";")[0];
  const update = { update_id: 1, channel_post: { message_id: 5, chat: { id: -100, title: "Dest" },
    forward_origin: { type: "channel", chat: { id: -200, title: "Src" }, message_id: 1, date: 1 } } };
  for (let i = 0; i < 2; i++)
    assert.equal((await call("/telegram/webhook", "POST", update, { "X-Telegram-Bot-Api-Secret-Token": "s" })).status, 200);
  const net = await (await call("/api/network?root=-100")).json();
  assert.equal(net.edges[0].forward_count, 1);
  const made = await (await call("/api/campaign-actions", "POST",
    { source_action_type: "CLASSIFY_CANDIDATE", title: "t", channel_ids: ["-200"] })).json();
  assert.equal(made.ok, true);
  for (const status of ["completed", "archived"])
    assert.equal((await call("/api/campaign-actions", "PATCH", { id: made.id, status, outcome_label: "" })).status, 200);
  const list = await (await call("/api/campaign-actions")).json();
  assert.ok(list.actions[0].completed_at);
  for (const p of ["overview","channels","discovery","network-insights","growth-actions","growth-opportunities","growth-measurements","campaign-performance","audit","workspace","content-clusters","propagation"])
    assert.equal((await call("/api/" + p)).status, 200, p);
});
test("public Telegram channel lookup adds an unconnected discovery candidate", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    assert.match(String(url), /api\.telegram\.org\/bot.*\/getChat$/);
    const payload = JSON.parse(init.body);
    assert.equal(payload.chat_id, "@public_test_channel");
    return new Response(JSON.stringify({ ok: true, result: {
      id: -300, type: "channel", title: "Public Test Channel", username: "public_test_channel"
    } }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const response = await call("/api/discovery/lookup", "POST", { username: "https://t.me/public_test_channel/" });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.candidate.telegram_chat_id, "-300");
    assert.equal(result.candidate.discovery_source, "public_username_lookup");
    const queue = await (await call("/api/discovery")).json();
    assert.ok(queue.candidates.some((candidate) => candidate.telegram_chat_id === "-300"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("public directory crawler stores and returns indexed channel candidates", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.match(String(url), /^https:\/\/telediscover\.com\/api\/v1\/search\//);
    return new Response(JSON.stringify([
      { username: "persian_fashion_test", name: "مد و زیبایی فارسی", type: "channel",
        category: "fashion", language: "fa", total_members: 12500,
        short_description: "کانال فارسی درباره مد و زیبایی" },
      { username: "english_fashion_test", name: "Fashion Daily", type: "channel",
        category: "fashion", language: "en", total_members: 9000,
        short_description: "Fashion and beauty updates" }
    ]), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const response = await call("/api/discovery/crawl", "POST", { queries: ["fashion"] });
    assert.equal(response.status, 200);
    const crawl = await response.json();
    assert.equal(crawl.status, "completed");
    assert.equal(crawl.candidates_seen, 1);
    const queue = await (await call("/api/discovery")).json();
    assert.equal(queue.public_candidates.length, 1);
    assert.equal(queue.public_candidates[0].username, "persian_fashion_test");
    assert.equal(queue.public_candidates[0].member_count, 12500);
    assert.equal(queue.public_candidates[0].source_provider, "telediscover");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("public landing and login routes", async () => {
  cookie = "";
  assert.match(await (await call("/")).text(), /channel intelligence cockpit/);
  assert.match(await (await call("/login")).text(), /id="login"/);
});


test("Telegram force-join gate prompts non-members and unlocks verified members", async () => {
  const originalFetch = globalThis.fetch;
  const originalChannelId = env.FORCE_JOIN_CHANNEL_ID;
  const originalChannelUrl = env.FORCE_JOIN_CHANNEL_URL;
  env.FORCE_JOIN_CHANNEL_ID = "@north_test_channel";
  env.FORCE_JOIN_CHANNEL_URL = "https://t.me/north_test_channel";
  const calls = [];
  let memberStatus = "left";
  globalThis.fetch = async (url, init) => {
    const method = String(url).split("/").pop();
    const payload = JSON.parse(init.body);
    calls.push({ method, payload });
    let result = true;
    if (method === "getChatMember") result = { status: memberStatus };
    return new Response(JSON.stringify({ ok: true, result }), {
      status: 200, headers: { "Content-Type": "application/json" }
    });
  };
  try {
    const start = await call("/telegram/webhook", "POST", {
      update_id: 501,
      message: { message_id: 1, chat: { id: 700, type: "private" }, from: { id: 700 }, text: "/start" }
    }, { "X-Telegram-Bot-Api-Secret-Token": "s" });
    assert.equal(start.status, 200);
    assert.ok(calls.some(x => x.method === "sendMessage" &&
      x.payload.reply_markup.inline_keyboard[0][0].url === "https://t.me/north_test_channel"));
    assert.ok(calls.some(x => x.method === "sendMessage" &&
      x.payload.reply_markup.inline_keyboard[1][0].callback_data === "force_join:check"));

    memberStatus = "member";
    const checked = await call("/telegram/webhook", "POST", {
      update_id: 502,
      callback_query: {
        id: "callback-1", data: "force_join:check", from: { id: 700 },
        message: { message_id: 2, chat: { id: 700, type: "private" } }
      }
    }, { "X-Telegram-Bot-Api-Secret-Token": "s" });
    assert.equal(checked.status, 200);
    assert.ok(calls.some(x => x.method === "getChatMember" && x.payload.user_id === 700));
    assert.ok(calls.some(x => x.method === "answerCallbackQuery" && x.payload.callback_query_id === "callback-1"));
    assert.ok(calls.some(x => x.method === "sendMessage" && /دسترسی شما به ربات فعال است/.test(x.payload.text)));
  } finally {
    globalThis.fetch = originalFetch;
    if (originalChannelId === undefined) delete env.FORCE_JOIN_CHANNEL_ID;
    else env.FORCE_JOIN_CHANNEL_ID = originalChannelId;
    if (originalChannelUrl === undefined) delete env.FORCE_JOIN_CHANNEL_URL;
    else env.FORCE_JOIN_CHANNEL_URL = originalChannelUrl;
  }
});
