import test from "node:test";
import assert from "node:assert/strict";
import { integrationStatus } from "./integrations.js";

test("integration status reports public directory and bot readiness", () => {
  const result = integrationStatus({ BOT_TOKEN: "configured" });
  assert.equal(result.providers.find(item => item.id === "telediscover").status, "active");
  assert.equal(result.providers.find(item => item.id === "telegram_bot_api").configured, true);
});

test("analytics and MTProto providers remain unconfigured without secrets", () => {
  const result = integrationStatus({});
  for (const id of ["telemetr", "tgstat", "telegram_mtproto"]) {
    assert.equal(result.providers.find(item => item.id === id).configured, false);
  }
  assert.equal(result.security.secrets_stored_server_side, true);
  assert.equal(result.security.mtproto_runs_outside_worker, true);
});
