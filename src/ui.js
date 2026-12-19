// Giao diện dashboard, bám theo 2 ảnh tham khảo của người dùng (18/12/2026):
// 1) dashboard pastel nền gradient xanh, khung cửa sổ kính, sidebar trái, thẻ KPI icon pastel có phần đáy xanh nhạt,
//    khối phân tích có vòng tròn + hộp nhận xét xanh lá, cột pastel có viền đỉnh và nhãn %.
// 2) dashboard phân tích có cây lọc bên trái, thẻ chỉ số cốt lõi có sparkline, sơ đồ chuyển đổi dạng sankey, bảng chi tiết.
// Chữ: Be Vietnam Pro (hỗ trợ tiếng Việt), dự phòng Arial.
import { KPIS, GROUPS, PROJECTS, CHECKED_ON, SOURCES } from "./kpis.js";

const COLORS = { ads: "#0072CE", web: "#2E8BD8", google: "#5E9E16", meta: "#E08E00", organic: "#2bbf9a", email: "#E4002B", event: "#B9975B" };
const CARD_IDS = ["ads_spend", "ads_clicks", "fb_ctr_traffic", "fb_cpl", "ga_users"];
const SHORT = { ads_spend: "Chi QC", ads_clicks: "Lượt nhấp", fb_ctr_traffic: "CTR traffic", fb_cpl: "CPL Meta", ga_users: "Người dùng web", ev_registrations: "Đăng ký" };
const CORE_IDS = ["fb_ctr_traffic", "fb_cvr_lead", "gg_ctr", "ga_engagement_rate", "em_open"];
const COMPARE_IDS = ["ads_spend", "ads_clicks", "fb_cpl", "ga_users", "ev_registrations"];
const FUNNEL = [
  ["ads_impressions", "Hiển thị quảng cáo"],
  ["ads_clicks", "Nhấp quảng cáo"],
  ["ga_engaged_sessions", "Phiên tương tác web"],
  ["ga_key_events", "Key events"],
  ["ev_registrations", "Đăng ký tham quan"],
];

const ICONS = {
  ads: '<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/>',
  web: '<path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/><circle cx="12" cy="12" r="9"/>',
  google: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  meta: '<path d="M4 15V9a1 1 0 0 1 1-1h3l7-4v16l-7-4H5a1 1 0 0 1-1-1Z"/><path d="M19 9a4 4 0 0 1 0 6"/>',
  organic: '<path d="M12 21c-4-3-7-6.5-7-10a7 7 0 0 1 14 0c0 3.5-3 7-7 10Z"/><path d="M12 8v6M9 11h6"/>',
  mix: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  event: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 15h3"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/>',
  book: '<path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3Z"/><path d="M4 17a3 3 0 0 1 3-3h11"/>',
  arrow: '<path d="M7 17 17 7M8 7h9v9"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.5 2.9 1-6.1L3.2 9.5l6.1-.9Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.9-3M4 13a8 8 0 0 0 14.9 3"/><path d="M5 3v5h5M19 21v-5h-5"/>',
};
export const icon = (name, color = "currentColor", size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const nf = (v, d = 2) => v.toLocaleString("vi-VN", { maximumFractionDigits: d });
const label = (p) => (p ? p.slice(5) + "/" + p.slice(0, 4) : "");
const K = (id) => KPIS.find((k) => k.id === id);
export const P = (id) => PROJECTS.find((p) => p.id === id) || PROJECTS[0];
const groupOf = (k) => GROUPS.find((g) => g.id === k.group);
const pv = (h, proj) => (h && h.projects && h.projects[proj]) || {};
export const vnTime = (t) => new Date(t).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });

