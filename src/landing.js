export const landing = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>North Channel Growth: Telegram channel intelligence</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Oxanium:wght@600;800&family=Inter:wght@400;600&display=swap"><style>
:root{--a:#fa1e4e;--bg:#121019;--card:#1b1826;--line:#2e2a42;--t:#c3bdda;--h:Oxanium,system-ui,sans-serif}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--t);font:16px/1.6 Inter,system-ui,sans-serif}
a{color:inherit;text-decoration:none}:focus-visible{outline:2px solid #3ee6ff;outline-offset:3px}
h1,h2,h3,.logo,.go,li b{font-family:var(--h);text-transform:uppercase;line-height:1.05}
header{position:sticky;top:0;z-index:5;display:flex;gap:26px;align-items:center;padding:14px 5%;background:#121019e6;backdrop-filter:blur(12px)}
.logo{font-weight:800;font-size:22px;color:#fff;margin-right:auto}
.go{display:inline-block;background:var(--a);color:#14060a;font-weight:800;padding:15px 30px}header .go{padding:9px 18px;font-size:13px}.go:hover{box-shadow:0 0 30px var(--a)}
section{padding:96px 5%;scroll-margin-top:60px}h1{font-size:clamp(46px,9vw,112px);color:var(--a);margin:0 0 20px}h2{font-size:clamp(34px,5vw,64px);color:#fff;margin:0 0 16px}
.hero{text-align:center;background:radial-gradient(70% 60% at 50% 100%,#3a3553,transparent)}.hero p{max-width:620px;margin:0 auto 30px;font-size:19px}
.net{display:block;width:min(760px,100%);margin:56px auto 0}.net line{stroke:var(--a);opacity:.45}.net circle{fill:var(--card);stroke:var(--a);stroke-width:3}
.sw{display:flex;gap:14px;margin-top:28px;flex-wrap:wrap}.sw button{width:74px;height:74px;border:2px solid var(--line);cursor:pointer;background:var(--c)}.sw button[aria-pressed=true]{border-color:#fff}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-top:36px}
article{background:var(--card);border-top:3px solid var(--a);padding:28px;min-height:180px;clip-path:polygon(0 0,calc(100% - 22px) 0,100% 22px,100% 100%,0 100%);transition:transform .2s,background .2s}article:hover{transform:translateY(-4px);background:#242035}h3{color:#fff;margin:0 0 10px;font-size:21px}article p{margin:0}
.big{min-height:70vh;display:flex;align-items:center;background:linear-gradient(115deg,#1c1929 55%,color-mix(in srgb,var(--a) 28%,#121019))}.big h2{font-size:clamp(44px,8vw,100px);max-width:8em;color:var(--t)}
.small article{min-height:0;border-top-width:1px}
ol{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:24px}li{border-left:1px solid var(--a);padding-left:18px}li b{font-size:54px;color:var(--a)}
.end{text-align:center}footer{display:flex;flex-wrap:wrap;gap:50px;padding:50px 5%;border-top:1px solid var(--line);font-size:14px}footer div{display:grid;gap:6px;align-content:start}footer small{max-width:360px}
@media(max-width:700px){header a:not(.go):not(.logo){display:none}section{padding:64px 5%}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}html{scroll-behavior:auto}}
</style></head><body>
<header><a class="logo" href="/">North</a><a href="#theme">Themes</a><a href="#features">Features</a><a href="#start">Get started</a><a class="go" href="/login">Sign in</a></header>
<section class="hero"><h1>The channel intelligence cockpit</h1><p>See how posts move between Telegram channels, plan your next campaign and measure what changed.</p><a class="go" href="/login">Open dashboard</a>
<svg class="net" viewBox="0 0 700 260" role="img" aria-label="Illustration of a channel network"><line x1="350" y1="130" x2="110" y2="50"/><line x1="350" y1="130" x2="90" y2="200"/><line x1="350" y1="130" x2="590" y2="55"/><line x1="350" y1="130" x2="610" y2="210"/><line x1="110" y1="50" x2="90" y2="200"/><line x1="590" y1="55" x2="610" y2="210"/><circle cx="350" cy="130" r="42"/><circle cx="110" cy="50" r="20"/><circle cx="90" cy="200" r="28"/><circle cx="590" cy="55" r="30"/><circle cx="610" cy="210" r="18"/></svg></section>
<section id="theme"><h2>Make it your colour</h2><p>Your choice follows you into the dashboard.</p><div class="sw"><button data-c="red" style="--c:#fa1e4e" aria-label="Red"></button><button data-c="green" style="--c:#39ff88" aria-label="Green"></button><button data-c="cyan" style="--c:#3ee6ff" aria-label="Cyan"></button><button data-c="violet" style="--c:#9b6bff" aria-label="Violet"></button></div></section>
<section id="features"><h2>See the network from your side</h2><div class="grid"><article><h3>Channel discovery</h3><p>Review channels seen as forward sources and classify them by hand.</p></article><article><h3>Network intelligence</h3><p>Follow observed forwards up to three hops and spot connectors and hubs.</p></article><article><h3>Growth opportunities</h3><p>Find channel pairs with shared neighbours and no direct link yet.</p></article><article><h3>Campaign experiments</h3><p>Write a hypothesis, pick a 7, 14 or 30 day window, record the outcome.</p></article><article><h3>Real measurements</h3><p>Daily member counts for channels whose admins gave permission.</p></article><article><h3>Audit log</h3><p>See sign-ins, permission records and campaign changes.</p></article></div></section>
<section class="big"><h2>Built to map, plan and measure</h2></section>
<section class="small"><h2>More in the toolkit</h2><div class="grid"><article><h3>Channel profiles</h3><p>Inbound and outbound activity per channel.</p></article><article><h3>Repeated content</h3><p>Exact text matches across sources.</p></article><article><h3>Comparison</h3><p>Up to ten channels side by side.</p></article><article><h3>Action planner</h3><p>Review suggestions with their evidence.</p></article><article><h3>Propagation</h3><p>Posts that reached the most channels.</p></article><article><h3>Workspace</h3><p>Members and roles in one place.</p></article></div></section>
<section id="start"><h2>Start in four steps</h2><ol><li><b>01</b><p>Get the channel administrator’s permission.</p></li><li><b>02</b><p>Add your bot to the channel as an administrator.</p></li><li><b>03</b><p>Let forwards arrive, then classify the discovered channels.</p></li><li><b>04</b><p>Plan a campaign and compare member counts before and after.</p></li></ol></section>
<section class="end"><h2>Your channel deserves better data</h2><p>Private beta, by invitation.</p><a class="go" href="/login">Sign in</a></section>
<footer><div><b class="logo">North</b><small>Shows only forwards your bot has observed. Member-count changes do not prove that a campaign caused them.</small></div><div><b>Product</b><a href="#features">Features</a><a href="#theme">Themes</a></div><div><b>Account</b><a href="/login">Sign in</a></div></footer>
<script>
const C={red:'#fa1e4e',green:'#39ff88',cyan:'#3ee6ff',violet:'#9b6bff'};
function pick(n){if(!C[n])n='red';document.documentElement.style.setProperty('--a',C[n]);document.querySelectorAll('.sw button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===n));try{localStorage.setItem('accent',n)}catch(e){}}
document.querySelectorAll('.sw button').forEach(b=>b.onclick=()=>pick(b.dataset.c));
let s='red';try{s=localStorage.getItem('accent')}catch(e){}pick(s);
</script></body></html>`;
