import app from "./worker.js";
import { i18nTag } from "./i18n.js";

// Adds the panel language switch to the dashboard page only; every other response passes through.
export default {
  scheduled: app.scheduled,
  async fetch(request, env, ctx) {
    const response = await app.fetch(request, env, ctx);
    const type = response.headers.get("Content-Type") || "";
    if (request.method !== "GET" || !type.startsWith("text/html")) return response;
    const html = await response.text();
    const body = html.includes('<nav id="nav"') ? html.replace("</body>", () => i18nTag + "</body>") : html;
    return new Response(body, { status: response.status, headers: response.headers });
  }
};
