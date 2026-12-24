import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import vm from "node:vm";
import { dashboard } from "../src/dashboard.js";

const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");

test("Worker module parses with the active Node runtime", () => {
  const result = spawnSync(process.execPath, ["--check", new URL("../src/worker.js", import.meta.url).pathname], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test("dashboard module and inline browser script parse", () => {
  const scripts = [...dashboard.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length > 0, "dashboard should contain an inline application script");
  for (const [, source] of scripts) assert.doesNotThrow(() => new vm.Script(source));
});

test("core API routes remain present", () => {
  for (const route of [
    "/api/workspace",
    "/api/discovery/lookup",
    "/api/discovery/crawl",
    "/api/audit",
    "/api/network-insights",
    "/api/growth-opportunities",
    "/api/growth-actions",
    "/api/campaign-actions",
    "/api/campaign-performance",
    "/api/growth-measurements"
  ]) assert.ok(worker.includes(route), `missing route: ${route}`);
});

test("Discovery crawler is bounded, scheduled, and stores public directory candidates", () => {
  assert.ok(dashboard.includes('id="discovery-crawl"'));
  assert.ok(dashboard.includes("Automatic public-directory crawl runs daily"));
  assert.match(worker, /telediscover\.com\/api\/v1\/search/);
  assert.match(worker, /slice\(0, 8\)/);
  assert.match(worker, /discoverPublicChannels\(env\)/);
  assert.match(worker, /Retry-After/);
});
test("daily growth collection uses Telegram member counts and explicit consent", () => {
  assert.match(worker, /permission_received/);
  assert.match(worker, /getChatMemberCount/);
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

test("discovery UI supports public username lookup without implying monitoring", () => {
  assert.ok(dashboard.includes('id="discovery-lookup"'));
  assert.ok(dashboard.includes("public_username_lookup") === false);
  assert.match(dashboard, /Automatic public-directory crawl runs daily/i);
  assert.ok(dashboard.includes("public directory indexes"));
});
