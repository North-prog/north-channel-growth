import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import vm from "node:vm";
import { dashboard } from "../src/dashboard.js";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const wrangler = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");

test("Worker module parses with the active Node runtime", () => {
  const result = spawnSync(process.execPath, ["--check", new URL("../src/worker.js", import.meta.url).pathname], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test("dashboard module and inline browser script parse", () => {
  assert.doesNotThrow(() => new vm.SourceTextModule(dashboard), { message: "dashboard module syntax" });
  const scripts = [...dashboard.matchAll(/<script>([\\s\\S]*?)<\\/script>/gi)];
  assert.ok(scripts.length > 0, "dashboard should contain an inline application script");
  for (const [, source] of scripts) assert.doesNotThrow(() => new vm.Script(source));
});

test("core authenticated API routes remain present", () => {
  for (const route of [
    "/api/workspace",
    "/api/audit",
    "/api/network-insights",
    "/api/growth-opportunities",
    "/api/growth-actions",
    "/api/campaign-actions",
    "/api/campaign-performance",
    "/api/growth-measurements"
  ]) assert.ok(worker.includes(route), `missing route: ${route}`);
});

test("daily growth collection is restricted to explicitly consented connected channels", () => {
  assert.match(worker, /consent\\.status\\s*=\\s*'permission_received'/);
  assert.match(worker, /getChatMemberCount/);
  assert.match(wrangler, /15 3 \\* \\* \\*/);
});

test("dashboard contains the operational sections and profile controls", () => {
  for (const id of [
    "network-insights",
    "growth-opportunities",
    "growth-actions",
    "campaign-actions",
    "growth-measurements",
    "campaign-performance",
    "channel-profile"
  ]) assert.ok(dashboard.includes(`id="${id}"`), `missing dashboard element: ${id}`);
});
