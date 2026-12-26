export const dashboard = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#090b0f">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Oxanium:wght@600;800&family=Inter:wght@400;600&display=swap">
<title>North Channel Growth</title>
<style>
:root{color-scheme:dark;--bg:#090b0f;--panel:#11151c;--panel2:#151b24;--line:#252d39;--muted:#8793a3;--text:#edf2f7;--accent:#39ff88;--cyan:#3ee6ff;--orange:#f0b36d}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 75% -15%,#1d2b2b 0,transparent 42%),var(--bg);color:var(--text);font:14px/1.5 Inter,ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif}
button,input,select{font:inherit}button{cursor:pointer}.shell{max-width:1440px;margin:auto;padding:28px 30px 42px}.top{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:22px;gap:20px}.brand{display:flex;align-items:center;gap:13px}.mark{width:38px;height:38px;border:1px solid #536a3e;border-radius:11px;display:grid;place-items:center;color:var(--accent);font-weight:800;font-size:19px;background:#141d13}.brand h1{font-size:17px;letter-spacing:.11em;margin:0;font-weight:750}.brand p{margin:2px 0 0;color:var(--muted);font-size:11px;letter-spacing:.12em;text-transform:uppercase}.status{display:flex;align-items:center;gap:8px;color:#b5c2ce;font-size:12px}.dot{width:7px;height:7px;background:var(--accent);border-radius:50%;box-shadow:0 0 12px #39ff8880}.intro{display:flex;justify-content:space-between;align-items:end;gap:24px;padding:30px 0 24px}.eyebrow{font-size:10px;letter-spacing:.2em;color:var(--accent);text-transform:uppercase;font-weight:700}.intro h2{font-size:clamp(25px,4vw,36px);line-height:1.12;letter-spacing:-.04em;margin:9px 0 8px}.intro p{margin:0;color:var(--muted);max-width:650px}.controls{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.field{background:var(--panel);border:1px solid var(--line);color:var(--text);border-radius:9px;padding:10px 12px;min-width:190px;outline:none}.field:focus{border-color:#718d4b}.btn{border:1px solid #536b3d;background:var(--accent);color:#10150c;border-radius:9px;padding:10px 15px;font-weight:750}.btn.secondary{background:var(--panel);border-color:var(--line);color:var(--text)}.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:4px 0 16px}.metric,.panel{background:linear-gradient(145deg,#141a22,#0f1319);border:1px solid var(--line);border-radius:13px}.metric{padding:16px 18px}.metric label{display:block;color:var(--muted);font-size:11px;letter-spacing:.08em;text-transform:uppercase}.metric strong{display:block;font-size:27px;letter-spacing:-.04em;margin-top:7px;font-weight:680}.metric small{color:var(--muted);font-size:11px}.layout{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(300px,.8fr);gap:14px}.panel-head{padding:17px 19px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:12px}.panel-head h3{margin:0;font-size:13px;letter-spacing:.04em}.panel-head span{font-size:11px;color:var(--muted)}.graph-wrap{position:relative;min-height:470px;height:min(60vh,650px);background-image:radial-gradient(#303b48 1px,transparent 1px);background-size:22px 22px}.graph-wrap canvas{width:100%;height:100%;display:block}.graph-empty{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:35px;color:var(--muted)}.graph-empty strong{display:block;color:var(--text);font-size:15px;margin-bottom:7px}.side{display:flex;flex-direction:column;gap:14px}.side .panel{min-height:0}.list{padding:6px 16px 12px;max-height:300px;overflow:auto}.item{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 2px;border-bottom:1px solid #222a34}.item:last-child{border:0}.item-main{min-width:0}.item-main strong{display:block;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.item-main small{display:block;color:var(--muted);font-size:10px;margin-top:3px}.count{color:var(--accent);font-variant-numeric:tabular-nums;font-weight:700}.explore{border:1px solid #536b3d;background:#182116;color:var(--accent);border-radius:7px;padding:5px 8px;font-size:9px;font-weight:800;letter-spacing:.06em}.item-actions{display:flex;align-items:center;gap:8px;flex-shrink:0}.item[data-cluster-row]{flex-wrap:wrap}.cluster-trace{width:100%;flex-basis:100%}.profile{border:1px solid var(--line);background:#202a32;color:var(--text);border-radius:7px;padding:5px 8px;font-size:9px;font-weight:800;letter-spacing:.06em}.profile-panel{margin:0 0 18px}.profile-head{display:flex;justify-content:space-between;align-items:center;gap:12px}.profile-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:14px}.profile-stat{background:var(--panel2);border:1px solid var(--line);border-radius:8px;padding:12px}.profile-stat small{display:block;color:var(--muted);font-size:10px}.profile-stat strong{display:block;font-size:22px;margin-top:3px}.profile-columns{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:0 14px 14px}.profile-columns h4{font-size:10px;letter-spacing:.12em;color:var(--muted);margin:8px 0}.profile-close{background:transparent;color:var(--muted);border:1px solid var(--line);border-radius:7px;padding:6px 10px}@media(max-width:600px){.profile-grid{grid-template-columns:repeat(2,1fr)}.profile-columns{grid-template-columns:1fr}}.empty{color:var(--muted);padding:20px 4px;font-size:12px}.foot{margin-top:16px;padding:13px 15px;border:1px solid #3b3426;background:#17150f;border-radius:10px;color:#c5b99f;font-size:11px}.foot b{color:var(--orange)}.loading{opacity:.55;pointer-events:none}.tag{border:1px solid var(--line);border-radius:30px;padding:4px 8px;color:var(--muted);font-size:10px}
@media(max-width:900px){.layout{grid-template-columns:1fr}.side{display:grid;grid-template-columns:1fr 1fr}.graph-wrap{height:470px}.intro{align-items:start;flex-direction:column}.controls{width:100%}.field{flex:1}}
@media(max-width:600px){.shell{padding:18px 14px 28px}.metrics{grid-template-columns:repeat(2,1fr)}.metric{padding:13px}.metric strong{font-size:23px}.side{grid-template-columns:1fr}.top{align-items:flex-start}.status{font-size:10px}.graph-wrap{height:390px;min-height:390px}}

:root{--bg:#100e19;--panel:#181623;--panel2:#211e30;--line:#2e2a42;--muted:#8f88ab;--text:#c3bdda;--accent:#fa1e4e;--ink:#14060a;--cyan:#3ee6ff;--violet:#9b6bff;--head:Oxanium,"Chakra Petch",system-ui,sans-serif}
html[data-accent=green]{--accent:#39ff88;--ink:#04140a}html[data-accent=cyan]{--accent:#3ee6ff;--ink:#031318}html[data-accent=violet]{--accent:#9b6bff;--ink:#0d0620}
body{background:radial-gradient(90% 55% at 65% 0,#29263d,transparent 70%),var(--bg);font-family:Inter,system-ui,sans-serif;min-height:100vh}
h2,h3,.brand h1,.metric strong,#nav button,.btn{font-family:var(--head);text-transform:uppercase}
#nav{position:fixed;inset:0 auto 0 0;width:218px;padding:22px 12px;background:#14121f;border-right:1px solid var(--line);display:flex;flex-direction:column;gap:3px;overflow:auto;z-index:20}
#nav b{font:800 24px var(--head);color:#fff;padding:0 12px 22px;letter-spacing:.08em}
#nav button{background:none;border:0;color:var(--muted);text-align:left;padding:11px 12px;font-weight:600;font-size:13px}
#nav button:hover{color:#fff;background:var(--panel2)}
#nav button[aria-current=page]{background:var(--accent);color:var(--ink);clip-path:polygon(0 0,100% 0,100% 70%,92% 100%,0 100%)}
#nav .out{margin-top:auto}#nav .out~.out{margin-top:0}
:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}
.shell{margin:0 0 0 218px;max-width:1500px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-content:start}
.shell>*{grid-column:1/-1;margin:0}.shell>.layout,.side{display:contents}
.side>.panel,.layout>.panel{min-width:0}.panel[data-wide]{grid-column:1/-1}
[data-off],[hidden]{display:none!important}
.top{border:0}.brand .mark{display:none}
.intro{position:relative;display:block;text-align:center;padding:56px 0 64px}
.intro h2{font-size:clamp(34px,6vw,72px);font-weight:800;color:var(--accent);letter-spacing:.01em;margin:0 0 18px;line-height:1.05}
.intro p{font-size:18px;margin:0 auto 26px;color:var(--text)}.intro .eyebrow{display:none}
.intro .controls{justify-content:center}.intro .btn{padding:17px 34px;font-size:15px}
.intro::before,.intro::after{content:"";position:absolute;width:13%;height:46%;border:solid var(--accent);opacity:.3;pointer-events:none}
.intro::before{left:0;top:6%;border-width:0 0 1px 1px;transform:skewY(40deg)}
.intro::after{right:0;bottom:6%;border-width:1px 1px 0 0;transform:skewY(40deg)}
.shell[data-view]:not([data-view=Overview]) .intro{text-align:left;padding:24px 0}
.shell:not([data-view=Overview]) .intro p,.shell:not([data-view=Overview]) .controls,.shell:not([data-view=Overview]) .intro::before,.shell:not([data-view=Overview]) .intro::after{display:none}
.shell:not([data-view=Overview]) .intro h2{color:var(--text);font-size:clamp(30px,5vw,54px)}
.shell[data-view=Network] .controls{display:flex;justify-content:flex-start;margin-top:14px}
.metric,.panel{background:rgba(24,22,35,.86);border:1px solid var(--line);border-radius:0}
.panel{clip-path:polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,0 100%)}
.panel-head{border-bottom-color:var(--line)}.panel-head h3{font-size:15px;color:#fff;border-left:3px solid var(--accent);padding-left:10px}
.metric{border-bottom:3px solid var(--accent)}.metric strong{font-size:40px;color:#fff}
.btn,.field,.profile,.explore{border-radius:0}
.btn{background:var(--accent);border-color:var(--accent);color:var(--ink);transition:box-shadow .2s,filter .2s}.btn:hover{box-shadow:0 0 28px color-mix(in srgb,var(--accent) 55%,transparent);filter:brightness(1.1)}
.field:focus{border-color:var(--accent)}textarea.field,input.field{width:100%;margin-bottom:6px}
.profile:hover,.explore:hover{border-color:var(--accent)}.explore{background:none;color:var(--accent);border-color:var(--accent)}
.foot{border-radius:0;background:none;border-color:var(--line);color:var(--muted)}.foot b{color:var(--accent)}
.list{max-height:520px}.item{flex-wrap:wrap}.item-main{flex:1 1 220px}.item-main strong,.item-main small{white-space:normal;overflow-wrap:anywhere}.item-actions{flex-wrap:wrap}
.empty{text-align:center;padding:34px 12px;border:1px dashed var(--line);margin:10px 0}
.busy .list:empty,.busy .list>.empty{color:transparent;min-height:90px;border:0;background:linear-gradient(90deg,var(--panel),var(--panel2),var(--panel)) 0/200% 100%;animation:sh 1.1s linear infinite}
@keyframes sh{to{background-position:-200% 0}}
.spark{display:flex;align-items:flex-end;gap:2px;height:46px;margin-top:8px}.spark i{flex:1;max-width:14px;background:linear-gradient(var(--accent),var(--violet))}
#toast{position:fixed;right:16px;bottom:16px;max-width:340px;padding:12px 16px;background:var(--panel2);border-left:4px solid var(--accent);z-index:40}
@media(max-width:900px){.shell{grid-template-columns:1fr;margin:0}#nav{inset:auto 0 0 0;width:auto;flex-direction:row;padding:6px;border:0;border-top:1px solid var(--line)}#nav b{display:none}#nav button{white-space:nowrap}#nav .out{margin:0}body{padding-bottom:70px}#toast{bottom:76px}.intro{padding:32px 0}.intro::before,.intro::after{display:none}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important;scroll-behavior:auto!important}}
</style>
</head>
<body>
<nav id="nav" aria-label="Main"><b>NORTH</b></nav><div id="toast" role="status" hidden></div>
<div class="shell">
<header class="top">
 <div class="brand"><div class="mark">N</div><div><h1>NORTH / CHANNEL GROWTH</h1><p>Telegram forward intelligence</p></div></div>
 <div class="status"><i class="dot"></i><span>DATA SERVICE CONNECTED</span><span class="tag">MVP / 01</span></div>
</header>
<section class="intro">
 <div><div class="eyebrow">Channel network explorer</div><h2>See how content moves.</h2><p>Map observable channel-to-channel forwards, trace source channels, and explore how posts propagate across the connected network.</p></div>
 <div class="controls"><input id="root" class="field" aria-label="Root channel ID" placeholder="Telegram channel ID"><select id="depth" class="field" aria-label="Network depth"><option value="1">1 hop</option><option value="2" selected>2 hops</option><option value="3">3 hops</option></select><button id="refresh" class="btn">Refresh network ↗</button></div>
</section>
<section class="panel profile-panel" id="channel-profile" hidden>
 <div class="panel-head profile-head"><div><h3 id="profile-title">CHANNEL INTELLIGENCE</h3><span id="profile-subtitle">Channel profile</span></div><select id="profile-days" class="field" style="min-width:100px;padding:6px 8px"><option value="7">7 days</option><option value="30" selected>30 days</option><option value="90">90 days</option></select><button class="profile-close" id="profile-close">CLOSE</button></div>
 <div class="profile-grid">
  <div class="profile-stat"><small>OUTBOUND FORWARDS</small><strong id="profile-out-forwards">—</strong></div>
  <div class="profile-stat"><small>INBOUND FORWARDS</small><strong id="profile-in-forwards">—</strong></div>
  <div class="profile-stat"><small>OUTBOUND CHANNELS</small><strong id="profile-out-links">—</strong></div>
  <div class="profile-stat"><small>INBOUND CHANNELS</small><strong id="profile-in-links">—</strong></div>
 </div>
 <div style="padding:0 14px 14px"><h4 style="font-size:10px;letter-spacing:.12em;color:var(--muted)">DAILY FORWARD ACTIVITY · UTC</h4><div class="list" id="profile-activity"><div class="empty">Activity history will appear here.</div></div></div>
 <div class="profile-columns">
  <div><h4>TOP DESTINATIONS</h4><div class="list" id="profile-destinations"></div><h4>TOP SOURCE CHANNELS</h4><div class="list" id="profile-sources"></div></div>
  <div><h4>MOST PROPAGATED POSTS</h4><div class="list" id="profile-posts"></div><h4>RECENT FORWARD ACTIVITY</h4><div class="list" id="profile-recent"></div></div>
 </div>
</section>
<section class="metrics">
 <div class="metric"><label>Connected channels</label><strong id="channels">—</strong><small>Channels receiving bot updates</small></div>
 <div class="metric"><label>Discovered channels</label><strong id="discovered">—</strong><small>Seen as forward sources</small></div>
 <div class="metric"><label>Observed forwards</label><strong id="forwards">—</strong><small>Unique forwarded posts</small></div>
 <div class="metric"><label>Network connections</label><strong id="edges">—</strong><small>Directed channel pairs</small></div>
</section>
<section class="layout">
 <div class="panel">
  <div class="panel-head"><h3>FORWARD NETWORK</h3><span id="graph-label">Starting channel · 2 hops</span></div>
  <div class="graph-wrap"><canvas id="graph"></canvas><div class="graph-empty" id="graph-empty"><div><strong>Waiting for network data</strong>Once forwards are observed, channel connections will appear here.</div></div></div>
 </div>
 <div class="side">
  <div class="panel"><div class="panel-head"><h3>LIFESTYLE DISCOVERY</h3><select id="discovery-category" class="field" style="min-width:145px;padding:6px 8px"><option value="">All discovered</option><option value="lifestyle_scope">Lifestyle channels</option><option value="lifestyle">Lifestyle</option><option value="personal-daily">Personal daily</option><option value="fashion-beauty">Fashion &amp; beauty</option><option value="music-entertainment">Music &amp; entertainment</option><option value="local-community">Local community</option><option value="other">Other</option><option value="unclassified">Needs review</option></select></div><form id="discovery-lookup" style="display:flex;gap:8px;padding:12px 14px;border-bottom:1px solid var(--line)"><input id="discovery-username" class="field" aria-label="Public Telegram channel username" placeholder="@public_channel or t.me link" maxlength="80" style="flex:1;min-width:0;margin:0"><button class="profile" type="submit" id="discovery-lookup-submit">LOOK UP</button></form><div class="foot">Manual lookup checks one public username. Automatic crawling searches public directory indexes across multiple lifestyle-related topics each day; results are candidates, not a complete Telegram census.</div><div style="display:flex;gap:8px;padding:12px 14px;flex-wrap:wrap"><input id="discovery-queries" class="field" aria-label="Discovery search topics" placeholder="Optional topics, comma-separated (default: lifestyle, fashion, beauty…)" style="flex:1;min-width:220px;margin:0"><button class="profile" type="button" id="discovery-crawl">CRAWL DIRECTORY</button></div><div id="discovery-crawl-status" class="foot" style="margin:0 14px 8px">Automatic public-directory crawl runs daily at 03:15 UTC.</div><div class="list" id="discovery"><div class="empty">No discovered channels waiting for review.</div></div></div>\n  <div class="panel"><div class="panel-head"><h3>TOP CONNECTIONS</h3><span>By observed forwards</span></div><div class="list" id="connections"><div class="empty">No connections recorded yet.</div></div></div>
  <div class="panel"><div class="panel-head"><h3>NETWORK ROLES</h3><span>Two-sided connectors and hubs</span></div><div class="list" id="network-insights"><div class="empty">Network role rankings will appear when enough observed links exist.</div></div><div class="foot">Bridge score = inbound partner count × outbound partner count. This is a structural proxy, not audience reach or formal betweenness centrality.</div></div>
  <div class="panel"><div class="panel-head"><h3>GROWTH OPPORTUNITIES</h3><span>Shared network context · review suggestions</span></div><div class="list" id="growth-opportunities"><div class="empty">Potential channel collaborations will appear when classified channels share observed network neighbors.</div></div><div class="foot">A shared neighbor is a structural clue only. It does not establish audience overlap, collaboration intent, or causal forwarding.</div></div>
  <div class="panel"><div class="panel-head"><h3>GROWTH ACTION PLAN</h3><span>Prioritized operator workflow</span></div><div class="list" id="growth-actions"><div class="empty">Action recommendations will appear from observed network data.</div></div><div class="foot">Priorities are review heuristics, not growth predictions. Confirm channel permission explicitly before connecting the bot or collecting channel posts.</div></div>
  <div class="panel"><div class="panel-head"><h3>GROWTH CAMPAIGN MANAGER</h3><span>Manual execution tracking</span></div><div style="display:flex;gap:8px;align-items:center;padding:12px 14px;flex-wrap:wrap"><select id="campaign-filter" class="field" style="min-width:145px;padding:8px"><option value="">All statuses</option><option value="planned">Planned</option><option value="in_progress">In progress</option><option value="blocked">Blocked</option><option value="completed">Completed</option><option value="archived">Archived</option></select><button id="campaign-refresh" class="btn">REFRESH</button></div><div class="list" id="campaign-actions"><div class="empty">Save an item from Growth Action Plan to track it here.</div></div><div class="foot">Actions are saved per workspace. Update status, notes and outcomes manually. No outreach or channel changes are automated.</div></div>
  <div class="panel"><div class="panel-head"><h3>REAL GROWTH MEASUREMENTS</h3><span>Telegram member-count snapshots</span></div><div style="display:flex;gap:8px;padding:12px 14px;align-items:center;flex-wrap:wrap"><select id="growth-measure-days" class="field" style="min-width:100px"><option value="30">30 days</option><option value="90" selected>90 days</option><option value="180">180 days</option><option value="365">365 days</option></select><select id="growth-measure-window" class="field" style="min-width:120px" aria-label="Campaign measurement window"><option value="7" selected>7-day window</option><option value="14">14-day window</option><option value="30">30-day window</option></select><button id="growth-measure-refresh" class="btn">REFRESH</button><button id="growth-measure-collect" class="btn">COLLECT NOW</button></div><div id="growth-measurements" class="list"><div class="empty">Daily member-count measurements will appear here after the first collection.</div></div><div class="foot">Automatic daily collection at 03:15 UTC. Only connected channels with recorded permission_received consent are included. Historical counts are not backfilled.</div></div>
  <div class="panel"><div class="panel-head"><h3>GROWTH PERFORMANCE INTELLIGENCE</h3><span>Execution metrics · workspace scoped</span></div><div id="campaign-performance" class="list"><div class="empty">Campaign execution metrics will appear here.</div></div><div class="foot">Completion and blocked rates measure workflow progress only. They are not evidence of follower growth, reach, audience response, or causal campaign impact.</div></div>
  <div class="panel"><div class="panel-head"><h3>CHANNEL REGISTRY</h3><span>Connected + discovered</span></div><div class="list" id="registry"><div class="empty">No channels registered yet.</div></div></div><div class="panel"><div class="panel-head"><h3>MOST PROPAGATED POSTS</h3><span>Distinct destination channels</span></div><div class="list" id="spread"><div class="empty">No propagation data yet.</div></div></div>
 </div>
</section>
<section class="layout" style="margin-top:14px">
 <div class="panel">
  <div class="panel-head"><h3>REPEATED CONTENT ACROSS CHANNELS</h3><select id="cluster-days" class="field" style="min-width:100px;padding:6px 8px"><option value="7">7 days</option><option value="30" selected>30 days</option><option value="90">90 days</option></select></div>
  <div class="list" id="content-clusters"><div class="empty">Exact text matches across different source channels will appear here as new forwards are observed.</div></div>
 </div>
 <div class="panel">
  <div class="panel-head"><h3>CHANNEL PERFORMANCE COMPARISON</h3><span>Up to 10 numeric chat IDs</span></div>
  <div style="display:flex;gap:8px;padding:14px;flex-wrap:wrap"><input id="compare-channels" class="field" style="flex:1;min-width:180px" placeholder="-100123..., -100456..." aria-label="Comma-separated channel IDs"><select id="compare-days" class="field" style="min-width:95px"><option value="7">7 days</option><option value="30" selected>30 days</option><option value="90">90 days</option></select><button id="compare-run" class="btn">COMPARE</button></div>
  <div class="list" id="compare-results"><div class="empty">Enter channel IDs from the registry to compare observed inbound and outbound activity.</div></div>
 </div>
</section>
<div class="panel" data-wide><div class="panel-head"><h3>AUDIT LOG</h3><span>Latest 50 events, UTC</span></div><div class="list" id="audit-log"></div></div>
<div class="panel" data-wide><div class="panel-head"><h3>WORKSPACE &amp; ACCOUNT</h3><span id="account"></span></div><div class="list" id="workspace-info"></div></div>
<div class="foot"><b>Coverage note:</b> This graph reflects only channel-origin forwards received by the bot in channels where it has access. A missing edge does not mean a forward never happened. Discovered channels are not monitored automatically.</div>
</div>
<script>
const $=id=>document.getElementById(id);
let graphData=null,resizeObserver,activeProfileId=null;
function name(n){return n.title|| (n.username?'@'+n.username:n.id)}
function short(s){return s.length>22?s.slice(0,19)+'…':s}
function setMetric(id,v){$(id).textContent=Number(v||0).toLocaleString()}
let currentGrowthActions=[];
async function load(){
 const depth=$('depth').value;
 let root=$('root').value.trim();
 if(!root){
  const list=(await fetch('/api/channels').then(r=>r.json())).channels||[];
  root=list.length?String(list[0].telegram_chat_id):'0';
  if(list.length)$('root').value=root;
 }
 if(!/^-?\\d+$/.test(root)){toast('Enter a numeric Telegram channel ID.');return}
 $('refresh').classList.add('loading');document.body.classList.add('busy');$('graph-label').textContent='Loading network…';
 try{
  const [network,overview,channels,spread,discovery,clusters,insights,opportunities,growthActions]=await Promise.all([
   fetch('/api/network?root='+encodeURIComponent(root)+'&depth='+depth).then(r=>r.json()),
   fetch('/api/overview').then(r=>r.json()),
   fetch('/api/channels').then(r=>r.json()),
   fetch('/api/propagation?channel='+encodeURIComponent(root)+'&days=30&limit=10').then(r=>r.json()),
   fetch('/api/discovery?limit=50'+($('discovery-category').value?'&category='+encodeURIComponent($('discovery-category').value):'')).then(r=>r.json()),
   fetch('/api/content-clusters?days='+$('cluster-days').value+'&limit=20').then(r=>r.json()),
   fetch('/api/network-insights?category=lifestyle_scope&limit=12').then(r=>r.json()),
   fetch('/api/growth-opportunities?category=lifestyle_scope&limit=15').then(r=>r.json()),
   fetch('/api/growth-actions?limit=20').then(r=>r.json())
  ]);
  if(!network.ok||!overview.ok||!channels.ok)throw new Error('API response error');
  graphData=network;
  setMetric('channels',overview.connected_channels);
  setMetric('discovered',overview.discovered_channels);
  setMetric('forwards',overview.observed_forwards);
  setMetric('edges',overview.network_connections);
  $('graph-label').textContent=name(network.nodes.find(n=>n.id===root)||{id:root})+' · '+depth+' hops';
  renderConnections(network.edges);
  renderNetworkInsights(insights.rankings||[]);
  renderGrowthOpportunities(opportunities.opportunities||[]);
  currentGrowthActions=growthActions.actions||[];\n  renderGrowthActions(currentGrowthActions);
  await loadCampaignActions();
  await loadCampaignPerformance();
  await loadGrowthMeasurements();
  renderRegistry(channels.channels);
  renderSpread(spread.posts||[]);
  renderDiscovery(discovery.candidates||[],discovery.public_candidates||[]);
  if(discovery.last_crawl){const run=discovery.last_crawl;$('discovery-crawl-status').textContent='Last crawl: '+run.status+' · '+Number(run.query_count||0)+' topics · '+Number(run.candidates_seen||0).toLocaleString()+' listing matches · '+(run.completed_at||run.started_at)}
  renderContentClusters(clusters.clusters||[]);
  drawGraph();
 }catch(e){$('graph-label').textContent='Unable to load network';console.error(e)}
 finally{$('refresh').classList.remove('loading');document.body.classList.remove('busy')}
}
async function openChannelProfile(chatId){
 activeProfileId=chatId;
 const panel=$('channel-profile');
 panel.hidden=false;
 $('profile-title').textContent='CHANNEL INTELLIGENCE';
 $('profile-subtitle').textContent='Loading channel metrics…';
 panel.scrollIntoView({behavior:'smooth',block:'start'});
 try{
  const response=await fetch('/api/channel?chat_id='+encodeURIComponent(chatId)).then(r=>r.json());
  if(!response.ok)throw new Error(response.error||'Profile unavailable');
  const c=response.channel,m=response.metrics;
  $('profile-title').textContent=c.title||(c.username?'@'+c.username:c.telegram_chat_id);
  $('profile-subtitle').textContent=c.telegram_chat_id+' · '+(c.connected_at?'CONNECTED':'DISCOVERED');
  setMetric('profile-out-forwards',m.outbound_forwards);
  setMetric('profile-in-forwards',m.inbound_forwards);
  setMetric('profile-out-links',m.outbound_connections);
  setMetric('profile-in-links',m.inbound_connections);
  const renderList=(id,items,formatter)=>{$(id).innerHTML=items.length?items.map(formatter).join(''):'<div class="empty">No observed data yet.</div>'};
  renderList('profile-destinations',response.top_destinations,x=>'<div class="item"><div class="item-main"><strong>'+escapeHtml(x.title||(x.username?'@'+x.username:x.chat_id))+'</strong><small>'+escapeHtml(x.chat_id)+'</small></div><span class="count">'+Number(x.forward_count).toLocaleString()+'</span></div>');
  renderList('profile-sources',response.top_sources,x=>'<div class="item"><div class="item-main"><strong>'+escapeHtml(x.title||(x.username?'@'+x.username:x.chat_id))+'</strong><small>'+escapeHtml(x.chat_id)+'</small></div><span class="count">'+Number(x.forward_count).toLocaleString()+'</span></div>');
  renderList('profile-posts',response.propagated_posts,x=>'<div class="item"><div class="item-main"><strong>Source post #'+Number(x.source_message_id)+'</strong><small>'+escapeHtml(x.first_observed_at||'')+' → '+escapeHtml(x.last_observed_at||'')+'</small></div><span class="count">'+Number(x.destination_count).toLocaleString()+' ch.</span></div>');
  renderList('profile-recent',response.recent_forwards,x=>'<div class="item"><div class="item-main"><strong>'+escapeHtml(x.source_title||x.source_username||x.source_chat_id)+' → '+escapeHtml(x.destination_title||x.destination_username||x.destination_chat_id)+'</strong><small>'+escapeHtml(x.observed_at||'')+'</small></div></div>');
  await loadProfileActivity();
 }catch(e){$('profile-subtitle').textContent='Unable to load profile details';console.error(e)}
}
async function loadProfileActivity(){
 if(!activeProfileId)return;
 const days=$('profile-days').value;
 const result=await fetch('/api/activity?channel='+encodeURIComponent(activeProfileId)+'&days='+days).then(r=>r.json());
 const rows=result.daily||[],max=Math.max(1,...rows.map(x=>Number(x.forward_count)));
 $('profile-activity').innerHTML=rows.length?rows.map(x=>{
  const count=Number(x.forward_count),width=Math.max(2,Math.round(count/max*100));
  return '<div class="item"><div class="item-main" style="flex:1"><strong>'+escapeHtml(x.day)+'</strong><div style="height:6px;background:#202a32;border-radius:8px;margin-top:6px;overflow:hidden"><div style="height:100%;width:'+width+'%;background:var(--accent);border-radius:8px"></div></div><small>'+Number(x.distinct_posts).toLocaleString()+' source posts · '+Number(x.destination_channels).toLocaleString()+' destination channels</small></div><span class="count">'+count.toLocaleString()+'</span></div>';
 }).join(''):'<div class="empty">No forward activity in this time window.</div>';
}
$('profile-days').addEventListener('change',loadProfileActivity);
$('profile-close').addEventListener('click',()=>{$('channel-profile').hidden=true});
function renderNetworkInsights(rows){
 $('network-insights').innerHTML=rows.length?rows.map((r,i)=>{
  const label=name({id:r.chat_id,username:r.username,title:r.title});
  const forwards=Number(r.inbound_forwards)+Number(r.outbound_forwards);
  return '<div class="item"><div class="item-main"><strong>#'+(i+1)+' '+escapeHtml(label)+'</strong><small>'+escapeHtml(r.network_role)+' · '+escapeHtml(r.category||'unclassified')+'</small><small>'+Number(r.inbound_partners).toLocaleString()+' inbound / '+Number(r.outbound_partners).toLocaleString()+' outbound partners · '+forwards.toLocaleString()+' observed forwards</small></div><span class="count">'+Number(r.bridge_score).toLocaleString()+'<small style="display:block">bridge</small></span><button class="profile" data-profile-id="'+escapeHtml(r.chat_id)+'">PROFILE</button></div>';
 }).join(''):'<div class="empty">No classified Lifestyle channels with observed network links yet. Classify candidates in Discovery to include them.</div>';
}
function renderGrowthOpportunities(rows){
 $('growth-opportunities').innerHTML=rows.length?rows.map((r,i)=>{
  const a=name({id:r.channel_a_id,username:r.channel_a_username,title:r.channel_a_title});
  const b=name({id:r.channel_b_id,username:r.channel_b_username,title:r.channel_b_title});
  const shared=String(r.shared_neighbor_ids||'').split(',').filter(Boolean);
  return '<div class="item"><div class="item-main"><strong>#'+(i+1)+' '+escapeHtml(a)+' ↔ '+escapeHtml(b)+'</strong><small>'+escapeHtml(r.channel_a_category)+' · '+escapeHtml(r.channel_b_category)+'</small><small>'+Number(r.shared_neighbor_count).toLocaleString()+' shared network neighbors · '+Number(r.shared_neighbor_forwards).toLocaleString()+' related observed forwards</small><small>Shared node IDs: '+escapeHtml(shared.join(', ')||'—')+'</small></div><span class="count">'+Number(r.opportunity_score).toLocaleString()+'<small style="display:block">score</small></span><div class="item-actions"><button class="profile" data-profile-id="'+escapeHtml(r.channel_a_id)+'">A PROFILE</button><button class="profile" data-profile-id="'+escapeHtml(r.channel_b_id)+'">B PROFILE</button></div></div>';
 }).join(''):'<div class="empty">No qualified pairs yet. Classify more lifestyle candidates and collect additional observed channel-to-channel forwards.</div>';
}
function renderGrowthActions(actions){
 $('growth-actions').innerHTML=actions.length?actions.map((a,i)=>{
  const ids=(a.channel_ids||[]).map(String);
  const links=ids.map((id,j)=>'<button class="profile" data-profile-id="'+escapeHtml(id)+'">PROFILE '+(j+1)+'</button>').join('');
  return '<div class="item"><div class="item-main"><strong>#'+(i+1)+' '+escapeHtml(a.title)+'</strong><small>'+escapeHtml(a.channel_label||'Channel review')+' · '+escapeHtml(a.type.replaceAll('_',' '))+'</small><small>'+escapeHtml(a.evidence)+'</small><small>'+escapeHtml(a.recommendation)+'</small></div><span class="count">'+escapeHtml(a.priority)+'</span><div class="item-actions">'+links+'<button class="profile add-campaign" data-action-index="'+i+'">ADD TO CAMPAIGN</button></div></div>';
 }).join(''):'<div class="empty">No actions generated yet. Classify discovered candidates and collect more observed channel forwards.</div>';
}
function spark(points){
 if(points.length<2)return '';
 const v=points.slice(-30).map(p=>p.member_count),lo=Math.min(...v),range=Math.max(...v)-lo||1;
 return '<div class="spark" role="img" aria-label="Member count trend, scaled from '+lo+' to '+(lo+range)+'">'+v.map(n=>'<i style="height:'+(12+Math.round((n-lo)/range*88))+'%" title="'+n+'"></i>').join('')+'</div>';
}
async function loadGrowthMeasurements(){
 const days=$('growth-measure-days').value;
 const windowDays=$('growth-measure-window').value;
 const response=await fetch('/api/growth-measurements?days='+days+'&window_days='+windowDays).then(r=>r.json());
 if(!response.ok)throw new Error(response.error||'Growth measurements unavailable');
 const rows=(response.channels||[]).map(c=>{
  const label=name(c),delta=c.seven_day_change==null?'7d: —':('7d: '+(c.seven_day_change>0?'+':'')+c.seven_day_change.toLocaleString());
  const total=c.total_change==null?'Awaiting second snapshot':('Period: '+(c.total_change>0?'+':'')+c.total_change.toLocaleString()+(c.total_change_pct==null?'':' ('+c.total_change_pct+'%)'));
  const series=(c.snapshots||[]).slice(-8).map(p=>p.member_count.toLocaleString()+' · '+p.sample_date).join(' / ');
  const coverage=c.sample_coverage_pct==null?'coverage: —':('coverage: '+c.sample_coverage_pct+'% · '+c.sample_count+'/'+c.expected_daily_samples+' daily samples · max gap '+c.longest_sample_gap_days+'d');
  return '<div class="item"><div class="item-main"><strong>'+escapeHtml(label)+'</strong><small>'+escapeHtml(c.telegram_chat_id)+' · latest '+(c.latest_count==null?'—':Number(c.latest_count).toLocaleString())+' · '+escapeHtml(c.latest_date||'no sample')+'</small><small>'+escapeHtml(delta)+' · '+escapeHtml(total)+'</small><small>'+escapeHtml(coverage)+'</small><small>'+escapeHtml(series||'No historical samples yet')+'</small>'+spark(c.snapshots||[])+'</div><span class="tag">'+escapeHtml(c.category||'UNCLASSIFIED')+'</span></div>';
 }).join('');
 const campaigns=(response.campaign_actions||[]).filter(a=>a.channel_ids?.length).map(a=>{
  const deltas=(a.measured_channels||[]).map(x=>{
   if(x.measurement_status==='awaiting_baseline')return '#'+x.chat_id+': awaiting baseline';
   if(x.measurement_status==='awaiting_followup')return '#'+x.chat_id+': follow-up due '+x.followup_target_date;
   return '#'+x.chat_id+': '+(x.member_change>0?'+':'')+x.member_change.toLocaleString()+' members ('+x.baseline_date+' → '+x.measured_date+')';
  }).join(' · ');
  return '<div class="item"><div class="item-main"><strong>'+escapeHtml(a.title)+'</strong><small>'+escapeHtml(a.status.toUpperCase())+' · '+escapeHtml(a.created_at)+' · '+escapeHtml(deltas)+'</small></div><span class="tag">'+response.window_days+'D WINDOW</span></div>';
 }).join('');
 $('growth-measurements').innerHTML='<div class="item"><div class="item-main"><strong>ELIGIBLE CHANNELS</strong><small>Connected + permission recorded</small></div><span class="count">'+(response.channels||[]).length+'</span></div>'+(rows||'<div class="empty">No eligible channels. Connect the bot and record permission before collecting.</div>')+'<div class="item"><div class="item-main"><strong>CAMPAIGN PRE / POST OBSERVATIONS</strong><small>Descriptive member-count changes, not causal attribution</small></div></div>'+(campaigns||'<div class="empty">No campaign actions linked to channel IDs yet.</div>');
}
async function loadCampaignPerformance(){
 const response=await fetch('/api/campaign-performance').then(r=>r.json());
 if(!response.ok)throw new Error(response.error||'Performance metrics unavailable');
 const s=response.summary||{};
 const metric=(label,value)=>'<div class="item"><div class="item-main"><strong>'+escapeHtml(label)+'</strong><small>Workspace campaign actions</small></div><span class="count">'+escapeHtml(value)+'</span></div>';
 const types=(response.by_type||[]).map(x=>'<div class="item"><div class="item-main"><strong>'+escapeHtml(x.action_type.replaceAll('_',' '))+'</strong><small>'+Number(x.completed||0)+' completed · '+Number(x.blocked||0)+' blocked · '+Number(x.in_progress||0)+' active</small></div><span class="count">'+Number(x.total||0)+'</span></div>').join('');
 const recent=(response.recent_review||[]).map(x=>'<div class="item"><div class="item-main"><strong>'+escapeHtml(x.title)+'</strong><small>'+escapeHtml(x.action_type.replaceAll('_',' '))+' · '+escapeHtml(x.priority)+' · '+escapeHtml(x.status.toUpperCase())+'</small></div><span class="count">'+(x.completed_at?'Completed':'Review')+'</span></div>').join('');
 $('campaign-performance').innerHTML=metric('TOTAL TRACKED',s.total||0)+metric('COMPLETION RATE',Number(s.completion_rate||0).toFixed(1)+'%')+metric('IN PROGRESS',s.in_progress||0)+metric('BLOCKED',s.blocked||0)+metric('PLANNED',s.planned||0)+metric('AVERAGE COMPLETION',s.avg_completion_hours==null?'—':s.avg_completion_hours+' h')+'<div class="item"><div class="item-main"><strong>BY ACTION TYPE</strong><small>Completed and blocked counts</small></div></div>'+(types||'<div class="empty">No campaign actions recorded yet.</div>')+'<div class="item"><div class="item-main"><strong>RECENT REVIEW</strong><small>Latest completed or blocked actions</small></div></div>'+(recent||'<div class="empty">No completed or blocked actions yet.</div>');
}
async function loadCampaignActions(){
 const status=$('campaign-filter').value;
 const response=await fetch('/api/campaign-actions?limit=50'+(status?'&status='+encodeURIComponent(status):'')).then(r=>r.json());
 if(!response.ok)throw new Error(response.error||'Campaign actions unavailable');
 renderCampaignActions(response.actions||[]);
}
function campaignActionKey(a){
 return a.type+':'+(a.channel_ids||[]).map(String).sort().join(':');
}
async function saveCampaignAction(a){
 const response=await fetch('/api/campaign-actions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
  source_action_type:a.type,title:a.title,priority:a.priority,evidence:a.evidence,
  channel_ids:a.channel_ids||[],action_key:campaignActionKey(a)
 })}).then(r=>r.json());
 if(!response.ok)throw new Error(response.error||'Unable to save action');
 await loadCampaignActions();
 await loadCampaignPerformance();
 toast(response.created?'Added to campaign plan.':'This recommendation is already tracked.');
}
function renderCampaignActions(actions){
 $('campaign-actions').innerHTML=actions.length?actions.map(a=>{
  const ids=(a.channel_ids||[]).map(String);
  const links=ids.map((id,i)=>'<button class="profile" data-profile-id="'+escapeHtml(id)+'">PROFILE '+(i+1)+'</button>').join('');
  return '<div class="item"><div class="item-main"><strong>'+escapeHtml(a.title)+'</strong><small>'+escapeHtml(a.priority)+' · '+escapeHtml(a.source_action_type.replaceAll('_',' '))+' · '+escapeHtml(ids.join(', '))+'</small><small>'+escapeHtml(a.evidence||'No evidence note')+'</small><label style="display:block;margin-top:8px;font-size:11px;color:#aab8c3">STATUS<select class="field campaign-status" data-id="'+escapeHtml(a.id)+'" style="display:block;padding:7px;margin:5px 0 8px"><option value="planned" '+(a.status==='planned'?'selected':'')+'>Planned</option><option value="in_progress" '+(a.status==='in_progress'?'selected':'')+'>In progress</option><option value="blocked" '+(a.status==='blocked'?'selected':'')+'>Blocked</option><option value="completed" '+(a.status==='completed'?'selected':'')+'>Completed</option><option value="archived" '+(a.status==='archived'?'selected':'')+'>Archived</option></select></label><textarea class="field campaign-hypothesis" data-id="'+escapeHtml(a.id)+'" rows="2" placeholder="Hypothesis: what change do we expect?">'+escapeHtml(a.hypothesis||'')+'</textarea><input class="field campaign-metric" data-id="'+escapeHtml(a.id)+'" value="'+escapeHtml(a.success_metric||'')+'" placeholder="Success metric (e.g. net members +5%)"><label style="display:block;margin-top:6px;font-size:11px;color:#aab8c3">MEASUREMENT WINDOW<select class="field campaign-window" data-id="'+escapeHtml(a.id)+'" style="display:block;padding:7px;margin:5px 0 8px"><option value="7" '+(Number(a.measurement_window_days||14)===7?'selected':'')+'>7 days</option><option value="14" '+(Number(a.measurement_window_days||14)===14?'selected':'')+'>14 days</option><option value="30" '+(Number(a.measurement_window_days||14)===30?'selected':'')+'>30 days</option></select></label><label style="display:block;margin-top:6px;font-size:11px;color:#aab8c3">OBSERVED OUTCOME<select class="field campaign-outcome-label" data-id="'+escapeHtml(a.id)+'" style="display:block;padding:7px;margin:5px 0 8px"><option value="" '+(!a.outcome_label?'selected':'')+'>Not assessed</option><option value="positive" '+(a.outcome_label==='positive'?'selected':'')+'>Positive</option><option value="neutral" '+(a.outcome_label==='neutral'?'selected':'')+'>Neutral</option><option value="negative" '+(a.outcome_label==='negative'?'selected':'')+'>Negative</option><option value="inconclusive" '+(a.outcome_label==='inconclusive'?'selected':'')+'>Inconclusive</option></select></label><textarea class="field campaign-notes" data-id="'+escapeHtml(a.id)+'" rows="2" placeholder="Operator notes">'+escapeHtml(a.notes||'')+'</textarea><textarea class="field campaign-outcome" data-id="'+escapeHtml(a.id)+'" rows="2" placeholder="Evidence and outcome details">'+escapeHtml(a.outcome||'')+'</textarea><button class="btn campaign-save" data-id="'+escapeHtml(a.id)+'">SAVE EXPERIMENT</button></div><span class="count">'+escapeHtml(a.status.replaceAll('_',' ').toUpperCase())+'</span><div class="item-actions">'+links+'</div></div>';
 }).join(''):'<div class="empty">No campaign actions in this view. Add recommendations from Growth Action Plan.</div>';
}
async function updateCampaignAction(id){
 const status=document.querySelector('.campaign-status[data-id="'+CSS.escape(id)+'"]').value;
 const notes=document.querySelector('.campaign-notes[data-id="'+CSS.escape(id)+'"]').value;
 const outcome=document.querySelector('.campaign-outcome[data-id="'+CSS.escape(id)+'"]').value;
 const hypothesis=document.querySelector('.campaign-hypothesis[data-id="'+CSS.escape(id)+'"]').value;
 const success_metric=document.querySelector('.campaign-metric[data-id="'+CSS.escape(id)+'"]').value;
 const measurement_window_days=Number(document.querySelector('.campaign-window[data-id="'+CSS.escape(id)+'"]').value);
 const outcome_label=document.querySelector('.campaign-outcome-label[data-id="'+CSS.escape(id)+'"]').value;
 const response=await fetch('/api/campaign-actions',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,status,notes,outcome,hypothesis,success_metric,measurement_window_days,outcome_label})}).then(r=>r.json());
 if(!response.ok)throw new Error(response.error||'Unable to update action');
 await loadCampaignActions();
 await loadCampaignPerformance();
}
$('discovery-lookup').addEventListener('submit',async e=>{
 e.preventDefault();
 const button=$('discovery-lookup-submit'),input=$('discovery-username');
 button.disabled=true;button.textContent='LOOKING UP';
 try{
  const response=await fetch('/api/discovery/lookup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:input.value})});
  const data=await response.json();
  if(!response.ok||!data.ok)throw new Error(data.error||'Public channel lookup failed');
  input.value='';
  toast('Public channel added to discovery. Monitoring is not enabled.');
  await load();
 }catch(error){toast(error.message||'Unable to look up this channel')}
 finally{button.disabled=false;button.textContent='LOOK UP'}
});
$('discovery-crawl').addEventListener('click',async()=>{
 const button=$('discovery-crawl'),status=$('discovery-crawl-status');
 const queries=$('discovery-queries').value.split(',').map(value=>value.trim()).filter(Boolean);
 if(queries.length>8){toast('Use up to 8 search topics per run.');return}
 button.disabled=true;button.textContent='CRAWLING…';status.textContent='Searching public directories and saving verified listing metadata…';
 try{
  const response=await fetch('/api/discovery/crawl',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(queries.length?{queries}:{})});
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||'Discovery crawl failed');
  status.textContent='Crawl '+data.status+' · '+data.queries.length+' topics · '+Number(data.candidates_seen).toLocaleString()+' listing matches · '+Number(data.error_count).toLocaleString()+' errors';
  toast('Discovery crawl finished.');await load();
 }catch(error){status.textContent='Crawl failed: '+(error.message||'unknown error');toast(error.message||'Discovery crawl failed')}
 finally{button.disabled=false;button.textContent='CRAWL DIRECTORY'}
});
function renderDiscovery(candidates,publicCandidates=[]){
 const categories=[['unclassified','Needs review'],['lifestyle','Lifestyle'],['personal-daily','Personal daily'],['fashion-beauty','Fashion & beauty'],['music-entertainment','Music & entertainment'],['local-community','Local community'],['other','Other']];
 const observed=candidates.map(c=>{
  const label=name({id:c.telegram_chat_id,username:c.username,title:c.title});
  const detail=Number(c.observed_forwards).toLocaleString()+' forwards · '+Number(c.network_connections).toLocaleString()+' links';
  const options=categories.map(([value,title])=>'<option value="'+value+'" '+((c.category||'unclassified')===value?'selected':'')+'>'+title+'</option>').join('');
  const accessLabel=({permission_received:'PERMISSION RECORDED',permission_revoked:'PERMISSION REVOKED',permission_denied:'PERMISSION DENIED',pending:'PENDING REVIEW'})[c.access_status]||'NO PERMISSION RECORD';
  return '<div class="item"><div class="item-main"><strong>'+escapeHtml(label)+'</strong><small>'+escapeHtml(c.telegram_chat_id)+' · '+detail+(c.classification_notes?' · '+escapeHtml(c.classification_notes):'')+'</small><small>ACCESS: '+accessLabel+(c.access_updated_at?' · '+escapeHtml(c.access_updated_at):'')+'</small></div><div class="item-actions"><select class="field" data-category-for="'+escapeHtml(c.telegram_chat_id)+'" style="min-width:125px;padding:5px 7px;font-size:10px">'+options+'</select><button class="profile" data-classify-id="'+escapeHtml(c.telegram_chat_id)+'">SAVE</button><button class="profile" data-access-id="'+escapeHtml(c.telegram_chat_id)+'" data-access-status="permission_received">RECORD PERMISSION</button><button class="profile" data-access-id="'+escapeHtml(c.telegram_chat_id)+'" data-access-status="permission_revoked">REVOKE</button><button class="profile" data-profile-id="'+escapeHtml(c.telegram_chat_id)+'">PROFILE</button><button class="explore" data-channel-id="'+escapeHtml(c.telegram_chat_id)+'">EXPLORE</button></div></div>';
 });
 const indexed=publicCandidates.map(c=>{
  const audience=c.member_count==null?'Audience unavailable':Number(c.member_count).toLocaleString()+' members';
  const meta=[c.category,c.language,audience,'match '+Number(c.match_score||0)+'/100'].filter(Boolean).join(' · ');
  const queries=c.matched_queries?'Matched: '+c.matched_queries:'';
  return '<div class="item"><div class="item-main"><strong>'+escapeHtml(c.title||('@'+c.username))+'</strong><small>@'+escapeHtml(c.username)+' · '+escapeHtml(meta)+'</small><small>'+escapeHtml(c.description||queries||'Public directory listing')+'</small><small>'+escapeHtml(queries)+' · SOURCE: '+escapeHtml(c.source_provider||'public directory')+'</small></div><div class="item-actions"><a class="profile" href="'+escapeHtml(c.source_url)+'" target="_blank" rel="noopener noreferrer">OPEN LISTING</a></div></div>';
 });
 $('discovery').innerHTML=observed.concat(indexed).join('')||'<div class="empty">No candidates yet. Run CRAWL DIRECTORY or wait for the scheduled daily crawl.</div>';
}
$('discovery').addEventListener('click',async e=>{
 const access=e.target.closest('[data-access-id]');
 if(access){
  const chatId=access.dataset.accessId,status=access.dataset.accessStatus;
  if(status==='permission_received'&&!confirm('Confirm that the channel administrator has explicitly authorized adding the bot? This only records your confirmation; it does not add the bot.'))return;
  if(status==='permission_revoked'&&!confirm('Record that permission has been revoked for this channel?'))return;
  access.disabled=true;access.textContent='SAVING';
  try{const response=await fetch('/api/channel-access',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:chatId,status})});const data=await response.json();if(!response.ok||!data.ok)throw new Error(data.error||'Save failed');access.textContent='SAVED';await load()}catch(error){access.textContent='RETRY';console.error(error)}finally{access.disabled=false}
  return;
 }
 const save=e.target.closest('[data-classify-id]');
 if(save){
  const chatId=save.dataset.classifyId,select=$('discovery').querySelector('[data-category-for="'+chatId+'"]');
  save.disabled=true;save.textContent='SAVING';
  try{const response=await fetch('/api/channel-classifications',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:chatId,category:select.value})});const data=await response.json();if(!response.ok||!data.ok)throw new Error(data.error||'Save failed');save.textContent='SAVED';await load()}catch(error){save.textContent='RETRY';console.error(error)}finally{save.disabled=false}
  return;
 }
 const profile=e.target.closest('[data-profile-id]');
 if(profile){openChannelProfile(profile.dataset.profileId);return}
 const button=e.target.closest('[data-channel-id]');
 if(!button)return;
 $('root').value=button.dataset.channelId;
 load();
});
$('discovery-category').addEventListener('change',load);
function renderConnections(edges){
 const sorted=[...edges].sort((a,b)=>b.forward_count-a.forward_count).slice(0,12);
 $('connections').innerHTML=sorted.length?sorted.map(e=>'<div class="item"><div class="item-main"><strong>'+escapeHtml(e.source_title||e.source_username||e.source_chat_id)+' → '+escapeHtml(e.destination_title||e.destination_username||e.destination_chat_id)+'</strong><small>'+escapeHtml(e.source_chat_id)+' → '+escapeHtml(e.destination_chat_id)+'</small></div><span class="count">'+Number(e.forward_count).toLocaleString()+'</span></div>').join(''):'<div class="empty">No connections recorded yet.</div>';
}
function registryControls(c){
 const id=escapeHtml(c.telegram_chat_id),granted=c.access_status==='permission_received';
 const options=[['unclassified','Needs review'],['lifestyle','Lifestyle'],['personal-daily','Personal daily'],['fashion-beauty','Fashion & beauty'],['music-entertainment','Music & entertainment'],['local-community','Local community'],['other','Other']].map(([v,t])=>'<option value="'+v+'" '+((c.category||'unclassified')===v?'selected':'')+'>'+t+'</option>').join('');
 return '<select class="field" data-own-category="'+id+'" aria-label="Category">'+options+'</select><button class="profile" data-own-access="'+id+'" data-status="'+(granted?'permission_revoked':'permission_received')+'">'+(granted?'REVOKE PERMISSION':'RECORD PERMISSION')+'</button>';
}
async function saveOwnChannel(url,body){
 try{
  const data=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json());
  if(!data.ok)throw new Error(data.error||'Save failed');
  toast('Saved.');await load();
 }catch(error){toast(error.message)}
}
$('registry').addEventListener('click',e=>{
 const b=e.target.closest('[data-own-access]');
 if(!b)return;
 const status=b.dataset.status;
 if(!confirm(status==='permission_received'?'Confirm that you administer this channel or its administrator authorized member-count tracking?':'Record that permission has been revoked for this channel?'))return;
 saveOwnChannel('/api/channel-access',{chat_id:b.dataset.ownAccess,status});
});
$('registry').addEventListener('change',e=>{
 if(e.target.matches('[data-own-category]'))saveOwnChannel('/api/channel-classifications',{chat_id:e.target.dataset.ownCategory,category:e.target.value});
});
function renderRegistry(channels){
 $('registry').innerHTML=channels.length?channels.slice(0,15).map(c=>'<div class="item"><div class="item-main"><strong>'+escapeHtml(name(c))+'</strong><small>'+escapeHtml(c.telegram_chat_id)+' · '+(c.connected?'CONNECTED':'DISCOVERED')+'</small></div><div class="item-actions"><span class="tag">'+(c.connected?'LIVE':'NODE')+'</span>'+(c.connected?registryControls(c):'')+'<button class="profile" data-profile-id="'+escapeHtml(c.telegram_chat_id)+'">PROFILE</button></div></div>').join(''):'<div class="empty">No channels registered yet.</div>';
 $('registry').onclick=e=>{const b=e.target.closest('[data-profile-id]');if(b)openChannelProfile(b.dataset.profileId)};
}
function renderSpread(posts){
 $('spread').innerHTML=posts.length?posts.map(p=>{
  const label=(p.source_username?'@'+p.source_username:p.source_title||p.source_chat_id)+' / post '+p.source_message_id;
  const href=p.source_username?'https://t.me/'+encodeURIComponent(p.source_username)+'/'+p.source_message_id:null;
  const title=href?'<a href="'+href+'" target="_blank" rel="noopener noreferrer" style="color:#dce8d1;text-decoration:none">'+escapeHtml(label)+'</a>':escapeHtml(label);
  const elapsed=p.spread_seconds==null?'single observation':(Number(p.spread_seconds)<60?Number(p.spread_seconds)+' sec':Math.round(Number(p.spread_seconds)/60)+' min');
  const velocity=p.destinations_per_hour==null?'speed n/a':Number(p.destinations_per_hour).toLocaleString(undefined,{maximumFractionDigits:2})+' destinations/hour';
  return '<div class="item"><div class="item-main"><strong>'+title+'</strong><small>'+Number(p.forward_count).toLocaleString()+' forwards · '+elapsed+' · '+velocity+'</small></div><span class="count">'+Number(p.destination_count).toLocaleString()+' ch.</span></div>';
 }).join(''):'<div class="empty">No propagation data in the last 30 days.</div>';
}
function renderContentClusters(clusters){
 $('content-clusters').innerHTML=clusters.length?clusters.map(c=>{
  const sources=String(c.source_chat_ids||'').split(',').length;
  const destinations=String(c.destination_chat_ids||'').split(',').length;
  return '<div class="item" data-cluster-row="'+escapeHtml(c.fingerprint)+'"><div class="item-main"><strong>Matching post text · '+Number(c.source_channel_count).toLocaleString()+' source channels</strong><small>'+Number(c.observed_forwards).toLocaleString()+' observed forwards · '+Number(c.destination_channel_count).toLocaleString()+' destination channels · '+escapeHtml(c.first_observed_at)+' → '+escapeHtml(c.last_observed_at)+'</small><small>Sources: '+escapeHtml(c.source_chat_ids||'—')+'</small></div><div class="item-actions"><button class="profile" data-cluster-fingerprint="'+escapeHtml(c.fingerprint)+'">TRACE</button></div><div class="cluster-trace" style="flex-basis:100%"></div></div>';
 }).join(''):'<div class="empty">No repeated exact-text matches across different source channels in this window. New observations are fingerprinted from now on.</div>';
}
$('content-clusters').addEventListener('click',async e=>{
 const button=e.target.closest('[data-cluster-fingerprint]');
 if(!button)return;
 const row=button.closest('[data-cluster-row]'),target=row.querySelector('.cluster-trace');
 button.disabled=true;button.textContent='LOADING';
 try{
  const days=$('cluster-days').value;
  const data=await fetch('/api/content-cluster?fingerprint='+encodeURIComponent(button.dataset.clusterFingerprint)+'&days='+days).then(r=>r.json());
  target.innerHTML=data.observations?.length?data.observations.map(x=>'<div class="item"><div class="item-main"><strong>'+escapeHtml(x.source_title||x.source_username||x.source_chat_id)+' → '+escapeHtml(x.destination_title||x.destination_username||x.destination_chat_id)+'</strong><small>'+escapeHtml(x.observed_at)+' · source post #'+Number(x.source_message_id)+' → destination post #'+Number(x.destination_message_id)+'</small></div></div>').join(''):'<div class="empty">No observations in this time window.</div>';
 }catch(error){target.innerHTML='<div class="empty">Unable to load propagation trace.</div>'}
 finally{button.disabled=false;button.textContent='TRACE'}
});
$('cluster-days').addEventListener('change',load);
async function compareChannels(){
 const ids=$('compare-channels').value.split(',').map(x=>x.trim()).filter(Boolean);
 if(!ids.length||ids.length>10||ids.some(x=>! /^-?\\d+$/.test(x))){$('compare-results').innerHTML='<div class="empty">Enter 1–10 numeric Telegram chat IDs separated by commas.</div>';return}
 const days=$('compare-days').value;
 $('compare-run').disabled=true;
 try{
  const result=await fetch('/api/compare?channels='+encodeURIComponent(ids.join(','))+'&days='+days).then(r=>r.json());
  if(!result.ok)throw new Error(result.error||'Comparison unavailable');
  $('compare-results').innerHTML=result.channels.map(c=>'<div class="item"><div class="item-main"><strong>'+escapeHtml(c.title||(c.username?'@'+c.username:c.chat_id))+'</strong><small>'+escapeHtml(c.chat_id)+' · '+Number(c.distinct_source_posts).toLocaleString()+' source posts · '+Number(c.outbound_partners).toLocaleString()+' outbound / '+Number(c.inbound_partners).toLocaleString()+' inbound partners</small><small>Outbound '+Number(c.outbound_forwards).toLocaleString()+' · Inbound '+Number(c.inbound_forwards).toLocaleString()+'</small></div><span class="count">'+Number(c.total_observed_forwards).toLocaleString()+'</span></div>').join('')||'<div class="empty">No observations for the selected channels.</div>';
 }catch(error){$('compare-results').innerHTML='<div class="empty">Unable to compare channels.</div>'}
 finally{$('compare-run').disabled=false}
}
$('compare-run').addEventListener('click',compareChannels);
$('compare-channels').addEventListener('keydown',e=>{if(e.key==='Enter')compareChannels()});
function escapeHtml(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function drawGraph(){
 const canvas=$('graph'),wrap=canvas.parentElement,ctx=canvas.getContext('2d');
 const rect=wrap.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
 canvas.width=rect.width*dpr;canvas.height=rect.height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
 const w=rect.width,h=rect.height;ctx.clearRect(0,0,w,h);
 const nodes=(graphData?.nodes||[]).filter(n=>n.id!=='0'),edges=graphData?.edges||[];
 if(!nodes.length){$('graph-empty').style.display='grid';return}
 $('graph-empty').style.display='none';
 const root=$('root').value.trim(),cx=w/2,cy=h/2;
 const map=new Map();const others=nodes.filter(n=>n.id!==root);
 map.set(root,{x:cx,y:cy});
 others.forEach((n,i)=>{const a=(Math.PI*2*i/Math.max(others.length,1))-.5;const r=Math.min(w,h)*(.27+(i%3)*.07);map.set(n.id,{x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r})});
 const accent=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
 const max=Math.max(1,...edges.map(e=>e.forward_count));
 edges.forEach(e=>{const a=map.get(e.source_chat_id),b=map.get(e.destination_chat_id);if(!a||!b)return;const weight=1+4*e.forward_count/max;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle='#9b6bff';ctx.globalAlpha=.25+.55*e.forward_count/max;ctx.lineWidth=weight;ctx.stroke();ctx.globalAlpha=1;const ang=Math.atan2(b.y-a.y,b.x-a.x);const x=b.x-Math.cos(ang)*19,y=b.y-Math.sin(ang)*19;ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-8,-4);ctx.lineTo(-8,4);ctx.closePath();ctx.fillStyle=accent;ctx.fill();ctx.restore()});
 nodes.forEach(n=>{const p=map.get(n.id);if(!p)return;const isRoot=n.id===root;ctx.beginPath();ctx.arc(p.x,p.y,isRoot?15:10,0,Math.PI*2);ctx.fillStyle=isRoot?accent:'#211e30';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=isRoot?'#fff':'#3ee6ff';ctx.stroke();ctx.font=(isRoot?'600 12px':'11px')+' Inter,system-ui';ctx.textAlign='center';ctx.fillStyle=isRoot?'#fff':'#c3bdda';ctx.fillText(short(name(n)),p.x,p.y+(isRoot?34:27))});
}
$('campaign-actions').addEventListener('change',async e=>{if(e.target.matches('.campaign-status')){const id=e.target.dataset.id;try{await updateCampaignAction(id)}catch(x){toast(x.message)}}});
$('campaign-actions').addEventListener('click',async e=>{const b=e.target.closest('.campaign-save');if(b){try{await updateCampaignAction(b.dataset.id)}catch(x){toast(x.message)}}});
$('growth-actions').addEventListener('click',async e=>{const b=e.target.closest('.add-campaign');if(b){const a=currentGrowthActions[Number(b.dataset.actionIndex)];if(a)try{await saveCampaignAction(a)}catch(x){toast(x.message)}}});
$('growth-measure-refresh').addEventListener('click',()=>loadGrowthMeasurements().catch(e=>toast(e.message)));
$('growth-measure-days').addEventListener('change',()=>loadGrowthMeasurements().catch(e=>toast(e.message)));
$('growth-measure-collect').addEventListener('click',async()=>{const b=$('growth-measure-collect');b.disabled=true;b.textContent='COLLECTING';try{const r=await fetch('/api/growth-measurements/collect',{method:'POST'}).then(x=>x.json());if(!r.ok)throw new Error(r.error||'Collection failed');b.textContent='SAVED '+r.collected+'/'+r.eligible;await loadGrowthMeasurements()}catch(e){toast(e.message);b.textContent='RETRY'}finally{b.disabled=false}});
$('campaign-refresh').addEventListener('click',()=>loadCampaignActions().catch(e=>toast(e.message)));
$('campaign-filter').addEventListener('change',()=>loadCampaignActions().catch(e=>toast(e.message)));
$('refresh').addEventListener('click',load);$('depth').addEventListener('change',load);$('root').addEventListener('keydown',e=>{if(e.key==='Enter')load()});
new ResizeObserver(()=>{if(graphData)drawGraph()}).observe($('graph').parentElement);
let toastTimer;
function toast(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true},4000)}
const rawFetch=window.fetch.bind(window);
window.fetch=async(...a)=>{const r=await rawFetch(...a);if(r.status===401)location.replace('/login');return r};
const VIEWS={Overview:['channels','graph','connections'],Discovery:['discovery','registry'],Network:['graph','network-insights','connections','spread','content-clusters','compare-results'],Opportunities:['growth-opportunities','growth-actions'],Campaigns:['campaign-actions','campaign-performance'],Measurements:['growth-measurements'],'Audit log':['audit-log'],Settings:['workspace-info']};
const blocks=[...document.querySelectorAll('.shell .panel:not(#channel-profile), .metrics')];
function showView(v){
 if(!VIEWS[v])v='Overview';
 document.querySelector('.shell').dataset.view=v;
 document.querySelector('.intro h2').textContent=v==='Overview'?'See how content moves':v;
 blocks.forEach(b=>{const on=VIEWS[v].some(id=>b.querySelector('#'+id));b.toggleAttribute('data-off',!on);b.toggleAttribute('data-wide',v!=='Network'&&v!=='Discovery'&&v!=='Opportunities'&&v!=='Campaigns')});
 document.querySelectorAll('#nav [data-view]').forEach(b=>{if(b.dataset.view===v)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 if(v==='Audit log')loadList('/api/audit?limit=50','audit-log',d=>d.events.map(e=>[e.action,e.actor_email+' / '+e.created_at]));
 if(v==='Settings')loadList('/api/workspace','workspace-info',d=>[[d.workspace.name,d.access_mode]].concat(d.members.map(m=>[m.email,m.role])));
}
async function loadList(url,id,rows){
 $(id).innerHTML='<div class="empty">Loading…</div>';
 try{const d=await fetch(url).then(r=>r.json());if(!d.ok)throw new Error(d.error);
  $(id).innerHTML=rows(d).map(r=>'<div class="item"><div class="item-main"><strong>'+escapeHtml(r[0])+'</strong><small>'+escapeHtml(r[1])+'</small></div></div>').join('')||'<div class="empty">Nothing recorded yet.</div>';
 }catch(e){$(id).innerHTML='<div class="empty">Could not load. Open this page again to retry.</div>'}
}
Object.keys(VIEWS).forEach(v=>{const b=document.createElement('button');b.textContent=v;b.dataset.view=v;b.onclick=()=>{location.hash=v.replace(' ','-')};$('nav').appendChild(b)});
const out=document.createElement('button');out.className='out';out.textContent='Sign out';out.onclick=async()=>{await fetch('/auth/logout',{method:'POST'});location.replace('/')};$('nav').appendChild(out);
const theme=document.createElement('button');theme.className='out';
const ACCENTS=['red','green','cyan','violet'];
function setAccent(n){if(!ACCENTS.includes(n))n='red';document.documentElement.dataset.accent=n;theme.textContent='Theme: '+n;try{localStorage.setItem('accent',n)}catch(e){}if(graphData)drawGraph()}
theme.onclick=()=>setAccent(ACCENTS[(ACCENTS.indexOf(document.documentElement.dataset.accent)+1)%4]);$('nav').appendChild(theme);
let saved='red';try{saved=localStorage.getItem('accent')}catch(e){}setAccent(saved);
fetch('/auth/me').then(r=>r.json()).then(u=>{if(u.ok)$('account').textContent=u.email+' / '+u.role});
const route=()=>showView(decodeURIComponent(location.hash.slice(1)).replace('-',' '));
window.addEventListener('hashchange',route);route();
// profile buttons outside Discovery and Registry had no handler
document.addEventListener('click',e=>{const b=e.target.closest('[data-profile-id]');if(b&&!b.closest('#discovery,#registry'))openChannelProfile(b.dataset.profileId)});
load();
</script>

</body></html>`;
