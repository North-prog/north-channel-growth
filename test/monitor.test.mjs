import test from "node:test";
import assert from "node:assert/strict";
import { parsePreview, monitorTag } from "../src/monitor.js";

test("public preview is parsed", () => {
  const page = parsePreview('<div data-post="a/1"><a class="tgme_widget_message_forwarded_from_name" href="https://t.me/Source_1/5"></a><span class="tgme_widget_message_views">1.5K</span><time datetime="2026-12-26T10:00:00+00:00"></time></div>');
  assert.deepEqual(page, { forwards: [{ id: 1, source: "source_1" }], posts: 1, avgViews: 1500, lastPostAt: "2026-12-26T10:00:00+00:00", sources: ["source_1"] });
});

test("monitor panel script parses", () => {
  new Function(monitorTag.replace(/^<script>|<\/script>$/g, ""));
});
