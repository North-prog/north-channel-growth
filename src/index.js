import app from "./worker.js";
import { i18nTag } from "./i18n.js";
import { monitorApi, monitorTag, runMonitor } from "./monitor.js";

// Wraps the app with the public channel monitor and the panel language switch.
export default {
  async scheduled(controller, env, ctx) {
    if (controller.cron === "45 * * * *") ctx.waitUntil(runMonitor(env));
    else await app.scheduled(controller, env, ctx);
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/monitor" || url.pathname === "/api/monitor/run" || url.pathname === "/api/monitor/sources") {
      const me = await app.fetch(new Request(new URL("/auth/me", url), { headers: request.headers }), env, ctx);
      return me.ok ? monitorApi(request, env, await me.json()) : me;
    }
    const response = await app.fetch(request, env, ctx);
    const type = response.headers.get("Content-Type") || "";
    if (request.method !== "GET" || !type.startsWith("text/html")) return response;
    const html = await response.text();
    const body = html.includes('<nav id="nav"') ? html.replace("</body>", () => monitorTag + i18nTag + "</body>") : html;
    return new Response(body, { status: response.status, headers: response.headers });
  }
};