export function fmt(v, unit, short) {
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

// % hoàn thành mục tiêu: chỉ số càng thấp càng tốt (chi phí) thì đảo chiều.
function done(k, v, t) {
  if (v === undefined || t === undefined || !t || !v) return null;
  return k.better === "down" ? t / v : v / t;
}
const tOf = (targets, period, proj) => (targets && targets[period] && targets[period][proj]) || {};
function doneHtml(k, v, t, cls = "tg") {
  const d = done(k, v, t);
  if (d === null) return "";
  const good = k.better === null ? null : d >= 1;
  return `<span class="${cls} ${good === null ? "" : good ? "ok" : "warn"}">Mục tiêu ${nf(d * 100, 0)}%</span>`;
}

function pick(hist, p) {
  if (!hist.length) return { cur: null, prev: null, idx: -1 };
  let i = p ? hist.findIndex((h) => h.period === p) : hist.length - 1;
  if (i < 0) i = hist.length - 1;
  return { cur: hist[i], prev: i > 0 ? hist[i - 1] : null, idx: i };
}
const link = (proj, period, hash = "") => `/?proj=${proj}${period ? "&p=" + period : ""}${hash}`;

// ---------- khung trang (ảnh 1: cửa sổ kính trên nền gradient xanh) ----------
export function shell(title, state, crumb, actions, content) {
  const { proj, period, page } = state;
  const q = `?proj=${proj}${period ? "&p=" + period : ""}`;
  const PATH = { home: "/", campaigns: "/campaigns", ads: "/ads", mix: "/mix", edit: "/edit" };
  const sub = page === "home" ? `<div class="sub">${GROUPS.map((g) => `<a href="#${g.id}" data-open="detail" data-to="${g.id}">${esc(g.name)}</a>`).join("")}</div>` : "";
  const vt = (id, ic, name, desc) => `<a class="nav vt${page === id ? " on" : ""}" href="${PATH[id]}${q}"${page === id ? ' aria-current="page"' : ""}><span class="vti">${icon(ic, "currentColor", 16)}</span><span class="nt">${name}<small>${desc}</small></span></a>`;
  const tabs = PROJECTS.map((p) => `<a class="htab${p.id === proj ? " on" : ""}" href="${PATH[page] || "/"}?proj=${p.id}${period ? "&p=" + period : ""}"${p.id === proj ? ' aria-current="true"' : ""}><span class="pdot" style="background:${p.color}"></span>/ ${esc(p.short)}</a>`).join("");
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive"><title>${esc(title)}</title>
<meta name="description" content="Dashboard nội bộ theo dõi chỉ số digital của Trung tâm Triển lãm Việt Nam (VEC): quảng cáo, website, email, đăng ký tham quan theo từng dự án.">
<meta name="theme-color" content="#0072CE"><meta name="application-name" content="VEC Digital"><meta name="apple-mobile-web-app-title" content="VEC Digital">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website"><meta property="og:site_name" content="VEC Digital"><meta property="og:locale" content="vi_VN"><meta property="og:title" content="VEC Digital, dashboard chỉ số digital">
<meta property="og:description" content="Dashboard nội bộ của Phòng Marketing, Trung tâm Triển lãm Việt Nam. Cần mật khẩu để xem."><meta property="og:image" content="https://vec-kpi-dashboard.marketingvec-global.workers.dev/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body class="pg-${page}${["home", "campaigns", "ads"].includes(page) ? " fit" : ""}">
<div class="win">
<header class="hdr"><a class="brand" href="${link("ALL", period)}" aria-label="VEC Digital, về trang tổng"><img class="vlogo" src="/logo-vec.png" width="60" height="50" alt="VEC"><span>Digital</span></a><nav class="htabs" aria-label="Dự án">${tabs}</nav></header>
<div class="body"><aside aria-label="Trang">
<p class="vgrp">Báo cáo</p>
${vt("home", "grid", "Tổng quan", "Chỉ số nổi bật theo dự án")}${sub}
${vt("mix", "mix", "Trả phí + Tự nhiên", "Gộp quảng cáo và tự nhiên")}
<p class="vgrp">Hiệu quả quảng cáo</p>
${vt("campaigns", "flag", "Chiến dịch", "Đánh giá từng chiến dịch")}
${vt("ads", "layers", "Quảng cáo", "Tiếp tục, dừng hay tối ưu")}
<p class="vgrp">Dữ liệu</p>
${vt("edit", "edit", "Cập nhật số", "Nhập tay hoặc qua MCP")}
<p class="foot">Benchmark kiểm lại ngày ${CHECKED_ON}</p></aside>
<main class="main"><div class="bar"><span class="crumb">${icon("grid", "#5b6578", 16)}${crumb}${icon("star", "#5b6578", 14)}</span><span class="acts">${actions}</span></div>
<div class="content">${content}</div></main></div></div>
<script>${JS}</script></body></html>`;
}

const JS = `
(function(){
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
// bộ lọc bảng chi tiết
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
}
// ngăn trượt chi tiết
var dr=document.getElementById('detail'),last=null;
function open(to){ if(!dr)return; last=document.activeElement; dr.hidden=false; requestAnimationFrame(function(){dr.classList.add('on')});
  var t=to&&document.getElementById(to); var pnl=dr.querySelector('.dpanel'); if(t){pnl.scrollTop=t.offsetTop-12}else{pnl.scrollTop=0}
  dr.querySelector('.dclose').focus(); }
function close(){ if(!dr)return; dr.classList.remove('on'); setTimeout(function(){dr.hidden=true},reduce?0:280); if(last)last.focus(); }
document.addEventListener('click',function(e){
  var o=e.target.closest('[data-open]'); if(o){e.preventDefault();open(o.getAttribute('data-to'));return}
  if(e.target.closest('[data-close]')){e.preventDefault();close()}
});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&dr&&!dr.hidden)close()});
if(location.hash==='#detail')open();
// số đếm lên khi mở trang
if(!reduce){
  document.querySelectorAll('.card .v,.cc .v').forEach(function(el){
    var txt=el.textContent,m=txt.match(/[0-9][0-9.]*(,[0-9]+)?/); if(!m)return;
    var raw=m[0],dec=m[1]?m[1].length-1:0,val=parseFloat(raw.replace(/\\./g,'').replace(',','.')); if(!isFinite(val))return;
    var t0=null,dur=1100;
    function step(ts){ if(!t0)t0=ts; var k=Math.min(1,(ts-t0)/dur),e=1-Math.pow(1-k,3);
      el.textContent=txt.replace(raw,(val*e).toLocaleString('vi-VN',{minimumFractionDigits:dec,maximumFractionDigits:dec}));
      if(k<1)requestAnimationFrame(step); else el.textContent=txt; }
    requestAnimationFrame(step);
  });
}
// thứ tự hiện lần lượt
document.querySelectorAll('.dash .card,.dash .panel').forEach(function(el,i){el.style.setProperty('--i',i)});
document.body.classList.add('ready');
})();`;

const CSS = `
:root{--ink:#1a2233;--mute:#6b7487;--line:#e3e9f2;--ok:#2f8a3c;--warn:#d6334a;--blue:#0072CE}
*{box-sizing:border-box}html,body{margin:0}
body{font-family:"Be Vietnam Pro",Arial,Helvetica,sans-serif;color:var(--ink);font-size:13px;line-height:1.45;min-height:100vh;padding:28px;font-variant-numeric:tabular-nums;
background:radial-gradient(900px 600px at 0% 0%,#cfe0f7 0,transparent 60%),radial-gradient(800px 700px at 100% 10%,#b9c9ee 0,transparent 60%),radial-gradient(900px 700px at 30% 100%,#9cc3ec 0,transparent 60%),linear-gradient(135deg,#dce8f7,#6fa6e0 55%,#c9d6ee)}
a{color:var(--blue)}
:focus-visible{outline:2px solid #0072CE;outline-offset:2px;border-radius:6px}
.win{max-width:1480px;margin:0 auto;background:rgba(255,255,255,.55);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.8);border-radius:18px;box-shadow:0 30px 80px rgba(30,70,140,.25);overflow:hidden}
.hdr{display:flex;align-items:center;gap:18px;padding:10px 16px;background:rgba(255,255,255,.85);border-bottom:1px solid var(--line)}
.vlogo{height:50px;width:auto;display:block}
.brand{display:flex;align-items:center;gap:16px;font-weight:700;font-size:17px;color:var(--ink);text-decoration:none;padding-right:16px;border-right:1px solid var(--line)}
.logo{width:28px;height:28px;border-radius:8px;background:#1a2233;display:grid;place-items:center}
.htabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none}
.htab{display:flex;align-items:center;gap:6px;white-space:nowrap;font-size:12.5px;color:#3d4658;text-decoration:none;padding:5px 10px;border-radius:7px;border:1px solid transparent}
.htab:hover{background:#f1f5fb}.htab.on{border-color:var(--line);background:#fff;box-shadow:0 1px 2px rgba(20,40,80,.06);font-weight:600}
.body{display:grid;grid-template-columns:220px minmax(0,1fr)}
aside{background:linear-gradient(180deg,rgba(236,244,255,.85),rgba(226,238,252,.85));padding:12px 10px;display:flex;flex-direction:column;gap:2px;border-right:1px solid var(--line)}
.nav{display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:9px;color:#2f3849;text-decoration:none;font-size:13px}
.nav .nt{flex:1;min-width:0}.nav small{display:block;font-size:11px;color:var(--mute);line-height:1.25}
.nav:hover{background:rgba(255,255,255,.7)}
.nav.on{background:linear-gradient(90deg,#f1fbb8,#d9f7d2 60%,#cdeffc);font-weight:600}
.vgrp{margin:12px 10px 4px;font-size:11px;color:#6b7487;font-weight:600}.vgrp:first-child{margin-top:2px}
.vt{position:relative;padding:8px 10px}.vt .vti{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;background:rgba(255,255,255,.75);border:1px solid #d6e2f2;color:#3d4658;flex:none}
.vt.on .vti{background:#fff;border-color:#b8d77a;color:#1a2233}.vt.on::before{content:"";position:absolute;left:-10px;top:8px;bottom:8px;width:3px;border-radius:0 3px 3px 0;background:#0072CE}
.tree{display:flex;flex-direction:column;gap:2px;margin:4px 0;padding:6px 0;border-top:1px solid #d6e2f2;border-bottom:1px solid #d6e2f2}
.pdot{width:9px;height:9px;border-radius:3px;flex:none;display:inline-block}
.sub{display:flex;flex-direction:column;margin:0 0 4px 24px;border-left:1px solid #c9d8ec}
.sub a{font-size:12px;color:#4a5466;text-decoration:none;padding:3px 10px}.sub a:hover{color:var(--blue)}
.foot{margin:auto 0 0;padding:10px;font-size:11px;color:var(--mute)}
.main{background:rgba(255,255,255,.9);min-width:0}
.bar{display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.crumb{display:flex;align-items:center;gap:8px;font-size:13px;flex:1;min-width:200px}
.acts{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.lime{display:inline-flex;align-items:center;gap:6px;background:#e4f98e;border:1px solid #d3ec6c;color:#1a2233;border-radius:8px;padding:6px 12px;font:inherit;font-size:12.5px;font-weight:600;text-decoration:none;cursor:pointer}
.pillsel,select{font:inherit;font-size:12.5px;border:1px solid var(--line);background:#fff;border-radius:8px;padding:6px 10px;color:var(--ink)}
.ghost{display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:12.5px;background:#fff;border:1px solid var(--line);border-radius:8px;padding:6px 10px;cursor:pointer;color:var(--ink);text-decoration:none}
.content{padding:12px 16px 20px}
.syncnote{font-size:11.5px;color:var(--mute);margin:0 0 10px}.syncnote .err{color:var(--warn)}

/* thẻ KPI (ảnh 1) */
.cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:10px}
.card{background:#fff;border:1px solid var(--line);border-radius:12px;overflow:hidden;display:flex;flex-direction:column;text-decoration:none;color:inherit}
.card .t{display:flex;gap:10px;align-items:flex-start;padding:10px 10px 8px}
.tile{width:36px;height:36px;border-radius:9px;display:grid;place-items:center;flex:none;border:1.5px solid}
.card .tt{flex:1;min-width:0;font-weight:600;font-size:13.5px;line-height:1.25}.card .tt small{display:block;font-weight:400;font-size:11.5px;color:var(--mute);margin-top:2px}
.card .b{display:flex;align-items:center;gap:10px;padding:10px;margin-top:auto;background:linear-gradient(90deg,#f4f8fe,#e3eefc);border-top:1px solid #e8eff9}
.card .ch{padding:0 10px 8px;flex:1;display:flex;align-items:flex-end}.card .ch svg{display:block;width:100%;height:64px}
.card .v{font-size:22px;font-weight:700;letter-spacing:-.02em;white-space:nowrap}
.card .m{font-size:11px;line-height:1.35;color:#3d4658;min-width:0}
.card .m span{display:block}

/* khối (ảnh 1) */
.row{display:grid;gap:10px;margin-bottom:10px}
.r2{grid-template-columns:minmax(0,.95fr) minmax(0,1.45fr)}
.panel{background:#fff;border:1px solid var(--line);border-radius:12px;overflow:hidden;min-width:0}
.ph{padding:9px 12px;background:linear-gradient(180deg,#f5f9ff,#fff);border-bottom:1px solid #eef2f8;display:flex;justify-content:space-between;gap:10px;align-items:flex-start}
.ph h2{margin:0;font-size:14px;font-weight:600}.ph p{margin:1px 0 0;font-size:11.5px;color:var(--mute)}
.pb{padding:12px}

/* phân tích benchmark: danh sách + vòng tròn + hộp nhận xét */
.risk{display:grid;grid-template-columns:minmax(0,1fr) 190px;gap:8px;align-items:center}
.rl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:14px}
.rl li{display:grid;grid-template-columns:22px 1fr;gap:2px 8px}
.rl .ri{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;border:1.5px solid;margin-top:2px}
.rl b{font-size:15px;font-weight:600}.rl small{display:block;color:var(--mute);font-size:11.5px}
.rl .d{grid-column:2;font-size:11.5px;color:#3d4658}.rl .d i{font-style:normal;font-size:9px;margin-right:3px}
.insight{margin-top:12px;background:linear-gradient(90deg,#e9f9e3,#f2fbef);border-radius:10px;padding:10px 12px;font-size:12px;line-height:1.6}
.insight b{display:block;font-size:13px;margin-bottom:2px}

/* cột pastel (ảnh 1) */
.cols{display:flex;align-items:flex-end;gap:0;height:240px;padding:0 4px}
.col{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch}
.col .p{text-align:center;font-size:17px;font-weight:600;margin-bottom:6px}
.col .f{border-top:2.5px solid;display:flex;align-items:flex-end;justify-content:center;padding-bottom:8px;min-height:34px}
.chip{display:inline-block;font-size:10.5px;padding:1px 8px;border-radius:999px;font-weight:600;white-space:nowrap}
.colleg{display:flex;gap:0;padding:8px 4px 0}
.colleg div{flex:1;min-width:0;text-align:center;font-size:11px;color:#3d4658;line-height:1.3;padding:0 3px}
.colleg svg{vertical-align:-3px;margin-right:3px}
.bline{position:relative}.bline .bm{position:absolute;left:0;right:0;border-top:1.5px dashed #9aa8bd;pointer-events:none}
.bline .bm span{position:absolute;right:4px;top:-17px;font-size:10.5px;color:var(--mute);background:#fff;padding:0 4px;border-radius:4px}

/* tổng quan dữ liệu (ảnh 2): chỉ số cốt lõi + sơ đồ chuyển đổi */
.sec2{font-size:13px;font-weight:600;margin:2px 0 8px}
.core{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:14px}
.cc{border:1px solid var(--line);border-radius:10px;padding:10px 10px 0;background:linear-gradient(180deg,#fff,#f8fbff)}
.cc .n{font-size:12px;color:#3d4658}.cc .row1{display:flex;align-items:flex-end;justify-content:space-between;gap:6px;margin-top:4px}
.cc .v{font-size:22px;font-weight:600}.cc .cmpv{font-size:10.5px;color:var(--mute);text-align:right;line-height:1.5}
.up{color:var(--ok)}.dn{color:var(--warn)}
.tg.ok{color:var(--ok)}.tg.warn{color:var(--warn)}.delta.tg{font-weight:600}
.card .m b{font-weight:600}.card .b{position:relative}.prog{position:absolute;left:10px;right:10px;bottom:5px;height:3px;border-radius:3px;background:#d7e3f3;overflow:hidden}.prog i{display:block;height:100%;background:#7aa7d9}.prog i.ok{background:#43a047}.prog i.warn{background:#ef5350}
.sankey{width:100%;height:auto;display:block}

/* bảng (ảnh 2) */
.tools{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.tools label{display:flex;gap:6px;align-items:center;font-size:12px;cursor:pointer;border:1px solid var(--line);border-radius:8px;padding:5px 10px;background:#fff}
table{width:100%;border-collapse:collapse}
th,td{text-align:left;padding:9px 10px;border-bottom:1px solid #eef2f7;vertical-align:top}
th{background:#f7f9fc;font-size:12px;color:#4a5466;font-weight:600;white-space:nowrap}
tbody tr:hover td{background:#fafcff}
.tablewrap{overflow-x:auto}
.cmp td{white-space:nowrap}
.lname{font-weight:600;color:#118a7e;text-decoration:none}.lname:hover{text-decoration:underline}
.lsub{display:block;font-size:11.5px;color:var(--mute);font-weight:400}
.cmp tr.on td{background:#f3f8ff}.cmp tr.total td{font-weight:600;background:#fbfcfe}
.val{font-weight:500}.val.ok{color:var(--ok)}.val.warn{color:var(--warn)}
.delta{display:block;font-size:11px;color:var(--mute);white-space:nowrap}.delta.ok{color:var(--ok)}.delta.warn{color:var(--warn)}
.tag{display:inline-block;font-size:10.5px;font-weight:600;padding:0 6px;border-radius:4px;margin-left:4px;vertical-align:1px}
.tag.ok{background:#e3f6e5;color:var(--ok)}.tag.warn{background:#fde7ea;color:var(--warn)}
.gtable{margin-top:12px}
.gh{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;margin:0 0 6px}
.gtable .panel{border-radius:10px}
td.num{white-space:nowrap;font-weight:600}.def{color:var(--mute);font-size:11.5px;font-weight:400}
.empty{border:1px dashed #b9cbe3;background:#f8fbff;padding:12px 14px;border-radius:10px;margin-bottom:10px;font-size:13px}
input[type=text]{width:170px;padding:7px 10px;border:1px solid var(--line);border-radius:8px;font:inherit}
.note{color:var(--mute);font-size:11.5px;margin:14px 0 0}

/* tinh chỉnh hoàn thiện: hover, chuyển động một lần khi tải, trạng thái đồng bộ gọn */
.syncnote{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dotst{width:7px;height:7px;border-radius:50%;background:#aab4c4;display:inline-block}.dotst.ok{background:#43a047}.dotst.warn{background:#ef5350}
details.err{color:var(--warn)}details.err summary{cursor:pointer;font-weight:600}details.err ul{margin:4px 0 0;padding-left:18px;color:#7a2531;max-width:90ch}
.card,.cc,.panel{transition:box-shadow .18s ease,transform .18s ease,border-color .18s ease}
.card:hover,.cc:hover{transform:translateY(-2px);box-shadow:0 10px 24px rgba(30,70,140,.10);border-color:#cfdcee}
.card .v,.cc .v{font-weight:650;letter-spacing:-.025em;font-feature-settings:"tnum" 1}
.ph h2{letter-spacing:-.01em}
.cols:hover .col{opacity:.55}.cols .col{transition:opacity .15s ease}.cols .col:hover{opacity:1}
.col .f{transform-origin:bottom;animation:rise .7s cubic-bezier(.2,.7,.2,1) both}
.card .ch rect{transform-box:fill-box;transform-origin:bottom;animation:rise .6s cubic-bezier(.2,.7,.2,1) both}
@keyframes rise{from{transform:scaleY(0)}to{transform:scaleY(1)}}
.cmp tbody tr td{transition:background .12s ease}
.htab,.nav,.ghost,.lime{transition:background .15s ease,border-color .15s ease}
.lime:hover{background:#d8f56a}.ghost:hover{border-color:#b9c8dc}
@media (prefers-reduced-motion:reduce){.col .f,.card .ch rect{animation:none}.card:hover,.cc:hover{transform:none}}

/* ===== vừa một màn hình (máy tính) ===== */
@media (min-width:1100px) and (min-height:640px){
  html,body.fit{height:100%}
  body.fit{padding:14px;overflow:hidden}
  .fit .win{height:calc(100vh - 28px);display:flex;flex-direction:column;max-width:1760px}
  .fit .body{flex:1;min-height:0}
  .fit aside{overflow:auto}
  .fit .main{display:flex;flex-direction:column;min-height:0}
  .fit .content{flex:1;min-height:0;padding:10px 14px 14px;display:flex;flex-direction:column}
  .fit .empty{margin-bottom:8px;padding:8px 12px}
  .dash{flex:1;min-height:0;display:grid;grid-template-rows:auto minmax(0,1.05fr) minmax(0,1fr);gap:10px}
  .dash .cards,.dash .row{margin:0;min-height:0}
  .dash .panel{display:flex;flex-direction:column;min-height:0}
  .dash .pb{flex:1;min-height:0;display:flex;flex-direction:column}
  .dash .ph{padding:7px 12px}
  .dash .card .ch svg{height:clamp(30px,5.2vh,64px)}
  .dash .card .t{padding:8px 10px 6px}.dash .card .b{padding:8px 10px 10px}
  /* phân tích benchmark */
  .dash .risk{flex:1;min-height:0;grid-template-columns:minmax(0,1fr) minmax(0,46%)}
  .dash .risk svg{width:100%;height:100%;max-height:200px}
  .dash .rl{gap:min(12px,1.4vh)}
  .dash .insight{margin-top:8px;padding:7px 10px;line-height:1.5}
  /* cột */
  .dash .colsw{overflow:hidden}
  .dash .cols{flex:1;height:auto;min-height:0}
  .dash .colleg div{font-size:10.5px}
  /* hành trình */
  .r3{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}
  .dash .core{gap:8px;margin-bottom:8px}
  .dash .cc{padding:7px 8px 0}.dash .cc .v{font-size:17px}.dash .cc .n{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dash .sk{flex:1;min-height:0}.dash .sk svg{width:100%;height:100%}
  /* bảng dự án */
  .cmpp .tablewrap{flex:1;min-height:0;overflow:auto}
  .cmpp th,.cmpp td{padding:6px 6px;font-size:11.5px}.cmpp .lsub{display:none}
}

@media (min-width:1100px) and (min-height:640px){
  .dash .rl li{grid-template-columns:22px auto 1fr;align-items:center}
  .dash .rl li > span:nth-child(2){display:flex;align-items:baseline;gap:6px}.dash .rl small{display:inline}
  .dash .rl .d{grid-column:3;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dash .risk{grid-template-columns:minmax(0,1fr) minmax(0,38%)}
  .dash .risk svg{max-height:min(170px,100%)}
  .dash .colleg div{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
  .dash .colleg svg{display:none}
  .dash .cc{padding:5px 8px}.dash .cc svg{display:none!important}.dash .cc .row1{margin-top:0;align-items:baseline;justify-content:flex-start;gap:6px}.dash .cc .cmpv br,.dash .cc .cmpv > span:last-child{display:none}.dash .cc .cmpv{text-align:left}
  .cmpp td .delta{display:inline;margin-left:4px}
  .cmpp tr td{white-space:nowrap}
}

@media (min-width:1100px) and (min-height:640px){
  .fit .bar{flex-wrap:nowrap}.fit .crumb{min-width:0;flex:0 1 auto}.fit .acts{flex-wrap:nowrap;margin-left:auto}
  .dash .risk{overflow:hidden}
}
@media (min-width:1100px) and (max-width:1560px) and (min-height:640px){
  .chipst .lbl{display:none}
}
@media (min-width:1100px) and (min-height:640px) and (max-height:860px){
  .dash .insight{display:none}.dash .rl .d{display:none}
  .dash .core{display:none}
  .dash .card .t{padding:6px 10px 4px}.dash .card .tt small{display:none}
  .dash .ph p{display:none}
}
.chipst{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;color:var(--mute);border:1px solid var(--line);border-radius:999px;padding:3px 9px;background:#fff;margin-left:4px;white-space:nowrap}
/* ngăn trượt chi tiết */
.drawer{position:fixed;inset:0;z-index:50}
.drawer .dback{position:absolute;inset:0;background:rgba(20,40,80,.28);backdrop-filter:blur(2px);opacity:0;transition:opacity .28s ease}
.drawer .dpanel{position:absolute;top:12px;right:12px;bottom:12px;width:min(980px,calc(100% - 24px));background:#fff;border-radius:16px;box-shadow:0 30px 80px rgba(20,40,80,.3);overflow:auto;padding:14px 16px;transform:translateX(40px);opacity:0;transition:transform .32s cubic-bezier(.2,.7,.2,1),opacity .25s ease}
.drawer.on .dback{opacity:1}.drawer.on .dpanel{transform:none;opacity:1}
.dclose{position:sticky;top:0;float:right;z-index:2}
.drawer .panel{border:0}
/* chuyển động khi mở trang */
@keyframes enter{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}
@keyframes ringIn{from{opacity:0;transform:rotate(-60deg) scale(.8)}to{opacity:1;transform:none}}
@keyframes reveal{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.ready .dash .card,.ready .dash .panel{animation:enter .6s cubic-bezier(.2,.7,.2,1) both;animation-delay:calc(var(--i,0) * 70ms)}
.ready .risk svg{animation:ringIn 1s cubic-bezier(.2,.7,.2,1) .35s both;transform-origin:center}
.ready .sankey{animation:reveal 1.3s cubic-bezier(.4,.1,.2,1) .5s both}
.ready .cc svg path{animation:reveal 1s ease .6s both}
@media (prefers-reduced-motion:reduce){.ready .dash .card,.ready .dash .panel,.ready .risk svg,.ready .sankey,.ready .cc svg path{animation:none}.drawer .dpanel,.drawer .dback{transition:none}}

/* đánh giá chiến dịch, quảng cáo */
.abadge{display:inline-block;font-size:11.5px;font-weight:600;padding:2px 9px;border-radius:999px;white-space:nowrap;border:1px solid}
.a-stop{background:#fde7ea;color:#b3243a;border-color:#f6c3cb}.a-cre{background:#fff1dc;color:#9a5a00;border-color:#f6d9a8}
.a-bid{background:#e6f0fc;color:#0b5aa6;border-color:#c2d8f3}.a-aud{background:#efe9fb;color:#5a3aa8;border-color:#d8ccf3}
.a-watch{background:#f1f4f8;color:#4a5466;border-color:#dde3ec}.a-keep{background:#e3f6e5;color:#24752f;border-color:#c0e6c5}.a-off{background:#fafbfc;color:#8a94a6;border-color:#e6eaf0}
.rv{display:flex;flex-direction:column;gap:10px;min-height:0}
.rvtop{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.rvk{border:1px solid var(--line);border-radius:10px;padding:6px 12px;background:#fff}.rvk span{display:block;font-size:11.5px;color:var(--mute)}.rvk b{font-size:20px}.rvk small{display:block;font-size:11px;color:var(--mute)}
.rvchips{display:flex;gap:6px;flex-wrap:wrap}
.achip{font:inherit;font-size:12px;border:1px solid;border-radius:999px;padding:4px 11px;cursor:pointer}.achip b{font-weight:700;margin-right:2px}
.achip[aria-pressed=true]{box-shadow:0 0 0 2px #fff,0 0 0 4px currentColor}
.rvsrc{margin:0 0 0 auto;font-size:11.5px;color:var(--mute)}
.rvt{table-layout:fixed}.rvt th{white-space:normal}.rvt td{white-space:normal;vertical-align:top;overflow-wrap:anywhere}.rvt th,.rvt td{padding:8px 8px}.rvt td.num{white-space:nowrap}.rvt td.num .lsub,.rvt td.num .cvr{white-space:normal}
.rvt th{position:sticky;top:0;z-index:1}
.rvt tr[hidden]{display:none}
.why{margin:5px 0 0;padding-left:16px;font-size:11.5px;color:#3d4658;line-height:1.45;max-width:60ch}.why li+li{margin-top:2px}
.evc{width:34%}.rvt th:first-child{width:22%}.rvt th.w-n{width:9.5%}.rvt th.w-s{width:8%}.cvr{display:block;margin-top:6px;font-size:11.5px;color:var(--mute)}.cvr b{font-size:12.5px;color:inherit}.cvr b.up{color:var(--ok)}.cvr b.dn{color:var(--warn)}.need{font-style:normal;color:#b3243a;font-weight:600}
.adn{font-weight:600;display:block}
.tag.aud{background:#efe9fb;color:#5a3aa8;margin-left:2px}
.ubar{position:relative;display:block;width:100%;max-width:96px;height:4px;border-radius:4px;background:#e8eef6;margin:5px 0 3px}.ubar i{display:block;height:100%;border-radius:4px}.ubar i.ok{background:#43a047}.ubar i.warn{background:#ef5350}
.ubar em{position:absolute;left:50%;top:-3px;bottom:-3px;border-left:1.5px solid #1a2233;opacity:.55}
.stack{display:flex;width:100%;max-width:110px;height:8px;border-radius:999px;overflow:hidden;gap:1px;background:#eef2f7}.stack i{display:block;border:0;border-radius:0}.stack i.a-stop{background:#e2475e}.stack i.a-cre{background:#f0a23a}.stack i.a-bid{background:#3d8bdb}.stack i.a-aud{background:#8a6ad8}.stack i.a-watch{background:#b6c0cf}.stack i.a-keep{background:#4caf50}.stack i.a-off{background:#e1e6ee}
.tbars{display:flex;align-items:flex-end;gap:3px;height:28px;width:56px}.tbars i{flex:1;background:#7aa7d9;border-radius:2px 2px 0 0}.tbars i:last-child{background:#0072CE}.tbars i.pt{background:repeating-linear-gradient(45deg,#b9cbe3 0 3px,#dfe8f4 3px 6px)}
.ads{display:grid;grid-template-columns:210px minmax(0,1fr);gap:12px}
.ctabs{display:flex;flex-direction:column;gap:3px;border:1px solid var(--line);border-radius:12px;background:#f7faff;padding:6px;overflow:auto;align-self:start}
.ctab{display:flex;gap:9px;align-items:flex-start;text-align:left;font:inherit;font-size:12.5px;color:#2f3849;background:transparent;border:1px solid transparent;border-radius:9px;padding:8px 9px;cursor:pointer}
.ctab .pdot{margin-top:4px}.ctab small{display:block;font-size:11px;color:var(--mute)}
.ctab:hover{background:#fff}.ctab.on{background:#fff;border-color:#cfdcee;box-shadow:0 1px 3px rgba(20,40,80,.08);font-weight:600}
.rvmain{display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0}
@media (min-width:1100px) and (min-height:640px){
  .fit .rv{flex:1}.fit .ads{flex:1;min-height:0}.fit .ctabs{max-height:100%}
  .fit .rvp{flex:1;min-height:0;display:flex;flex-direction:column}.fit .rvp .tablewrap{flex:1;min-height:0;overflow:auto}
}
@media (max-width:1099px){.ads{grid-template-columns:minmax(0,1fr)}.ctabs{flex-direction:row;overflow-x:auto}.ctab{white-space:nowrap}}

.mix{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.mix>section:nth-child(n+3){grid-column:1/-1}
.mxks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:14px}
.mxk{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:#fff}.mxk span{display:block;font-size:12px;color:var(--mute)}.mxk b{display:block;font-size:24px;margin:2px 0}.mxk small{font-size:11.5px;color:var(--mute)}
.mxbar{display:flex;height:16px;border-radius:999px;overflow:hidden;background:#edf1f6}.mxbar i{display:block;height:100%}
.mxleg{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:10px;font-size:12.5px}.mxleg b{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}.mxleg em{font-style:normal;color:var(--mute)}
.mxdot{display:inline-block;width:10px;height:10px;border-radius:3px;margin:0 4px 0 10px;vertical-align:-1px}
.mxtrend{display:flex;gap:14px;align-items:flex-end;height:170px}.mxcol{flex:1;display:flex;flex-direction:column;align-items:center;height:100%}.mxstack{flex:1;width:100%;max-width:54px;display:flex;flex-direction:column;justify-content:flex-end}.mxstack i{display:block;width:100%}.mxstack i:last-child{border-radius:6px 6px 0 0}.mxcol small{font-size:11px;color:var(--mute);margin-top:4px}
.mxempty{color:var(--mute);font-size:13px;padding:8px 0}
.mxsrc{list-style:none;margin:0;padding:0;display:grid;gap:10px;font-size:13px}.mxsrc li{display:flex;gap:8px;align-items:baseline}.mxsrc li>b{white-space:nowrap}.mxsrc code{background:#f1f4f8;padding:1px 5px;border-radius:4px}
@media (max-width:820px){.mix{grid-template-columns:minmax(0,1fr)}.mxks{grid-template-columns:minmax(0,1fr)}}
@media (max-width:1099px){.cards,.core{grid-template-columns:repeat(3,minmax(0,1fr))}.r2{grid-template-columns:minmax(0,1fr)}}
@media (max-width:820px){body{padding:0}.card .b{flex-direction:column;align-items:flex-start;gap:2px}.brand{white-space:nowrap;font-size:15px}.win{border-radius:0}.body{grid-template-columns:minmax(0,1fr)}aside{display:none}
.cards,.core{grid-template-columns:repeat(2,minmax(0,1fr))}.risk{grid-template-columns:minmax(0,1fr)}.risk svg{margin:0 auto}
.cols,.colleg{min-width:560px}.colsw{overflow-x:auto}.gtable .panel,.cmpw{overflow-x:auto}.gtable table{min-width:720px}.content{padding:10px}}
`;

function periodSelect(hist, cur, proj, path) {
  if (!hist.length) return "";
  const opts = hist.slice().reverse().map((h) => `<option value="${esc(h.period)}"${cur && h.period === cur.period ? " selected" : ""}>Kỳ ${esc(label(h.period))}</option>`).join("");
  return `<select aria-label="Chọn kỳ báo cáo" onchange="location='${path}?proj=${proj}&p='+this.value">${opts}</select>`;
}

// ---------- sparkline ----------
function spark(series, color, W = 200, H = 46) {
  const pts = series.filter((x) => x !== undefined);
  if (pts.length < 2) return `<svg width="100%" height="${H}" aria-hidden="true"></svg>`;
  const min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1;
  const step = W / Math.max(1, series.length - 1);
  const xy = series.map((v, i) => (v === undefined ? null : [i * step, H - 4 - ((v - min) / span) * (H - 12)])).filter(Boolean);
  const d = xy.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const area = d + ` L${xy[xy.length - 1][0].toFixed(1)} ${H} L${xy[0][0].toFixed(1)} ${H} Z`;
  const gid = "g" + Math.random().toString(36).slice(2, 8);
  return `<svg width="100%" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" style="display:block"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".25"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#${gid})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
const seriesOf = (hist, idx, proj, id, n = 8) => hist.slice(Math.max(0, idx - n + 1), idx + 1).map((h) => pv(h, proj)[id]);

// Biểu đồ cột nhỏ trong thẻ: 8 kỳ gần nhất, kỳ đang xem tô đậm.
function miniBars(series, color, period) {
  const n = series.length, vals = series.filter((x) => x !== undefined);
  if (!vals.length) return `<svg viewBox="0 0 200 64" aria-hidden="true"><text x="100" y="36" text-anchor="middle" font-size="11" fill="#8a94a6">Chưa có số các kỳ</text></svg>`;
  const max = Math.max(...vals) || 1, slot = 200 / Math.max(n, 1), w = Math.min(18, slot * 0.6);
  const bars = series.map((v, i) => {
    if (v === undefined) return "";
    const h = Math.max(3, (v / max) * 54), x = i * slot + (slot - w) / 2, last = i === n - 1;
    return `<rect x="${x.toFixed(1)}" y="${(60 - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${color}" fill-opacity="${last ? 0.9 : 0.25}"/>`;
  }).join("");
  return `<svg viewBox="0 0 200 64" preserveAspectRatio="none" role="img" aria-label="Xu hướng ${n} kỳ gần nhất"><line x1="0" x2="200" y1="60.5" y2="60.5" stroke="#e3e9f2"/>${bars}</svg>`;
}

// ---------- thẻ KPI (ảnh 1) ----------
function card(k, vals, prev, period, series, tg = {}) {
  const c = COLORS[k.group], v = vals[k.id], d = deltaPct(v, prev[k.id]);
  const lines = [];
  lines.push(d === null ? "Kỳ trước: –" : `Kỳ trước: ${d >= 0 ? "+" : "−"}${nf(Math.abs(d), 1)}%`);
  const dn = done(k, v, tg[k.id]);
  if (dn !== null) lines.push(`Đạt <b class="${k.better === null ? "" : dn >= 1 ? "up" : "dn"}">${nf(dn * 100, 0)}%</b> mục tiêu ${fmt(tg[k.id], k.unit, true)}`);
  else if (k.id === "ads_spend") lines.push(`Ngân sách: ${fmt(vals.ads_budget, "vnd", true)}`);
  else if (k.benchmark && k.benchmark.compare) lines.push(`Benchmark: ${nf(k.benchmark.value)}%`);
  else if (k.benchmark) lines.push("Benchmark: tham khảo");
  else lines.push(esc(groupOf(k).name));
  return `<a class="card" href="#${k.group}" data-open="detail" data-to="${k.group}"><div class="t"><span class="tile" style="background:${c}14;border-color:${c}55">${icon(k.group, c, 18)}</span>
<span class="tt">${esc(k.name.replace(" (VND)", ""))}<small>${period ? "Kỳ " + esc(label(period)) : "Chưa có kỳ"}</small></span>${icon("arrow", "#5b6578", 15)}</div>
<div class="ch">${miniBars(series || [], c, period)}</div><div class="b"><span class="v">${fmt(v, k.unit, true)}</span><span class="m"><span>${lines[0]}</span><span>${lines[1]}</span></span>${dn !== null ? `<span class="prog" aria-hidden="true"><i class="${k.better === null ? "" : dn >= 1 ? "ok" : "warn"}" style="width:${Math.min(100, dn * 100).toFixed(0)}%"></i></span>` : ""}</div></a>`;
}

// ---------- phân tích benchmark (ảnh 1, khối vòng tròn) ----------
function benchPanel(vals, prevVals) {
  const comp = KPIS.filter((k) => k.benchmark && k.benchmark.compare);
  const count = (vs) => {
    const ok = comp.filter((k) => (ratio(k, vs[k.id]) ?? -1) >= 1).length;
    const warn = comp.filter((k) => { const r = ratio(k, vs[k.id]); return r !== null && r < 1; }).length;
    return { ok, warn, none: comp.length - ok - warn };
  };
  const now = count(vals), before = count(prevVals);
  const hasPrev = comp.some((k) => prevVals[k.id] !== undefined);
  const dl = (a, b) => !hasPrev ? `<i>●</i>Chưa có kỳ trước` : (a === b ? `<i>●</i>Không đổi so kỳ trước` : `<i>${a > b ? "▲" : "▼"}</i>${a > b ? "+" : "−"}${Math.abs(a - b)} so kỳ trước`);
  const rows = [
    ["Đạt benchmark", now.ok, before.ok, "#2f8a3c"],
    ["Dưới benchmark", now.warn, before.warn, "#d6334a"],
    ["Chưa có số", now.none, before.none, "#3b82c4"],
  ].map(([t, n, b, col]) => `<li><span class="ri" style="border-color:${col}55;background:${col}12"><svg width="8" height="8"><circle cx="4" cy="4" r="3" fill="${col}"/></svg></span><span><b>${n} chỉ số</b><small>${t}</small></span><span class="d" title="${dl(n, b).replace(/<[^>]+>/g, "")}">${dl(n, b)}</span></li>`).join("");
  // vòng tròn: viền ngoài theo tỷ lệ, bên trong là các lát pastel
  const R = 78, C = 2 * Math.PI * R, cx = 95, cy = 95;
  let off = 0;
  const arc = (n, col) => { if (!n) return ""; const len = (n / comp.length) * C; const s = `<circle r="${R}" cx="${cx}" cy="${cy}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${Math.max(0, len - 4)} ${C - len + 4}" stroke-dashoffset="${-off}" transform="rotate(-90 ${cx} ${cy})"/>`; off += len; return s; };
  let a0 = -Math.PI / 2;
  const wedge = (n, col) => { if (!n) return ""; const a1 = a0 + (n / comp.length) * 2 * Math.PI, r = 64; const big = a1 - a0 > Math.PI ? 1 : 0;
    const p = n === comp.length ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}"/>` : `<path d="M${cx} ${cy} L${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A${r} ${r} 0 ${big} 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)} Z" fill="${col}"/>`; a0 = a1; return p; };
  const ring = `<svg width="190" height="190" viewBox="0 0 190 190" role="img" aria-label="${now.ok} đạt, ${now.warn} dưới benchmark, ${now.none} chưa có số">
<circle r="${R}" cx="${cx}" cy="${cy}" fill="none" stroke="#edf1f6" stroke-width="5"/>${arc(now.ok, "#43a047")}${arc(now.warn, "#ef5350")}${arc(now.none, "#64a6e8")}
${wedge(now.ok, "#dff3d8")}${wedge(now.warn, "#fde3e6")}${wedge(now.none, "#e5f0fc")}
<text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="22" font-weight="600" fill="#1a2233">${now.ok}/${comp.length}</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11" fill="#4a5466">đạt benchmark</text></svg>`;
  const weak = comp.map((k) => ({ k, r: ratio(k, vals[k.id]) })).filter((x) => x.r !== null && x.r < 1).sort((a, b) => a.r - b.r).slice(0, 2);
  const strong = comp.map((k) => ({ k, r: ratio(k, vals[k.id]) })).filter((x) => x.r !== null && x.r >= 1).sort((a, b) => b.r - a.r).slice(0, 2 - weak.length);
  const ins = weak.map(({ k, r }) => `# ${esc(k.name)}: bằng ${nf(r * 100, 0)}% benchmark`).concat(strong.map(({ k, r }) => `# ${esc(k.name)}: vượt benchmark ${nf((r - 1) * 100, 0)}%`));
  return `<section class="panel"><div class="ph"><div><h2>Phân tích benchmark</h2><p>Số chỉ số tỷ lệ đạt hoặc dưới mức benchmark ngành</p></div></div>
<div class="pb"><div class="risk"><ul class="rl">${rows}</ul>${ring}</div>
<div class="insight"><b>Nhận xét:</b>${ins.length ? ins.join("<br>") : "Kỳ này chưa có chỉ số tỷ lệ nào để so."}</div></div></section>`;
}

// ---------- cột pastel (ảnh 1, khối thống kê) ----------
function barsPanel(vals, prevVals) {
  const items = KPIS.map((k) => ({ k, r: ratio(k, vals[k.id]) })).filter((x) => x.r !== null);
  const head = `<div class="ph"><div><h2>Chỉ số so với benchmark</h2><p>Kết quả tính theo phần trăm của mức benchmark ngành, 100% là bằng benchmark</p></div></div>`;
  if (!items.length) return `<section class="panel">${head}<div class="pb"><div class="empty" style="margin:0">Kỳ này chưa có chỉ số tỷ lệ nào.</div></div></section>`;
  const MAX = Math.max(1.3, ...items.map((x) => x.r)) * 1.08;
  const pal = ["#e8546b", "#7b61d9", "#4caf50", "#f0b429", "#5aa2e6", "#e8546b", "#7b61d9", "#4caf50", "#f0b429"];
  const cols = items.map(({ k, r }, i) => {
    const c = pal[i % pal.length], h = (r / MAX) * 100, d = deltaPct(vals[k.id], prevVals[k.id]);
    const chip = d === null ? "" : `<span class="chip" style="background:${c}26;color:${c}">${d >= 0 ? "+" : "−"}${nf(Math.abs(d), 0)}%</span>`;
    return `<div class="col"><div class="p">${nf(r * 100, 0)}%</div><div class="f" style="height:calc(${h}% - 30px);border-color:${c};background:linear-gradient(180deg,${c}2e,${c}08)" title="${esc(k.name)}: ${fmt(vals[k.id], k.unit)}, benchmark ${nf(k.benchmark.value)}%">${chip}</div></div>`;
  }).join("");
  const leg = items.map(({ k }) => `<div>${icon(k.group, COLORS[k.group], 13)}${esc(k.name)}<br><b>${fmt(vals[k.id], k.unit)}</b></div>`).join("");
  return `<section class="panel">${head}<div class="pb colsw"><div class="cols">${cols}</div><div class="colleg">${leg}</div></div></section>`;
}

// ---------- tổng quan dữ liệu (ảnh 2) ----------
function sankey(vals) {
  const st = FUNNEL.map(([id, name]) => ({ id, name, v: vals[id] })).filter((s) => s.v);
  if (st.length < 2) return `<div class="empty">Sơ đồ chuyển đổi cần ít nhất 2 bước có số trong kỳ: hiển thị, nhấp, phiên tương tác, key events hoặc đăng ký tham quan.</div>`;
  const W = 1100, H = 230, nodeW = 190, gap = (W - nodeW) / (st.length - 1);
  const lo = Math.log10(Math.min(...st.map((s) => s.v)) + 1), hi = Math.log10(Math.max(...st.map((s) => s.v)) + 1);
  const hOf = (v) => 66 + (H - 66) * (hi > lo ? (Math.log10(v + 1) - lo) / (hi - lo) : 1);
  const pal = ["#2bbf9a", "#f39a6b", "#4a7fe0", "#7cc4e8", "#8a6fd6"];
  let svg = "";
  st.forEach((s, i) => {
    const x = i * gap, h = hOf(s.v), c = pal[i % pal.length];
    if (i < st.length - 1) {
      const nx = (i + 1) * gap, nh = hOf(st[i + 1].v);
      svg += `<path d="M${x + nodeW} 0 C${x + nodeW + (nx - x - nodeW) / 2} 0, ${x + nodeW + (nx - x - nodeW) / 2} 0, ${nx} 0 L${nx} ${nh} C${x + nodeW + (nx - x - nodeW) / 2} ${nh}, ${x + nodeW + (nx - x - nodeW) / 2} ${h}, ${x + nodeW} ${h} Z" fill="${c}22"/>`;
      const rate = (st[i + 1].v / s.v) * 100;
      svg += `<text x="${x + nodeW + (nx - x - nodeW) / 2}" y="${Math.min(h, nh) / 2 + 26}" text-anchor="middle" font-size="20" font-weight="600" fill="#3d4658">${nf(rate, rate < 1 ? 2 : 1)}%</text>`;
    }
    svg += `<rect x="${x}" y="0" width="${nodeW}" height="${h}" fill="${c}26"/><rect x="${x}" y="0" width="4" height="${h}" fill="${c}"/>
<text x="${x + 12}" y="26" font-size="19" fill="#1a2233">${esc(s.name)}</text><text x="${x + 12}" y="54" font-size="24" font-weight="700" fill="#1a2233">${fmt(s.v, "count", true)}</text>`;
  });
  return `<svg class="sankey" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sơ đồ chuyển đổi">${svg}</svg>`;
}

function overview(hist, idx, proj, vals, prevVals) {
  const core = CORE_IDS.map((id) => {
    const k = K(id), v = vals[id], d = deltaPct(v, prevVals[id]), r = ratio(k, v);
    const good = d === null ? "" : (k.better === "up") === d >= 0 ? "up" : "dn";
    return `<div class="cc"><div class="n">${esc(k.name)}</div><div class="row1"><span class="v">${fmt(v, k.unit)}</span><span class="cmpv"><span class="${good}">${d === null ? "–" : (d >= 0 ? "▲ " : "▼ ") + nf(Math.abs(d), 1) + "%"}</span><br><span class="${r === null ? "" : r >= 1 ? "up" : "dn"}">${r === null ? "–" : nf(r * 100, 0) + "% BM"}</span></span></div>${spark(idx >= 0 ? seriesOf(hist, idx, proj, id) : [], "#2bbf9a", 200, 26)}</div>`;
  }).join("");
  return `<section class="panel journey"><div class="ph"><div><h2>Tổng quan dữ liệu</h2><p>Chỉ số cốt lõi và hành trình từ quảng cáo đến đăng ký tham quan (thang log)</p></div></div>
<div class="pb"><div class="core">${core}</div><div class="sk">${sankey(vals)}</div></div></section>`;
}

// ---------- bảng (ảnh 2) ----------
function compare(cur, prev, proj, period, targets) {
  const rows = PROJECTS.filter((p) => p.id !== "ALL").concat(PROJECTS.filter((p) => p.id === "ALL"));
  const head = COMPARE_IDS.map((id) => `<th>${esc(SHORT[id] || K(id).name.replace(" (VND)", ""))}</th>`).join("");
  const body = rows.map((p) => {
    const v = pv(cur, p.id), pr = pv(prev, p.id), t = tOf(targets, period, p.id);
    const cells = COMPARE_IDS.map((id) => {
      const k = K(id), s = status(k, v[id]), d = deltaPct(v[id], pr[id]);
      return `<td><span class="val ${s ? s.cls : ""}">${fmt(v[id], k.unit, true)}</span>${doneHtml(k, v[id], t[id], "delta tg").replace("Mục tiêu ", "") || `<span class="delta">Kỳ trước ${d === null ? "–" : (d >= 0 ? "↑ " : "↓ ") + nf(Math.abs(d), 1) + "%"}</span>`}</td>`;
    }).join("");
    return `<tr class="${p.id === proj ? "on" : ""}${p.id === "ALL" ? " total" : ""}"><td><a class="lname" href="${link(p.id, period)}">${esc(p.short)}</a><span class="lsub">${esc(p.desc)}</span></td>${cells}</tr>`;
  }).join("");
  return `<section class="panel cmpp"><div class="ph"><div><h2>Chi tiết theo dự án</h2><p>Kỳ ${esc(label(period))}. Số nhỏ bên cạnh là % hoàn thành mục tiêu (xanh đạt, đỏ chưa đạt).${SOURCES[period] ? ` <span title="${esc(SOURCES[period])}">Nguồn: file DVQC_VEC T12/2026.</span>` : " Kỳ này chưa ghi nguồn."}</p></div></div>
<div class="tablewrap"><table class="cmp"><thead><tr><th>Dự án</th>${head}</tr></thead><tbody>${body}</tbody></table></div></section>`;
}

function tables(vals, prev, tg = {}) {
  let out = `<section class="panel"><div class="ph"><div><h2>Chi tiết chỉ số</h2><p>Định nghĩa, benchmark và nguồn của từng chỉ số</p></div><div class="tools"><label><input type="checkbox" id="fWarn" data-filter> Chỉ xem dưới benchmark</label><label><input type="checkbox" id="fEmpty" data-filter> Ẩn chỉ số chưa có số</label></div></div><div class="pb" style="padding-top:2px">`;
  for (const g of GROUPS) {
    const c = COLORS[g.id];
    out += `<div class="gtable"><h3 class="gh" id="${g.id}"><span class="tile" style="width:26px;height:26px;border-radius:7px;background:${c}14;border-color:${c}55">${icon(g.id, c, 14)}</span>${esc(g.name)}</h3>
<div class="panel"><table><thead><tr><th style="width:26%">Chỉ số</th><th style="width:14%">Thực tế</th><th style="width:14%">Mục tiêu</th><th style="width:24%">Benchmark</th><th>Nguồn</th></tr></thead><tbody>`;
    for (const k of KPIS.filter((x) => x.group === g.id)) {
      const s = status(k, vals[k.id]), b = k.benchmark;
      out += `<tr data-st="${s ? s.cls : "none"}" data-has="${vals[k.id] === undefined ? 0 : 1}"><td><span class="lname" style="color:#1a2233">${esc(k.name)}</span><div class="def">${esc(k.def)}${k.docUrl ? ` <a href="${esc(k.docUrl)}" target="_blank" rel="noopener">Định nghĩa gốc</a>` : ""}</div></td>
<td class="num">${fmt(vals[k.id], k.unit)}${s ? `<span class="tag ${s.cls}">${s.cls === "ok" ? "Đạt" : "Dưới"}</span>` : ""}${deltaHtml(k, vals[k.id], prev[k.id])}</td>
<td class="num">${tg[k.id] !== undefined ? fmt(tg[k.id], k.unit) + doneHtml(k, vals[k.id], tg[k.id], "delta tg").replace("Mục tiêu ", "Đạt ") : `<span class="def">Chưa đặt</span>`}</td>
<td>${b ? esc(b.label) : `<span class="def">Không dùng benchmark ngoài, theo dõi xu hướng giữa các kỳ.</span>`}</td>
<td class="def">${b ? `<a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(b.source)}</a><br>${esc(b.period)}` : "–"}</td></tr>`;
    }
    out += `</tbody></table></div></div>`;
  }
  return out + `</div></section>`;
}

// ---------- trang ----------
export function renderDashboard(hist, p, proj = "ALL", sync = null, targets = {}) {
  const { cur, prev, idx } = pick(hist, p);
  const vals = pv(cur, proj), pr = pv(prev, proj);
  const tg = cur ? tOf(targets, cur.period, proj) : {};
  const pj = P(proj);
  const period = cur ? cur.period : "";
  const syncChip = sync
    ? `<span class="chipst" title="${esc(sync.ok ? "Đồng bộ thành công" : sync.errors.join("; "))}"><span class="dotst ${sync.ok ? "ok" : "warn"}"></span><span class="lbl">${sync.ok ? "Đồng bộ" : sync.errors.length + " lỗi đồng bộ"} ${esc(vnTime(sync.at))}</span></span>`
    : `<span class="chipst"><span class="dotst"></span>Chưa đồng bộ</span>`;
  const crumb = `Dashboard / <b>${esc(pj.short)}</b>`;
  const chips = syncChip;
  const actions = `${chips}<button class="ghost" type="button" data-open="detail">${icon("book", "currentColor", 14)}Chi tiết chỉ số</button><a class="lime" href="/edit?proj=${proj}${period ? "&p=" + period : ""}">${icon("plus", "currentColor", 14)}Cập nhật số</a>${periodSelect(hist, cur, proj, "/")}
<form method="post" action="/sync?months=12&back=${encodeURIComponent(link(proj, period))}" style="margin:0"><button class="ghost" type="submit" title="Lấy lại số 12 tháng từ GA4, Google Sheets và Meta">${icon("sync", "currentColor", 14)}Đồng bộ</button></form>`;
  let c = "";
  if (!cur) c += `<div class="empty">Chưa có số thực tế. Bấm Đồng bộ để nạp số từ Google, hoặc Cập nhật số để nhập tay.</div>`;
  else if (!Object.keys(vals).length) c += `<div class="empty">Kỳ ${esc(label(period))} chưa có số cho ${esc(pj.short)}. Chọn kỳ khác, hoặc bấm Cập nhật số.</div>`;
  c += `<div class="dash"><div class="cards">${CARD_IDS.map((id) => card(K(id), vals, pr, period, cur ? seriesOf(hist, idx, proj, id) : [], tg)).join("")}</div>`;
  c += `<div class="row r2">${benchPanel(vals, pr)}${barsPanel(vals, pr)}</div>`;
  c += `<div class="row r3">${overview(hist, idx, proj, vals, pr)}${cur ? compare(cur, prev, proj, period, targets) : `<section class="panel"><div class="ph"><div><h2>Chi tiết theo dự án</h2><p>Sẽ hiện khi có số</p></div></div></section>`}</div></div>`;
  c += `<div class="drawer" id="detail" role="dialog" aria-modal="true" aria-label="Chi tiết chỉ số" hidden><div class="dback" data-close></div><div class="dpanel"><button class="ghost dclose" type="button" data-close>Đóng</button>${tables(vals, pr, tg)}
<p class="note">Nguồn số kỳ này: ${cur && SOURCES[cur.period] ? esc(SOURCES[cur.period]) : "chưa ghi nguồn cho kỳ này"}.${cur ? ` Cập nhật lúc ${esc(vnTime(cur.updatedAt))} (${cur.by === "google" ? "tự động từ Google" : cur.by === "api" ? "tự động" : cur.by === "mcp" ? "nhập qua kết nối MCP" : "nhập tay"}).` : ""} Benchmark kiểm lại ngày ${CHECKED_ON}; số WordStream là dữ liệu chiến dịch tại Mỹ, chi phí bằng USD nên chỉ để tham khảo. Tỷ lệ mở email bị ảnh hưởng bởi Apple Mail Privacy Protection.</p></div></div>`;
  return shell("VEC Digital, " + pj.short, { proj, period, page: "home" }, crumb, actions, c);
}

export function renderEdit(hist, p, proj = "ALL", targets = {}) {
  const { cur } = pick(hist, p);
  const now = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7);
  const period = p || (cur ? cur.period : now);
  const vals = pv(hist.find((h) => h.period === period), proj);
  const tg = tOf(targets, period, proj);
  const crumb = `Dashboard / <b>Cập nhật số</b>`;
  const actions = `<a class="ghost" href="${link(proj, period)}">Về dashboard</a>`;
  const opts = PROJECTS.map((x) => `<option value="${x.id}"${x.id === proj ? " selected" : ""}>${esc(x.short)}, ${esc(x.desc)}</option>`).join("");
  let c = `<form method="post" action="/api/actuals"><section class="panel" style="margin-bottom:10px"><div class="ph"><div><h2>Cập nhật số</h2><p>Phần trăm nhập số (3,5 nghĩa là 3,5%). Tiền nhập VND. Ô để trống thì giữ số cũ. "Tất cả" là số tổng, nhập riêng vì tỷ lệ không cộng dồn được. Cột Mục tiêu là kế hoạch của dự án trong kỳ; với chỉ số chi phí, thấp hơn mục tiêu là tốt.</p></div></div>
<div class="pb" style="display:flex;gap:18px;flex-wrap:wrap;align-items:center">
<label><b>Dự án</b> &nbsp;<select name="project" onchange="location='/edit?proj='+this.value+'&p='+document.querySelector('[name=period]').value">${opts}</select></label>
<label><b>Kỳ báo cáo (YYYY-MM)</b> &nbsp;<input type="text" name="period" value="${esc(period)}" pattern="\\d{4}-(0[1-9]|1[0-2])" required></label></div></section>`;
  for (const g of GROUPS) {
    const col = COLORS[g.id];
    c += `<div class="gtable"><h3 class="gh"><span class="tile" style="width:26px;height:26px;border-radius:7px;background:${col}14;border-color:${col}55">${icon(g.id, col, 14)}</span>${esc(g.name)}</h3><div class="panel"><table><thead><tr><th>Chỉ số</th><th>Thực tế</th><th>Mục tiêu</th></tr></thead><tbody>`;
    for (const k of KPIS.filter((x) => x.group === g.id)) {
      const u = k.unit === "pct" ? "%" : k.unit === "vnd" ? "VND" : "";
      c += `<tr><td style="width:44%"><label for="f_${k.id}"><b>${esc(k.name)}</b></label><div class="def">${esc(k.def)}</div></td><td><input type="text" inputmode="decimal" id="f_${k.id}" name="${k.id}" value="${vals[k.id] ?? ""}"> ${u}</td><td><input type="text" inputmode="decimal" aria-label="Mục tiêu ${esc(k.name)}" name="t_${k.id}" value="${tg[k.id] ?? ""}"> ${u}</td></tr>`;
    }
    c += `</tbody></table></div></div>`;
  }
  c += `<p><button class="lime" type="submit" style="padding:9px 18px">Lưu số</button></p></form>`;
  return shell("Cập nhật số, VEC Digital", { proj, period, page: "edit" }, crumb, actions, c);
}

// ---------- trang Trả phí + Tự nhiên ----------
// Lượt xem trả phí = ads_impressions (quảng cáo DVQC, mọi kênh). Lượt xem tự nhiên = Fanpage (không qua quảng cáo) + TikTok.
// Phiên web tách theo nhóm kênh mặc định GA4. Không cộng lượt xem Fanpage qua quảng cáo vào trả phí để tránh đếm hai lần.
function mixOf(v) {
  const paid = v.ads_impressions, orgParts = [v.og_fb_views, v.og_tt_views].filter((x) => x !== undefined);
  const organic = orgParts.length ? orgParts.reduce((a, b) => a + b, 0) : undefined;
  const total = paid !== undefined || organic !== undefined ? (paid || 0) + (organic || 0) : undefined;
  const other = v.ga_sessions !== undefined ? Math.max(0, v.ga_sessions - (v.ga_sess_paid || 0) - (v.ga_sess_organic || 0)) : undefined;
  return { paid, organic, total, sPaid: v.ga_sess_paid, sOrg: v.ga_sess_organic, sOther: other, sTotal: v.ga_sessions };
}
const share = (a, t) => (a === undefined || !t ? null : (a / t) * 100);

function splitBar(parts) {
  const t = parts.reduce((s, p) => s + (p.v || 0), 0);
  if (!t) return `<div class="mxempty">Chưa có số</div>`;
  return `<div class="mxbar" role="img" aria-label="${parts.map((p) => `${p.name} ${nf((p.v || 0) / t * 100, 1)}%`).join(", ")}">${parts.map((p) => p.v ? `<i style="width:${((p.v / t) * 100).toFixed(2)}%;background:${p.c}" title="${esc(p.name)}: ${fmt(p.v, "count")}"></i>` : "").join("")}</div>
<div class="mxleg">${parts.map((p) => `<span><b style="background:${p.c}"></b>${esc(p.name)} <strong>${fmt(p.v, "count", true)}</strong> <em>${p.v ? nf((p.v / t) * 100, 1) + "%" : "–"}</em></span>`).join("")}</div>`;
}

function mixTrend(hist, idx, proj) {
  const rows = hist.slice(Math.max(0, idx - 7), idx + 1).map((h) => ({ p: h.period, m: mixOf(pv(h, proj)) }));
  const max = Math.max(1, ...rows.map((r) => r.m.total || 0));
  if (!rows.some((r) => r.m.total)) return `<div class="mxempty">Chưa có số các kỳ</div>`;
  return `<div class="mxtrend">${rows.map((r) => {
    const hp = ((r.m.paid || 0) / max) * 100, ho = ((r.m.organic || 0) / max) * 100;
    return `<div class="mxcol" title="Kỳ ${esc(label(r.p))}: trả phí ${fmt(r.m.paid, "count")}, tự nhiên ${fmt(r.m.organic, "count")}"><div class="mxstack"><i style="height:${ho.toFixed(1)}%;background:#2bbf9a"></i><i style="height:${hp.toFixed(1)}%;background:#4a7fe0"></i></div><small>${esc(label(r.p))}</small></div>`;
  }).join("")}</div>`;
}

export function renderMix(hist, p, proj = "ALL", conn = {}, sync = null) {
  const { cur, idx } = pick(hist, p);
  const period = cur ? cur.period : "";
  const v = pv(cur, proj), m = mixOf(v), pj = P(proj);
  const crumb = `Trả phí + Tự nhiên / <b>${esc(pj.short)}</b>`;
  const actions = `<a class="ghost" href="${link(proj, period)}">Về dashboard</a>${periodSelect(hist, cur, proj, "/mix")}`;
  const kpi = (name, val, sub) => `<div class="mxk"><span>${esc(name)}</span><b>${fmt(val, "count", true)}</b><small>${sub}</small></div>`;
  const shO = share(m.organic, m.total), shS = share(m.sOrg, m.sTotal);
  let c = `<div class="mix">`;
  c += `<section class="panel"><div class="ph"><div><h2>Tổng lượt xem: trả phí và tự nhiên</h2><p>Kỳ ${period ? esc(label(period)) : "–"}. Trả phí là lượt hiển thị quảng cáo (Facebook, TikTok, Google). Tự nhiên là lượt xem Fanpage không qua quảng cáo cộng lượt xem TikTok tự nhiên.</p></div></div>
<div class="pb"><div class="mxks">${kpi("Tổng lượt xem", m.total, "trả phí + tự nhiên")}${kpi("Trả phí", m.paid, "lượt hiển thị quảng cáo")}${kpi("Tự nhiên", m.organic, shO === null ? "chưa có số tự nhiên" : `${nf(shO, 1)}% tổng lượt xem`)}</div>
${splitBar([{ name: "Trả phí", v: m.paid, c: "#4a7fe0" }, { name: "Tự nhiên Fanpage", v: v.og_fb_views, c: "#2bbf9a" }, { name: "Tự nhiên TikTok", v: v.og_tt_views, c: "#8fd6bf" }])}</div></section>`;
  c += `<section class="panel"><div class="ph"><div><h2>Phiên website theo nguồn</h2><p>Theo nhóm kênh mặc định của GA4. "Khác" gồm Direct, Referral, Email, Unassigned…</p></div></div>
<div class="pb"><div class="mxks">${kpi("Tổng phiên", m.sTotal, "GA4")}${kpi("Từ trả phí", m.sPaid, "Paid Search, Paid Social, Display…")}${kpi("Từ tự nhiên", m.sOrg, shS === null ? "chưa có số" : `${nf(shS, 1)}% tổng phiên`)}</div>
${splitBar([{ name: "Trả phí", v: m.sPaid, c: "#4a7fe0" }, { name: "Tự nhiên", v: m.sOrg, c: "#2bbf9a" }, { name: "Khác", v: m.sOther, c: "#c9d3e1" }])}</div></section>`;
  c += `<section class="panel"><div class="ph"><div><h2>Xu hướng lượt xem 8 kỳ</h2><p><span class="mxdot" style="background:#4a7fe0"></span>Trả phí <span class="mxdot" style="background:#2bbf9a"></span>Tự nhiên</p></div></div><div class="pb">${cur ? mixTrend(hist, idx, proj) : `<div class="mxempty">Chưa có số</div>`}</div></section>`;
  const rows = PROJECTS.filter((x) => x.id !== "ALL").concat(PROJECTS.filter((x) => x.id === "ALL")).map((x) => {
    const mm = mixOf(pv(cur, x.id)), s1 = share(mm.organic, mm.total), s2 = share(mm.sOrg, mm.sTotal);
    return `<tr class="${x.id === proj ? "on" : ""}${x.id === "ALL" ? " total" : ""}"><td><a class="lname" href="/mix?proj=${x.id}${period ? "&p=" + period : ""}">${esc(x.short)}</a></td><td class="num">${fmt(mm.paid, "count", true)}</td><td class="num">${fmt(mm.organic, "count", true)}</td><td class="num">${s1 === null ? "–" : nf(s1, 1) + "%"}</td><td class="num">${fmt(mm.sPaid, "count", true)}</td><td class="num">${fmt(mm.sOrg, "count", true)}</td><td class="num">${s2 === null ? "–" : nf(s2, 1) + "%"}</td></tr>`;
  }).join("");
  c += `<section class="panel"><div class="ph"><div><h2>Theo dự án</h2><p>Kỳ ${period ? esc(label(period)) : "–"}</p></div></div><div class="tablewrap"><table class="cmp"><thead><tr><th>Dự án</th><th>Xem trả phí</th><th>Xem tự nhiên</th><th>% tự nhiên</th><th>Phiên trả phí</th><th>Phiên tự nhiên</th><th>% phiên tự nhiên</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  const st = (ok, txt) => `<span class="dotst ${ok ? "ok" : ""}"></span><b>${ok ? "Đã kết nối" : "Chưa kết nối"}</b> ${txt}`;
  const errs = (sync?.errors || []).filter((e) => /GA4|Meta Page|Meta act|Mailgun/.test(e));
  c += `<section class="panel"><div class="ph"><div><h2>Nguồn số và cách kết nối</h2><p>Chi tiết từng bước trong mục "Kết nối số tự nhiên" của README trên GitHub.</p></div></div><div class="pb"><ul class="mxsrc">
<li>${st(true, "")}<span><b>Quảng cáo (trả phí)</b>: file DVQC qua MCP hoặc Cập nhật số; Meta Ads tự động khi có META_TOKEN và META_AD_ACCOUNTS.</span></li>
<li>${st(conn.ga, "")}<span><b>GA4, phiên theo kênh</b>: dùng chung secret GOOGLE_SA_KEY. Thêm email service account vào property GA4 quyền Người xem, không cần làm gì thêm.</span></li>
<li>${st(conn.metaPage, "")}<span><b>Fanpage (tự nhiên)</b>: đặt biến META_PAGES dạng <code>pageId:VEC,pageId:GEEC</code> và token có quyền read_insights, pages_read_engagement (secret META_PAGE_TOKEN, hoặc dùng META_TOKEN).</span></li>
<li>${st(conn.mailgun, "")}<span><b>Email (Mailgun)</b>: secret MAILGUN_API_KEY, biến MAILGUN_DOMAINS dạng <code>tênmiền:VEC</code> (để trống thì lấy tổng), MAILGUN_REGION us hoặc eu. Tự lấy tỷ lệ mở, nhấp, hủy mỗi giờ.</span></li>
<li>${st(false, "")}<span><b>TikTok (tự nhiên)</b>: chưa có kết nối tự động. Lấy lượt xem trong TikTok Studio rồi nhập ở Cập nhật số hoặc nhờ Claude nhập qua MCP (mã og_tt_views).</span></li>
</ul>${errs.length ? `<p class="note">Lỗi lần đồng bộ gần nhất: ${esc(errs.join("; "))}</p>` : ""}</div></section>`;
  c += `</div>`;
  return shell("Trả phí + Tự nhiên, VEC Digital", { proj, period, page: "mix" }, crumb, actions, c);
}
