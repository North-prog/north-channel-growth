const num = s => Math.round(parseFloat(s) * (/K$/i.test(s) ? 1e3 : /M$/i.test(s) ? 1e6 : 1));

export function parsePreview(html) {
  const posts = [...html.matchAll(/data-post="[^"\/]+\/(\d+)"/g)].length;
  const views = [...html.matchAll(/tgme_widget_message_views">([\d.]+[KM]?)</g)].map(m => num(m[1]));
  const times = [...html.matchAll(/<time datetime="([^"]+)"/g)].map(m => m[1]).sort();
  const sources = [...new Set([...html.matchAll(/tgme_widget_message_forwarded_from_name"[^>]*href="https:\/\/t\.me\/([A-Za-z]\w{3,31})/g)].map(m => m[1].toLowerCase()))];
  const forwards = html.split('data-post="').slice(1).flatMap(block => {
    const id = block.match(/^[^"\/]+\/(\d+)"/), from = block.match(/tgme_widget_message_forwarded_from_name"[^>]*href="https:\/\/t\.me\/([A-Za-z]\w{3,31})\/?(\d*)/);
    return id && from ? [{ id: Number(id[1]), source: from[1].toLowerCase() }] : [];
  });
  return { forwards, posts, avgViews: views.length ? Math.round(views.reduce((a, b) => a + b, 0) / views.length) : null, lastPostAt: times.at(-1) || null, sources };
}

async function api(env, method, payload) {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(10000) });
  const d = await r.json();
  if (!d.ok) throw new Error(method + "_failed");
  return d.result;
}

export async function runMonitor(env, limit = 12) {
  const { results } = await env.DB.prepare(
    `SELECT c.telegram_chat_id AS id, c.username, m.member_count AS previous FROM channels c
       LEFT JOIN public_monitor m ON m.telegram_chat_id = c.telegram_chat_id
      WHERE c.connected_at IS NULL AND c.username IS NOT NULL AND COALESCE(m.enabled, 1) = 1
      ORDER BY m.last_checked_at LIMIT ?`).bind(limit).all();
  let lookups = 5, checked = 0;
  for (const c of results) {
    let count = null, page = { forwards: [], posts: 0, avgViews: null, lastPostAt: null, sources: [] }, status = "ok";
    try { count = await api(env, "getChatMemberCount", { chat_id: "@" + c.username }); } catch { status = "count_failed"; }
    try {
      const r = await fetch(`https://t.me/s/${encodeURIComponent(c.username)}`, { signal: AbortSignal.timeout(10000) });
      if (r.ok) page = parsePreview(await r.text());
      if (!page.posts) status = "no_preview";
    } catch { status = "preview_failed"; }
    const change = count != null && c.previous != null ? count - c.previous : null;
    await env.DB.prepare(
      `INSERT INTO public_monitor (telegram_chat_id, member_count, member_change, avg_views, recent_posts, last_post_at, last_checked_at, status)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'), ?)
       ON CONFLICT(telegram_chat_id) DO UPDATE SET member_count = COALESCE(excluded.member_count, member_count), member_change = excluded.member_change,
         avg_views = excluded.avg_views, recent_posts = excluded.recent_posts, last_post_at = excluded.last_post_at, last_checked_at = excluded.last_checked_at, status = excluded.status`
    ).bind(c.id, count, change, page.avgViews, page.posts, page.lastPostAt, status).run();
    await env.DB.prepare(`INSERT OR REPLACE INTO public_monitor_snapshots VALUES (?, date('now'), ?, ?)`).bind(c.id, count, page.avgViews).run();
    for (const f of page.forwards) await env.DB.prepare("INSERT OR IGNORE INTO public_forwards (destination_chat_id, message_id, source_username) VALUES (?, ?, ?)").bind(c.id, f.id, f.source).run();
    checked++;
    for (const name of page.sources) {
      if (!lookups) break;
      if (await env.DB.prepare("SELECT 1 FROM channels WHERE lower(username) = ?").bind(name).first()) continue;
      lookups--;
      try {
        const chat = await api(env, "getChat", { chat_id: "@" + name });
        if (chat.type === "channel") await env.DB.prepare("INSERT OR IGNORE INTO channels (telegram_chat_id, username, title, connected_at) VALUES (?, ?, ?, NULL)").bind(String(chat.id), chat.username ?? name, chat.title ?? name).run();
      } catch {}
    }
  }
  return { checked };
}

const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function monitorApi(request, env, user) {
  const url = new URL(request.url);
  if (request.method === "GET" && url.pathname === "/api/monitor/sources") {
    const { results } = await env.DB.prepare(
      `SELECT d.username AS destination, d.title, f.source_username AS source, COUNT(*) AS total
         FROM public_forwards f JOIN channels d ON d.telegram_chat_id = f.destination_chat_id
        GROUP BY f.destination_chat_id, f.source_username ORDER BY d.username, total DESC LIMIT 500`).all();
    return reply({ ok: true, sources: results });
  }
  if (request.method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT c.telegram_chat_id AS id, c.username, c.title, COALESCE(m.enabled, 1) AS enabled, m.member_count, m.member_change, m.avg_views, m.recent_posts, m.last_post_at, m.last_checked_at, m.status
         FROM channels c LEFT JOIN public_monitor m ON m.telegram_chat_id = c.telegram_chat_id
        WHERE c.connected_at IS NULL AND c.username IS NOT NULL ORDER BY m.member_count DESC LIMIT 200`).all();
    return reply({ ok: true, channels: results });
  }
  const origin = request.headers.get("Origin");
  if (request.method !== "POST" || (origin && origin !== url.origin) || user.role === "viewer") return reply({ ok: false, error: "forbidden" }, 403);
  if (url.pathname === "/api/monitor/run") return reply({ ok: true, ...(await runMonitor(env)) });
  const { chat_id, enabled } = await request.json().catch(() => ({}));
  if (!/^-?\d+$/.test(String(chat_id))) return reply({ ok: false, error: "invalid_chat_id" }, 400);
  await env.DB.prepare("INSERT INTO public_monitor (telegram_chat_id, enabled) VALUES (?, ?) ON CONFLICT(telegram_chat_id) DO UPDATE SET enabled = excluded.enabled").bind(String(chat_id), enabled ? 1 : 0).run();
  return reply({ ok: true });
}

export const monitorTag = String.raw`<script>(()=>{
const fa=(()=>{try{return localStorage.getItem('lang')==='fa'}catch(e){return false}})(),t=(en,f)=>fa?f:en;
const p=document.createElement('div');p.className='panel';
p.innerHTML='<div class="panel-head"><h3>'+t('PUBLIC CHANNEL MONITOR','پایش کانال‌های عمومی')+'</h3><button class="profile" id="monitor-run">'+t('CHECK NOW','بررسی الان')+'</button></div><div class="list" id="public-monitor"></div>';
document.querySelector('.side').appendChild(p);blocks.push(p);VIEWS.Discovery.push('public-monitor');
const n=v=>v==null?'—':Number(v).toLocaleString();
async function show(){
const d=await fetch('/api/monitor').then(r=>r.json());
$('public-monitor').innerHTML=(d.channels||[]).map(c=>'<div class="item"><div class="item-main"><strong>'+escapeHtml(c.title||c.username)+'</strong><small>@'+escapeHtml(c.username)+' · '+t('members ','اعضا ')+n(c.member_count)+(c.member_change?' ('+(c.member_change>0?'+':'')+n(c.member_change)+')':'')+' · '+t('avg views ','میانگین بازدید ')+n(c.avg_views)+' · '+t('posts in preview ','پست در پیش‌نمایش ')+n(c.recent_posts)+'</small><small>'+escapeHtml(c.last_checked_at?c.last_checked_at+' UTC · '+c.status:t('Not checked yet','هنوز بررسی نشده'))+'</small></div><button class="profile" data-monitor="'+escapeHtml(c.id)+'" data-on="'+c.enabled+'">'+(c.enabled?t('STOP','توقف'):t('START','شروع'))+'</button></div>').join('')||'<div class="empty">'+t('No discovered channels with a public username yet.','هنوز کانال کشف‌شده‌ای با نام کاربری عمومی نیست.')+'</div>';
}
const post=(u,b)=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b||{})}).then(r=>r.json()).then(d=>{if(!d.ok)toast(d.error);sources();return show()});
p.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;b.disabled=true;(b.dataset.monitor?post('/api/monitor',{chat_id:b.dataset.monitor,enabled:b.dataset.on!=='1'}):post('/api/monitor/run')).finally(()=>b.disabled=false)});
const foot=document.querySelector('.shell>.foot');if(foot)foot.lastChild.textContent=' '+t('The graph shows only forwards your bot received. Public discovered channels are checked for member counts and views; private ones are not.','گراف فقط فورواردهای دریافتی ربات را نشان می‌دهد. اعضا و بازدید کانال‌های کشف‌شده عمومی بررسی می‌شود، کانال‌های خصوصی نه.');
const q=document.createElement('div');q.className='panel';q.setAttribute('data-wide','');
q.innerHTML='<div class="panel-head"><h3>'+t('FORWARD SOURCES OF MONITORED CHANNELS','منابع فوروارد کانال‌های پایش‌شده')+'</h3><span>'+t('From public previews','از پیش‌نمایش عمومی')+'</span></div><div class="list" id="public-sources"></div>';
document.querySelector('.side').appendChild(q);blocks.push(q);VIEWS.Network.push('public-sources');
const link=u=>'<a href="https://t.me/'+encodeURIComponent(u)+'" target="_blank" rel="noopener noreferrer" style="color:var(--cyan)" dir="ltr">@'+escapeHtml(u)+'</a>';
async function sources(){
const d=await fetch('/api/monitor/sources').then(r=>r.json());
$('public-sources').innerHTML=(d.sources||[]).map(x=>'<div class="item"><div class="item-main"><strong>'+escapeHtml(x.title||x.destination)+' '+link(x.destination)+'</strong><small>'+t('forwards from ','فوروارد از ')+link(x.source)+'</small></div><span class="count">'+n(x.total)+'</span></div>').join('')||'<div class="empty">'+t('No forwards seen in public previews yet.','هنوز فورواردی در پیش‌نمایش‌های عمومی دیده نشده.')+'</div>';
}
addEventListener('hashchange',sources);
route();show();sources();
})();</script>`;
