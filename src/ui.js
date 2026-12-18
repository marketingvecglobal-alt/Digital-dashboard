// Giao diện dashboard, bản "Hành trình khách tham quan".
// Điểm nhấn duy nhất: dải hero màu navy với dải phễu (ribbon) từ hiển thị quảng cáo đến đăng ký tham quan,
// tô theo màu của từng dự án. Phần còn lại trắng, đường kẻ mảnh, tiết chế.
// Màu: navy #13203A, nền #F4F7FB, xanh VEC #0072CE, vàng Dusty #B9975B (vạch benchmark), xanh lá / đỏ cho đạt / dưới.
// Chữ: Be Vietnam Pro (hỗ trợ tiếng Việt đầy đủ), dự phòng Arial.
import { KPIS, GROUPS, PROJECTS, CHECKED_ON } from "./kpis.js";

const COLORS = { ads: "#0072CE", web: "#2E8BD8", google: "#5E9E16", meta: "#E08E00", email: "#E4002B", event: "#B9975B" };
const STRIP_IDS = ["ads_spend", "ads_clicks", "fb_ctr_traffic", "fb_cpl", "ga_users"];
const COMPARE_IDS = ["ads_spend", "ads_clicks", "fb_ctr_traffic", "fb_cpc", "fb_cpl", "ga_users", "ga_key_events"];
const FUNNEL = [
  ["ads_impressions", "Lượt hiển thị quảng cáo"],
  ["ads_clicks", "Lượt nhấp quảng cáo"],
  ["ga_engaged_sessions", "Phiên tương tác trên web"],
  ["ga_key_events", "Key events"],
  ["ev_registrations", "Đăng ký tham quan"],
];

const ICONS = {
  ads: '<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/>',
  web: '<path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/><circle cx="12" cy="12" r="9"/>',
  google: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  meta: '<path d="M4 15V9a1 1 0 0 1 1-1h3l7-4v16l-7-4H5a1 1 0 0 1-1-1Z"/><path d="M19 9a4 4 0 0 1 0 6"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  event: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 15h3"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/>',
  book: '<path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3Z"/><path d="M4 17a3 3 0 0 1 3-3h11"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.9-3M4 13a8 8 0 0 0 14.9 3"/><path d="M5 3v5h5M19 21v-5h-5"/>',
};
const icon = (name, color = "currentColor", size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (v, d = 2) => v.toLocaleString("vi-VN", { maximumFractionDigits: d });
const label = (p) => (p ? p.slice(5) + "/" + p.slice(0, 4) : "");
const monthName = (p) => (p ? `tháng ${Number(p.slice(5))}/${p.slice(0, 4)}` : "");
const K = (id) => KPIS.find((k) => k.id === id);
const P = (id) => PROJECTS.find((p) => p.id === id) || PROJECTS[0];
const groupOf = (k) => GROUPS.find((g) => g.id === k.group);
const pv = (h, proj) => (h && h.projects && h.projects[proj]) || {};
const vnTime = (t) => new Date(t).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });

function fmt(v, unit, short) {
  if (v === undefined || v === null) return "–";
  if (unit === "pct") return nf(v) + "%";
  if (unit === "vnd") {
    if (short && Math.abs(v) >= 1e9) return nf(v / 1e9, 2) + " tỷ";
    if (short && Math.abs(v) >= 1e6) return nf(v / 1e6, 1) + " tr";
    return Math.round(v).toLocaleString("vi-VN") + " ₫";
  }
  if (short && Math.abs(v) >= 1e6) return nf(v / 1e6, 2) + " tr";
  return Math.round(v).toLocaleString("vi-VN");
}
// Tách phần số và đơn vị để đơn vị in nhỏ hơn.
function bigNum(v, unit) {
  const s = fmt(v, unit, true);
  const m = s.match(/^(.*?)(\s?(?:%|tỷ|tr|₫))$/);
  return m ? `${esc(m[1])}<small>${esc(m[2].trim())}</small>` : esc(s);
}

function ratio(k, v) {
  const b = k.benchmark;
  if (v === undefined || !b || !b.compare || !k.better || !v) return null;
  return k.better === "up" ? v / b.value : b.value / v;
}
function status(k, v) {
  const r = ratio(k, v);
  if (r === null) return null;
  return r >= 1 ? { cls: "ok", txt: "Đạt benchmark" } : { cls: "warn", txt: "Dưới benchmark" };
}
function deltaPct(v, prev) {
  if (v === undefined || prev === undefined || !prev) return null;
  return ((v - prev) / Math.abs(prev)) * 100;
}
function deltaHtml(k, v, prev, compact) {
  const d = deltaPct(v, prev);
  if (d === null) return "";
  const up = d >= 0;
  const good = k.better ? (k.better === "up") === up : null;
  const cls = good === null ? "" : good ? "ok" : "warn";
  return `<span class="delta ${cls}">${up ? "↑" : "↓"} ${nf(Math.abs(d), 1)}%${compact ? "" : " so với kỳ trước"}</span>`;
}

function pick(hist, p) {
  if (!hist.length) return { cur: null, prev: null, idx: -1 };
  let i = p ? hist.findIndex((h) => h.period === p) : hist.length - 1;
  if (i < 0) i = hist.length - 1;
  return { cur: hist[i], prev: i > 0 ? hist[i - 1] : null, idx: i };
}
const link = (proj, period, hash = "") => `/?proj=${proj}${period ? "&p=" + period : ""}${hash}`;

