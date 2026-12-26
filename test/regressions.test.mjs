import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";

function setup() {
  const db = new DatabaseSync(":memory:");
  for (const f of readdirSync("migrations").sort()) db.exec(readFileSync("migrations/" + f, "utf8"));
  const DB = { prepare(sql) {
    let args = [];
    const check = () => assert.ok(args.length <= 100, "D1 allows at most 100 bound parameters");
    const q = {
      bind(...a) { args = a; return q; },
      async first() { check(); return db.prepare(sql).get(...args) ?? null; },
      async all() { check(); return { results: db.prepare(sql).all(...args) }; },
      async run() { check(); return { meta: db.prepare(sql).run(...args) }; },
    };
    return q;
  } };
  const env = { DB, NORTH_ADMIN_EMAIL: "a@b.co", NORTH_ADMIN_PASSWORD: "pw", TELEGRAM_WEBHOOK_SECRET: "s" };
  const call = (path, method = "GET", body, headers = {}) => worker.fetch(new Request("https://x.test" + path, {
    method, headers, body: body && JSON.stringify(body) }), env);
  const login = async () => ({ Cookie: (await call("/auth/login", "POST", { email: "a@b.co", password: "pw" })).headers.get("Set-Cookie").split(";")[0] });
  const edge = (a, b) => db.prepare("INSERT INTO channel_edges (source_chat_id, destination_chat_id, forward_count) VALUES (?, ?, 1)").run(a, b);
  const channel = (id) => db.prepare("INSERT OR IGNORE INTO channels (telegram_chat_id, title, connected_at) VALUES (?, ?, NULL)").run(id, id);
  return { db, env, call, login, edge, channel };
}

test("network handles more neighbours than D1 can bind", async () => {
  const s = setup(), auth = await s.login();
  for (let i = 0; i < 120; i++) s.edge("-1", String(-100 - i));
  const response = await s.call("/api/network?root=-1&depth=2", "GET", undefined, auth);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).edges.length, 120);
});

test("bridge ranking is applied before the limit", async () => {
  const s = setup(), auth = await s.login();
  for (let h = 1; h <= 5; h++) { s.channel("-" + h); for (let i = 0; i < 10; i++) s.edge("-" + h, `-9${h}${i}`); }
  s.channel("-77");
  for (let i = 0; i < 4; i++) { s.edge("-77", `-80${i}`); s.edge(`-81${i}`, "-77"); }
  const data = await (await s.call("/api/network-insights?category=all&limit=5", "GET", undefined, auth)).json();
  assert.equal(data.rankings[0].chat_id, "-77");
});

test("bot promotion connects a channel and its permission is visible", async () => {
  const s = setup(), auth = await s.login();
  const update = { update_id: 9, my_chat_member: { chat: { id: -500, type: "channel", title: "Mine" }, new_chat_member: { status: "administrator" } } };
  await s.call("/telegram/webhook", "POST", update, { "X-Telegram-Bot-Api-Secret-Token": "s" });
  await s.call("/api/channel-access", "POST", { chat_id: "-500", status: "permission_received" }, auth);
  const { channels } = await (await s.call("/api/channels", "GET", undefined, auth)).json();
  assert.equal(channels[0].connected, 1);
  assert.equal(channels[0].access_status, "permission_received");
});

test("database failures return JSON", async () => {
  const s = setup(), auth = await s.login();
  s.db.exec("DROP TABLE channel_edges");
  const response = await s.call("/api/overview", "GET", undefined, auth);
  assert.equal(response.status, 500);
  assert.equal((await response.json()).error, "internal_error");
});
