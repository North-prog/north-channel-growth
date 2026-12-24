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
const env = { DB: d1(), NORTH_ADMIN_EMAIL: "a@b.co", NORTH_ADMIN_PASSWORD: "pw", TELEGRAM_WEBHOOK_SECRET: "s" };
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
test("public landing and login routes", async () => {
  cookie = "";
  assert.match(await (await call("/")).text(), /channel intelligence cockpit/);
  assert.match(await (await call("/login")).text(), /id="login"/);
});
