import test from "node:test";
import assert from "node:assert/strict";
import { i18nTag } from "../src/i18n.js";
import entry from "../src/index.js";

test("panel language script parses", () => {
  new Function(i18nTag.replace(/^<script>|<\/script>$/g, ""));
});

test("login page is left without the language switch", async () => {
  const response = await entry.fetch(new Request("https://x.test/login"), {}, {});
  assert.ok(!(await response.text()).includes(i18nTag));
});