// ---------- khung trang ----------
function shell(title, state, top, content) {
  const { proj, period, page } = state;
  const tree = PROJECTS.map((p) => {
    const on = page === "home" && p.id === proj;
    const sub = on ? `<div class="sub">${GROUPS.map((g) => `<a href="#${g.id}">${esc(g.name)}</a>`).join("")}</div>` : "";
    return `<a class="proj${on ? " on" : ""}" href="${link(p.id, period)}" style="--pc:${p.color}"${on ? ' aria-current="page"' : ""}><span class="sw"></span><span><b>${esc(p.short)}</b><small>${esc(p.desc)}</small></span></a>${sub}`;
  }).join("");
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>
<div class="app"><aside><a class="brand" href="${link("ALL", period)}"><span class="mark">VEC</span><span>Báo cáo digital</span></a>
<nav class="tree" aria-label="Dự án">${tree}</nav>
<nav class="tools" aria-label="Công cụ">
<a class="tool${page === "edit" ? " on" : ""}" href="/edit?proj=${proj}${period ? "&p=" + period : ""}">${icon("edit", "currentColor", 16)}Cập nhật số</a>
<a class="tool" href="${link(proj, period, "#nguon")}">${icon("book", "currentColor", 16)}Nguồn benchmark</a></nav>
<p class="foot">Benchmark kiểm lại ngày ${CHECKED_ON}</p></aside>
<main class="main">${top}${content}</main></div>
<script>${JS}</script></body></html>`;
}

const JS = `
document.querySelectorAll('[data-filter]').forEach(function(cb){cb.addEventListener('change',apply)});
function apply(){
  var warn=document.getElementById('fWarn'),empty=document.getElementById('fEmpty');
  document.querySelectorAll('tr[data-st]').forEach(function(tr){
    var hide=(warn&&warn.checked&&tr.dataset.st!=='warn')||(empty&&empty.checked&&tr.dataset.has==='0');
    tr.style.display=hide?'none':'';
  });
  document.querySelectorAll('.gtable').forEach(function(t){
    var any=[].some.call(t.querySelectorAll('tr[data-st]'),function(r){return r.style.display!=='none'});
    t.style.display=any?'':'none';
  });
}`;

const CSS = `
:root{--navy:#13203A;--navy2:#1C2E52;--paper:#F4F7FB;--blue:#0072CE;--gold:#B9975B;--ink:#13203A;--mute:#5F6B80;--line:#E3E8F0;--ok:#3F7A0E;--okbg:#EAF5DD;--warn:#C4001F;--warnbg:#FDE9EC;
--r1:20px;--r2:14px;--r3:8px}
*{box-sizing:border-box}html,body{margin:0}
body{font-family:"Be Vietnam Pro",Arial,Helvetica,sans-serif;color:var(--ink);font-size:14px;line-height:1.5;background:var(--paper);font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
a{color:var(--blue)}
:focus-visible{outline:3px solid #FFB733;outline-offset:2px;border-radius:6px}
.app{display:grid;grid-template-columns:232px minmax(0,1fr);min-height:100vh;background:linear-gradient(90deg,#fff 232px,var(--paper) 232px)}
aside{background:#fff;border-right:1px solid var(--line);padding:22px 14px;display:flex;flex-direction:column;gap:18px;position:sticky;top:0;height:100vh;overflow:auto}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:15px;color:var(--ink);text-decoration:none;padding:0 6px}
.mark{background:var(--navy);color:#fff;border-radius:var(--r3);padding:5px 8px;font-size:12px;font-weight:800;letter-spacing:.04em}
.tree{display:flex;flex-direction:column;gap:2px}
.proj{display:flex;gap:12px;align-items:center;padding:9px 10px;border-radius:10px;color:var(--ink);text-decoration:none}
.proj .sw{width:4px;align-self:stretch;border-radius:4px;background:var(--pc);opacity:.35}
.proj b{display:block;font-size:14px;font-weight:600}.proj small{display:block;font-size:12px;color:var(--mute);line-height:1.3}
.proj:hover{background:#F1F5FB}.proj.on{background:#EEF4FC}.proj.on .sw{opacity:1}.proj.on b{font-weight:800}
.sub{display:flex;flex-direction:column;margin:2px 0 8px 26px}
.sub a{font-size:12.5px;color:var(--mute);text-decoration:none;padding:4px 8px;border-radius:6px}.sub a:hover{color:var(--blue);background:#F1F5FB}
.tools{display:flex;flex-direction:column;gap:2px;border-top:1px solid var(--line);padding-top:14px}
.tool{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;color:var(--mute);text-decoration:none;font-size:13.5px}
.tool:hover,.tool.on{background:#F1F5FB;color:var(--ink)}
.foot{margin:auto 0 0;font-size:12px;color:var(--mute);padding:0 8px}
.main{padding:20px 28px 40px;min-width:0;max-width:1400px}

/* thanh trên */
.top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px}
.tabs{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;flex:1;min-width:0}
.tabs a{flex:none;font-size:13px;font-weight:600;text-decoration:none;color:var(--mute);padding:7px 12px;border-radius:999px;display:flex;align-items:center;gap:7px}
.tabs a i{width:8px;height:8px;border-radius:50%;display:inline-block}
.tabs a:hover{color:var(--ink);background:#E9EFF7}.tabs a.on{background:var(--navy);color:#fff}
select,.field{font:inherit;font-size:13px;border:1px solid var(--line);background:#fff;border-radius:999px;padding:7px 12px;color:var(--ink)}
.btn{display:inline-flex;align-items:center;gap:8px;font:inherit;font-size:13px;font-weight:600;background:#fff;color:var(--ink);border:1px solid var(--line);border-radius:999px;padding:7px 14px;text-decoration:none;cursor:pointer}
.btn:hover{border-color:#B8C4D6}.btn.primary{background:var(--blue);border-color:var(--blue);color:#fff;border-radius:10px;padding:10px 20px}

/* hero */
.hero{position:relative;border-radius:var(--r1);color:#fff;padding:28px 30px 18px;overflow:hidden;
background:radial-gradient(900px 420px at 92% -20%,color-mix(in srgb,var(--acc) 38%,transparent),transparent 60%),radial-gradient(700px 380px at -10% 120%,color-mix(in srgb,var(--acc) 18%,transparent),transparent 60%),linear-gradient(135deg,var(--navy),var(--navy2))}
.hero-head{display:flex;gap:24px;align-items:flex-end;justify-content:space-between;flex-wrap:wrap}
.hero h1{margin:0;font-size:44px;line-height:1.05;font-weight:800;letter-spacing:-.02em}
.hero h1 span{display:block;font-size:16px;font-weight:500;letter-spacing:0;color:#C9D4E6;margin-top:10px}
.hero .lead{max-width:520px;margin:0;color:#DCE4F1;font-size:15px;line-height:1.55}
.hero .lead b{color:#fff}
.syncline{font-size:12px;color:#AFBCD2;margin-top:6px}.syncline .err{color:#FFB3BE}
.ribbon{display:block;width:100%;height:auto;margin-top:18px}
.ribbon .flow{animation:grow 1.4s cubic-bezier(.2,.7,.2,1) both}
@keyframes grow{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.hero .nofunnel{margin:22px 0 6px;color:#C9D4E6;font-size:14px;border-top:1px solid rgba(255,255,255,.14);padding-top:16px}
.steps{display:none;list-style:none;margin:18px 0 4px;padding:0;flex-direction:column;gap:12px}
.steps li{display:grid;grid-template-columns:1fr auto;gap:2px 10px;font-size:13px;color:#C9D4E6}
.steps b{color:#fff;font-size:18px}.steps i{grid-column:1/3;height:8px;border-radius:999px;display:block;min-width:4%}
.steps em{grid-column:1/3;font-style:normal;font-size:12px;color:#AFBCD2}
@media (prefers-reduced-motion:reduce){.ribbon .flow{animation:none}}

/* dải chỉ số */
.strip{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));background:#fff;border:1px solid var(--line);border-radius:var(--r2);margin:16px 0}
.kpi{padding:16px 18px 0;border-left:1px solid var(--line);display:flex;flex-direction:column;min-width:0}
.kpi:first-child{border-left:0}
.kpi .n{font-size:13px;color:var(--mute);display:flex;gap:8px;align-items:center}
.kpi .v{font-size:30px;font-weight:700;letter-spacing:-.02em;line-height:1.15;margin-top:6px;white-space:nowrap}
.kpi .v small,.stat small{font-size:.5em;font-weight:600;color:var(--mute);margin-left:3px;letter-spacing:0}
.kpi .m{font-size:12px;color:var(--mute);min-height:20px;margin-top:2px}
.kpi svg.sp{margin-top:auto;display:block}

/* khối */
.panel{background:#fff;border:1px solid var(--line);border-radius:var(--r2);padding:20px 22px;margin-bottom:16px}
.panel h2{margin:0;font-size:17px;font-weight:700;letter-spacing:-.01em}
.panel .hint{font-size:13px;color:var(--mute);margin:4px 0 16px;max-width:76ch}

/* đối chiếu benchmark */
.bench{display:grid;grid-template-columns:200px minmax(0,1fr);gap:28px;align-items:start}
.score{text-align:center}
.score .cap{font-size:13px;color:var(--mute);margin-top:4px}
.score ul{list-style:none;padding:0;margin:14px 0 0;text-align:left;font-size:13px;display:flex;flex-direction:column;gap:6px}
.score li{display:flex;gap:8px;align-items:center}.score li i{width:10px;height:10px;border-radius:3px;display:inline-block}
.score li b{margin-left:auto}
.bullets{display:flex;flex-direction:column;gap:14px}
.bl{display:grid;grid-template-columns:minmax(0,190px) minmax(0,1fr) 86px;gap:14px;align-items:center}
.bl .nm{font-size:13px;line-height:1.3}.bl .nm small{display:block;color:var(--mute);font-size:12px}
.track{position:relative;height:12px;background:#EEF2F8;border-radius:999px}
.track .fill{position:absolute;left:0;top:0;bottom:0;border-radius:999px}
.track .fill.ok{background:linear-gradient(90deg,#B8E08A,#78BE20)}.track .fill.warn{background:linear-gradient(90deg,#F7B9C3,#E4002B)}
.track .mk{position:absolute;top:-5px;bottom:-5px;width:2px;background:var(--gold);border-radius:2px}
.bl .pc{font-weight:700;font-size:15px;text-align:right}.bl .pc small{display:block;font-weight:400;font-size:12px;color:var(--mute)}
.axis{display:grid;grid-template-columns:minmax(0,190px) minmax(0,1fr) 86px;gap:14px;font-size:12px;color:var(--mute)}
.axis span{position:relative;height:16px}.axis em{position:absolute;transform:translateX(-50%);font-style:normal;white-space:nowrap}
.axis em.g{color:#8A6D35;font-weight:600}

/* so sánh dự án */
.tablewrap{overflow-x:auto}
table{width:100%;border-collapse:collapse}
th,td{text-align:left;padding:11px 12px;border-bottom:1px solid var(--line);vertical-align:top}
th{font-size:12px;color:var(--mute);font-weight:600;white-space:nowrap}
.cmp td{white-space:nowrap}
.cmp td.pn a{display:flex;align-items:center;gap:10px;color:var(--ink);text-decoration:none;font-weight:700}
.cmp td.pn i{width:4px;height:28px;border-radius:4px;display:inline-block}
.cmp td.pn small{display:block;font-weight:400;color:var(--mute);font-size:12px}
.cmp tr.on td{background:#F4F8FE}.cmp tr.total td{border-top:2px solid var(--line);border-bottom:0}
.cell{display:inline-block;font-weight:700;padding:2px 8px;border-radius:6px;margin-left:-8px}
.cell.ok{background:var(--okbg);color:var(--ok)}.cell.warn{background:var(--warnbg);color:var(--warn)}
.delta{display:block;font-size:12px;color:var(--mute);white-space:nowrap;font-weight:500}.delta.ok{color:var(--ok)}.delta.warn{color:var(--warn)}
.kpi .delta{display:inline}

/* xu hướng */
.trend{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:0 20px}
.tr{padding:12px 0;border-top:1px solid var(--line)}.tr .n{font-size:12.5px;color:var(--mute);line-height:1.3;min-height:33px}.tr .v{font-weight:700;font-size:18px}
.src{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px 28px;font-size:13px}
.src li{padding-left:14px;border-left:3px solid var(--c)}.src span{display:block;color:var(--mute);font-size:12px}

/* bảng chi tiết */
.filters{display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin:28px 0 4px;font-size:13px}
.filters h2{margin:0 auto 0 0;font-size:20px;letter-spacing:-.01em}
.filters label{display:flex;gap:7px;align-items:center;cursor:pointer;color:var(--mute)}
.filters input{accent-color:var(--blue);width:16px;height:16px}
.gtable{margin-top:14px}
h3.sec{display:flex;align-items:center;gap:10px;font-size:15px;margin:0 0 6px;padding-top:12px}
h3.sec .ic{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:color-mix(in srgb,var(--c) 12%,#fff)}
.gtable table{background:#fff;border:1px solid var(--line);border-radius:var(--r2);border-collapse:separate;border-spacing:0;overflow:hidden}
.gtable tr:last-child td{border-bottom:0}.gtable th{background:#F8FAFD}
td.num{white-space:nowrap;font-weight:700}.def{color:var(--mute);font-size:12.5px;font-weight:400}
.pill{display:inline-block;padding:1px 8px;border-radius:999px;font-size:12px;font-weight:600;margin-top:3px}
.pill.ok{background:var(--okbg);color:var(--ok)}.pill.warn{background:var(--warnbg);color:var(--warn)}
.empty{background:#fff;border:1px dashed #B8C8DE;padding:16px 18px;border-radius:var(--r2);margin:16px 0;color:var(--ink)}
.note{color:var(--mute);font-size:12.5px;margin-top:24px;max-width:110ch}
input[type=text]{width:180px;padding:8px 12px;border:1px solid var(--line);border-radius:10px;font:inherit}
.edit table{background:#fff;border:1px solid var(--line);border-radius:var(--r2);border-collapse:separate;border-spacing:0;overflow:hidden;margin-bottom:8px}
.edit tr:last-child td{border-bottom:0}

@media (max-width:1240px){.strip{grid-template-columns:repeat(3,minmax(0,1fr))}.kpi:nth-child(4){border-left:0}.kpi:nth-child(n+4){border-top:1px solid var(--line)}.bench{grid-template-columns:minmax(0,1fr)}.score{display:flex;gap:24px;align-items:center;text-align:left}.score ul{margin:0}}
@media (max-width:1000px){.hero h1{font-size:36px}}
@media (max-width:780px){.app{grid-template-columns:minmax(0,1fr);background:var(--paper)}.ribbon{display:none}.steps{display:flex}.kpi:nth-child(5){grid-column:1/3}aside{display:none}.main{padding:12px}.top .tabs{flex-basis:100%}
.hero{padding:22px 18px 14px;border-radius:16px}.hero h1{font-size:30px}
.strip{grid-template-columns:repeat(2,minmax(0,1fr))}.kpi{border-left:0!important;border-top:1px solid var(--line)}.kpi:nth-child(-n+2){border-top:0}.kpi:nth-child(even){border-left:1px solid var(--line)!important}.kpi .v{font-size:24px}
.bl,.axis{grid-template-columns:minmax(0,1fr) 70px}.bl .nm{grid-column:1/3}.axis span:first-child{display:none}.bl .track{grid-column:1}.axis{grid-template-columns:minmax(0,1fr) 70px}
.score{flex-wrap:wrap}.panel{padding:16px}.gtable table{display:block;overflow-x:auto}}
`;

function periodSelect(hist, cur, proj, path) {
  if (!hist.length) return "";
  const opts = hist.slice().reverse().map((h) => `<option value="${esc(h.period)}"${cur && h.period === cur.period ? " selected" : ""}>Kỳ ${esc(label(h.period))}</option>`).join("");
  return `<select aria-label="Chọn kỳ báo cáo" onchange="location='${path}?proj=${proj}&p='+this.value">${opts}</select>`;
}

function tabs(proj, period) {
  return `<nav class="tabs" aria-label="Chọn dự án">${PROJECTS.map((p) => `<a class="${p.id === proj ? "on" : ""}" href="${link(p.id, period)}"><i style="background:${p.id === proj ? p.accent : p.color}"></i>${esc(p.short)}</a>`).join("")}</nav>`;
}

// ---------- dải phễu trong hero ----------
function ribbon(vals, acc) {
  const st = FUNNEL.map(([id, name]) => ({ id, name, v: vals[id] })).filter((s) => s.v);
  if (st.length < 2) return `<p class="nofunnel">Hành trình từ quảng cáo đến đăng ký sẽ hiện khi kỳ này có số của ít nhất hai bước: lượt hiển thị, lượt nhấp, phiên tương tác, key events hoặc đăng ký tham quan.</p>`;
  const W = 1200, H = 250, mid = 166, pad = 2, maxH = 156, minH = 30;
  const gap = (W - pad * 2) / (st.length - 1);
  // Thang log trải từ bước nhỏ nhất đến lớn nhất để dải thu hẹp rõ, mà các bước nhỏ vẫn nhìn thấy.
  const lo = Math.log10(Math.min(...st.map((s) => s.v)) + 1), hi = Math.log10(Math.max(...st.map((s) => s.v)) + 1);
  const half = (v) => (minH + (maxH - minH) * (hi > lo ? (Math.log10(v + 1) - lo) / (hi - lo) : 1)) / 2;
  const xs = st.map((_, i) => pad + i * gap);
  const hs = st.map((s) => half(s.v));
  let upper = `M${xs[0]} ${mid - hs[0]}`, lower = `L${xs[xs.length - 1]} ${mid + hs[hs.length - 1]}`;
  for (let i = 1; i < st.length; i++) {
    const a = xs[i - 1], b = xs[i], c = (b - a) * 0.5;
    upper += ` C${a + c} ${mid - hs[i - 1]}, ${b - c} ${mid - hs[i]}, ${b} ${mid - hs[i]}`;
  }
  for (let i = st.length - 1; i > 0; i--) {
    const a = xs[i - 1], b = xs[i], c = (b - a) * 0.5;
    lower += ` C${b - c} ${mid + hs[i]}, ${a + c} ${mid + hs[i - 1]}, ${a} ${mid + hs[i - 1]}`;
  }
  let marks = "", labels = "", rates = "";
  st.forEach((s, i) => {
    const x = xs[i];
    const anchor = i === 0 ? "start" : i === st.length - 1 ? "end" : "middle";
    marks += `<line x1="${x}" x2="${x}" y1="${mid - hs[i] - 6}" y2="${mid + hs[i] + 6}" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/>`;
    labels += `<text x="${x}" y="22" text-anchor="${anchor}" font-size="14" fill="#AFBCD2">${esc(s.name)}</text><text x="${x}" y="56" text-anchor="${anchor}" font-size="30" font-weight="700" fill="#fff">${fmt(s.v, "count", true)}</text>`;
    if (i < st.length - 1) {
      const rate = (st[i + 1].v / s.v) * 100;
      const rx = x + gap / 2;
      rates += `<g><rect x="${rx - 38}" y="${mid - 14}" width="76" height="28" rx="14" fill="#13203A" fill-opacity=".78"/><text x="${rx}" y="${mid + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${nf(rate, rate < 1 ? 2 : 1)}%</text></g>`;
    }
  });
  const aria = st.map((s) => `${s.name} ${fmt(s.v, "count")}`).join(", ");
  // Bản điện thoại: danh sách dọc, mỗi bước kèm tỷ lệ chuyển sang bước sau.
  const steps = `<ol class="steps">${st.map((s, i) => {
    const w = (half(s.v) * 2 / maxH) * 100;
    const nx = st[i + 1];
    return `<li><span class="sn">${esc(s.name)}</span><b>${fmt(s.v, "count", true)}</b><i style="width:${w.toFixed(0)}%;background:${acc}"></i>${nx ? `<em>${nf((nx.v / s.v) * 100, nx.v / s.v < 0.01 ? 2 : 1)}% sang bước sau</em>` : ""}</li>`;
  }).join("")}</ol>`;
  return `<svg class="ribbon" viewBox="0 0 ${W} ${H}" role="img" aria-label="Hành trình chuyển đổi: ${esc(aria)}">
<defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="${acc}" stop-opacity=".95"/><stop offset="1" stop-color="${acc}" stop-opacity=".55"/></linearGradient></defs>
${labels}<g class="flow"><path d="${upper} ${lower} Z" fill="url(#rg)"/>${marks}${rates}</g></svg>${steps}`;
}

function heroSummary(vals, cur, pj) {
  if (!cur) return "Chưa có số của kỳ nào. Bấm Đồng bộ ngay để nạp số từ Google, hoặc vào Cập nhật số để nhập tay.";
  if (!Object.keys(vals).length) return `Kỳ ${esc(label(cur.period))} chưa có số cho ${esc(pj.short)}.`;
  const comp = KPIS.filter((k) => ratio(k, vals[k.id]) !== null);
  const ok = comp.filter((k) => ratio(k, vals[k.id]) >= 1).length;
  const parts = [];
  if (comp.length) parts.push(`<b>${ok} trên ${comp.length}</b> chỉ số tỷ lệ có số đạt benchmark`);
  if (vals.ads_spend && vals.ads_budget) parts.push(`chi tiêu quảng cáo bằng <b>${nf((vals.ads_spend / vals.ads_budget) * 100, 0)}%</b> ngân sách`);
  else if (vals.ads_spend) parts.push(`chi tiêu quảng cáo <b>${fmt(vals.ads_spend, "vnd", true)}</b>`);
  if (!parts.length) return "Kỳ này mới có một phần số liệu, xem chi tiết bên dưới.";
  const s = parts.join(", ");
  return s.charAt(0).toUpperCase() + s.slice(1) + ".";
}

// ---------- dải chỉ số ----------
function spark(series, color, W = 220, H = 46) {
  const pts = series.filter((x) => x !== undefined);
  if (pts.length < 2) return `<svg class="sp" width="100%" height="${H}" aria-hidden="true"></svg>`;
  const min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1;
  const step = W / Math.max(1, series.length - 1);
  const xy = series.map((v, i) => (v === undefined ? null : [i * step, H - 4 - ((v - min) / span) * (H - 14)])).filter(Boolean);
  const d = xy.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const area = d + ` L${xy[xy.length - 1][0].toFixed(1)} ${H} L${xy[0][0].toFixed(1)} ${H} Z`;
  const gid = "g" + Math.random().toString(36).slice(2, 8);
  return `<svg class="sp" width="100%" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".22"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#${gid})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}
const seriesOf = (hist, idx, proj, id, n = 8) => hist.slice(Math.max(0, idx - n + 1), idx + 1).map((h) => pv(h, proj)[id]);

function kpiCell(k, vals, prev, series) {
  const c = COLORS[k.group], v = vals[k.id], s = status(k, v);
  let meta = "";
  if (k.id === "ads_spend" && vals.ads_budget) meta = `trên ngân sách ${fmt(vals.ads_budget, "vnd", true)}`;
  else if (s) meta = `<span class="pill ${s.cls}">${s.txt}</span>`;
  else if (k.benchmark && !k.benchmark.compare && v !== undefined) meta = "Benchmark Mỹ, chỉ tham khảo";
  else if (v === undefined) meta = "Chưa có số kỳ này";
  return `<div class="kpi"><div class="n">${icon(k.group, c, 15)}${esc(k.name.replace(" (VND)", ""))}</div>
<div class="v">${bigNum(v, k.unit)}</div><div class="m">${deltaHtml(k, v, prev[k.id], true)} ${meta}</div>${spark(series, c)}</div>`;
}

// ---------- đối chiếu benchmark ----------
function bench(vals) {
  const comp = KPIS.filter((k) => k.benchmark && k.benchmark.compare);
  const items = comp.map((k) => ({ k, r: ratio(k, vals[k.id]) })).filter((x) => x.r !== null).sort((a, b) => a.r - b.r);
  const ok = items.filter((x) => x.r >= 1).length, warn = items.length - ok, none = comp.length - items.length;
  const R = 62, C = 2 * Math.PI * R;
  let off = 0;
  const seg = (n, col) => {
    if (!n) return "";
    const len = (n / comp.length) * C;
    const s = `<circle r="${R}" cx="80" cy="80" fill="none" stroke="${col}" stroke-width="14" stroke-dasharray="${Math.max(0, len - 3)} ${C - len + 3}" stroke-dashoffset="${-off}" transform="rotate(-90 80 80)"/>`;
    off += len;
    return s;
  };
  const ring = `<div class="score"><svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label="${ok} đạt, ${warn} dưới benchmark, ${none} chưa có số">
<circle r="${R}" cx="80" cy="80" fill="none" stroke="#EEF2F8" stroke-width="14"/>${seg(ok, "#78BE20")}${seg(warn, "#E4002B")}
<text x="80" y="84" text-anchor="middle" font-size="36" font-weight="800" fill="#13203A">${ok}<tspan font-size="18" font-weight="600" fill="#5F6B80">/${comp.length}</tspan></text>
<text x="80" y="106" text-anchor="middle" font-size="12" fill="#5F6B80">đạt benchmark</text></svg>
<ul><li><i style="background:#78BE20"></i>Đạt<b>${ok}</b></li><li><i style="background:#E4002B"></i>Dưới benchmark<b>${warn}</b></li><li><i style="background:#EEF2F8;border:1px solid #D5DDE8"></i>Chưa có số<b>${none}</b></li></ul></div>`;
  const MAX = 1.5;
  const pos = (r) => (Math.min(r, MAX) / MAX) * 100;
  const rows = items.length
    ? items.map(({ k, r }) => `<div class="bl"><div class="nm">${esc(k.name)}<small>${fmt(vals[k.id], k.unit)} so với ${nf(k.benchmark.value)}%</small></div>
<div class="track" title="${esc(k.benchmark.source)}"><div class="fill ${r >= 1 ? "ok" : "warn"}" style="width:${Math.max(2, pos(r))}%"></div><div class="mk" style="left:calc(${pos(1)}% - 1px)"></div></div>
<div class="pc">${nf(r * 100, 0)}%<small>${r >= 1 ? "vượt" : "còn thiếu"} ${nf(Math.abs(r - 1) * 100, 0)}%</small></div></div>`).join("") +
      `<div class="axis"><span></span><span><em style="left:0;transform:none">0%</em><em class="g" style="left:${pos(1)}%">Mức benchmark</em><em style="right:0;left:auto;transform:none">150% trở lên</em></span><span></span></div>`
    : `<div class="empty" style="margin:0">Kỳ này chưa có chỉ số tỷ lệ nào để so với benchmark.</div>`;
  return `<section class="panel"><h2>Đối chiếu benchmark</h2><p class="hint">Mỗi thanh là kết quả kỳ này tính theo phần trăm của mức benchmark ngành; vạch vàng là mức benchmark. Chỉ số càng thấp càng tốt (tỷ lệ hủy đăng ký) đã được quy đổi chiều. Chỉ số chi phí không chấm vì benchmark là USD tại Mỹ.</p>
<div class="bench">${ring}<div class="bullets">${rows}</div></div></section>`;
}

// ---------- so sánh dự án ----------
function compare(cur, prev, proj, period) {
  const rows = PROJECTS.filter((p) => p.id !== "ALL").concat(PROJECTS.filter((p) => p.id === "ALL"));
  const head = COMPARE_IDS.map((id) => `<th>${esc(K(id).name.replace(" (VND)", ""))}</th>`).join("");
  const body = rows.map((p) => {
    const v = pv(cur, p.id), pr = pv(prev, p.id);
    const cells = COMPARE_IDS.map((id) => {
      const k = K(id), s = status(k, v[id]);
      return `<td><span class="cell ${s ? s.cls : ""}">${fmt(v[id], k.unit, true)}</span>${deltaHtml(k, v[id], pr[id], true)}</td>`;
    }).join("");
    return `<tr class="${p.id === proj ? "on" : ""}${p.id === "ALL" ? " total" : ""}"><td class="pn"><a href="${link(p.id, period)}"><i style="background:${p.color}"></i><span>${esc(p.short)}<small>${esc(p.desc)}</small></span></a></td>${cells}</tr>`;
  }).join("");
  return `<section class="panel"><h2>So sánh các dự án, kỳ ${esc(label(period))}</h2><p class="hint">Bấm tên dự án để xem riêng. Ô tô xanh là đạt benchmark, tô đỏ là dưới benchmark. Mũi tên là thay đổi so với kỳ trước của chính dự án đó.</p>
<div class="tablewrap"><table class="cmp"><thead><tr><th>Dự án</th>${head}</tr></thead><tbody>${body}</tbody></table></div></section>`;
}

function trend(hist, idx, proj) {
  const win = hist.slice(Math.max(0, idx - 11), idx + 1);
  const items = KPIS.filter((k) => k.highlight).map((k) => {
    const series = win.map((h) => pv(h, proj)[k.id]);
    return `<div class="tr"><div class="n">${esc(k.name)}</div><div class="v">${fmt(series[series.length - 1], k.unit, true)}</div>${spark(series, COLORS[k.group], 200, 36)}</div>`;
  }).join("");
  return `<section class="panel"><h2>Xu hướng chỉ số nổi bật</h2><p class="hint">${win.length > 1 ? `Từ kỳ ${esc(label(win[0].period))} đến kỳ ${esc(label(win[win.length - 1].period))}` : "Đường xu hướng sẽ hiện khi có số từ hai kỳ trở lên"}</p><div class="trend">${items}</div></section>`;
}

function sources() {
  const seen = new Map();
  for (const k of KPIS) if (k.benchmark && !seen.has(k.benchmark.url)) seen.set(k.benchmark.url, { ...k.benchmark, color: COLORS[k.group] });
  const li = [...seen.values()].map((b) => `<li style="--c:${b.color}"><a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(b.source)}</a><span>${esc(b.period)}</span></li>`).join("");
  return `<section class="panel" id="nguon" style="margin-top:24px"><h2>Nguồn benchmark</h2><p class="hint">Kiểm lại ngày ${CHECKED_ON}</p><ul class="src">${li}
<li style="--c:${COLORS.web}"><a href="https://support.google.com/analytics/answer/12195621" target="_blank" rel="noopener">Google Analytics Help</a><span>Định nghĩa chỉ số GA4, không dùng benchmark ngoài</span></li></ul></section>`;
}

function tables(vals, prev) {
  let out = `<div class="filters"><h2>Bảng chi tiết</h2><label><input type="checkbox" id="fWarn" data-filter> Chỉ xem chỉ số dưới benchmark</label><label><input type="checkbox" id="fEmpty" data-filter> Ẩn chỉ số chưa có số</label></div>`;
  for (const g of GROUPS) {
    const c = COLORS[g.id];
    out += `<div class="gtable"><h3 class="sec" id="${g.id}" style="--c:${c}"><span class="ic">${icon(g.id, c, 16)}</span>${esc(g.name)}</h3>
<table><thead><tr><th style="width:28%">Chỉ số</th><th style="width:16%">Thực tế</th><th style="width:30%">Benchmark</th><th>Nguồn</th></tr></thead><tbody>`;
    for (const k of KPIS.filter((x) => x.group === g.id)) {
      const s = status(k, vals[k.id]);
      const b = k.benchmark;
      out += `<tr data-st="${s ? s.cls : "none"}" data-has="${vals[k.id] === undefined ? 0 : 1}"><td><b>${esc(k.name)}</b><div class="def">${esc(k.def)}${k.docUrl ? ` <a href="${esc(k.docUrl)}" target="_blank" rel="noopener">Định nghĩa gốc</a>` : ""}</div></td>
<td class="num">${fmt(vals[k.id], k.unit)}${s ? `<br><span class="pill ${s.cls}">${s.txt}</span>` : ""}${deltaHtml(k, vals[k.id], prev[k.id])}</td>
<td>${b ? esc(b.label) : `<span class="def">Không dùng benchmark ngoài, theo dõi xu hướng giữa các kỳ.</span>`}</td>
<td class="def">${b ? `<a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(b.source)}</a><br>${esc(b.period)}` : "–"}</td></tr>`;
    }
    out += `</tbody></table></div>`;
  }
  return out;
}

// ---------- trang ----------
export function renderDashboard(hist, p, proj = "ALL", sync = null) {
  const { cur, prev, idx } = pick(hist, p);
  const vals = pv(cur, proj), pr = pv(prev, proj);
  const pj = P(proj);
  const period = cur ? cur.period : "";
  const top = `<div class="top">${tabs(proj, period)}${periodSelect(hist, cur, proj, "/")}
<form method="post" action="/sync?months=12&back=${encodeURIComponent(link(proj, period))}" style="margin:0"><button class="btn" type="submit" title="Lấy lại số 12 tháng từ GA4, Google Sheets và Meta">${icon("sync", "currentColor", 15)}Đồng bộ ngay</button></form></div>`;
  const syncLine = sync
    ? `Đồng bộ lần cuối lúc ${esc(vnTime(sync.at))}${sync.ok ? "" : `. <span class="err" title="${esc(sync.errors.join("; "))}">${sync.errors.length} lỗi: ${esc(sync.errors[0].slice(0, 70))}${sync.errors[0].length > 70 ? "…" : ""}</span>`}`
    : "Chưa đồng bộ với Google lần nào";
  let c = `<section class="hero" style="--acc:${pj.accent}"><div class="hero-head"><h1>${esc(pj.id === "ALL" ? "Tất cả dự án" : pj.short)}<span>${esc(pj.id === "ALL" ? "Báo cáo digital" : pj.desc)}${cur ? ", " + esc(monthName(period)) : ""}</span></h1>
<div><p class="lead">${heroSummary(vals, cur, pj)}</p><div class="syncline">${syncLine}</div></div></div>${ribbon(vals, pj.accent)}</section>`;
  if (cur && !Object.keys(vals).length) c += `<div class="empty">Kỳ ${esc(label(period))} chưa có số cho ${esc(pj.short)}. Chọn kỳ khác, hoặc vào <a href="/edit?proj=${proj}&p=${period}">Cập nhật số</a>.</div>`;
  c += `<div class="strip">${STRIP_IDS.map((id) => kpiCell(K(id), vals, pr, cur ? seriesOf(hist, idx, proj, id) : [])).join("")}</div>`;
  c += bench(vals);
  if (cur) c += compare(cur, prev, proj, period);
  c += cur ? trend(hist, idx, proj) : `<section class="panel"><h2>Xu hướng chỉ số nổi bật</h2><p class="hint">Đường xu hướng sẽ hiện khi có số từ hai kỳ trở lên</p></section>`;
  c += tables(vals, pr);
  c += sources();
  c += `<p class="note">Số WordStream là dữ liệu chiến dịch tại Mỹ; chi phí tính bằng USD nên chỉ để tham khảo. Tỷ lệ mở email bị ảnh hưởng bởi Apple Mail Privacy Protection. Dự án "Khác" trong file tổng quảng cáo được tính vào VEC. Tỷ lệ từ lượt nhấp quảng cáo sang phiên trên web chỉ để tham khảo vì hai số đến từ hai hệ thống khác nhau.${cur ? ` Số kỳ này cập nhật lúc ${esc(vnTime(cur.updatedAt))} (${cur.by === "google" ? "tự động từ Google" : cur.by === "api" ? "tự động" : "nhập tay"}).` : ""}</p>`;
  return shell("VEC báo cáo digital, " + pj.short, { proj, period, page: "home" }, top, c);
}

export function renderEdit(hist, p, proj = "ALL") {
  const { cur } = pick(hist, p);
  const now = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7);
  const period = p || (cur ? cur.period : now);
  const vals = pv(hist.find((h) => h.period === period), proj);
  const top = `<div class="top"><a class="btn" href="${link(proj, period)}">Về dashboard</a></div>`;
  const opts = PROJECTS.map((x) => `<option value="${x.id}"${x.id === proj ? " selected" : ""}>${esc(x.short)}, ${esc(x.desc)}</option>`).join("");
  let c = `<form class="edit" method="post" action="/api/actuals"><section class="panel"><h2>Cập nhật số</h2><p class="hint">Phần trăm nhập số (3,5 nghĩa là 3,5%). Tiền nhập VND. Ô để trống thì giữ số cũ. "Tất cả dự án" là số tổng và nhập riêng, vì tỷ lệ không cộng dồn được.</p>
<div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center">
<label><b>Dự án</b> &nbsp;<select name="project" onchange="location='/edit?proj='+this.value+'&p='+document.querySelector('[name=period]').value">${opts}</select></label>
<label><b>Kỳ báo cáo (YYYY-MM)</b> &nbsp;<input type="text" name="period" value="${esc(period)}" pattern="\\d{4}-(0[1-9]|1[0-2])" required></label></div></section>`;
  for (const g of GROUPS) {
    const col = COLORS[g.id];
    c += `<h3 class="sec" style="--c:${col}"><span class="ic">${icon(g.id, col, 16)}</span>${esc(g.name)}</h3><table><tbody>`;
    for (const k of KPIS.filter((x) => x.group === g.id)) {
      c += `<tr><td style="width:50%"><label for="f_${k.id}"><b>${esc(k.name)}</b></label><div class="def">${esc(k.def)}</div></td><td><input type="text" inputmode="decimal" id="f_${k.id}" name="${k.id}" value="${vals[k.id] ?? ""}"> ${k.unit === "pct" ? "%" : k.unit === "vnd" ? "VND" : ""}</td></tr>`;
    }
    c += `</tbody></table>`;
  }
  c += `<p><button class="btn primary" type="submit">Lưu số</button></p></form>`;
  return shell("Cập nhật số, VEC báo cáo digital", { proj, period, page: "edit" }, top, c);
}
