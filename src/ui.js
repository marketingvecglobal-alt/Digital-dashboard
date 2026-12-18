// Giao diện dashboard, bám theo 2 ảnh tham khảo của người dùng (18/12/2026):
// 1) dashboard pastel nền gradient xanh, khung cửa sổ kính, sidebar trái, thẻ KPI icon pastel có phần đáy xanh nhạt,
//    khối phân tích có vòng tròn + hộp nhận xét xanh lá, cột pastel có viền đỉnh và nhãn %.
// 2) dashboard phân tích có cây lọc bên trái, thẻ chỉ số cốt lõi có sparkline, sơ đồ chuyển đổi dạng sankey, bảng chi tiết.
// Chữ: Be Vietnam Pro (hỗ trợ tiếng Việt), dự phòng Arial.
import { KPIS, GROUPS, PROJECTS, CHECKED_ON } from "./kpis.js";

const COLORS = { ads: "#0072CE", web: "#2E8BD8", google: "#5E9E16", meta: "#E08E00", email: "#E4002B", event: "#B9975B" };
const CARD_IDS = ["ads_spend", "ads_clicks", "fb_ctr_traffic", "fb_cpl", "ga_users"];
const CORE_IDS = ["fb_ctr_traffic", "fb_cvr_lead", "gg_ctr", "ga_engagement_rate", "em_open"];
const COMPARE_IDS = ["ads_spend", "ads_clicks", "fb_ctr_traffic", "fb_cpc", "fb_cpl", "ga_users", "ga_key_events"];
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
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  event: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 15h3"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/>',
  book: '<path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3Z"/><path d="M4 17a3 3 0 0 1 3-3h11"/>',
  arrow: '<path d="M7 17 17 7M8 7h9v9"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.5 2.9 1-6.1L3.2 9.5l6.1-.9Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.9-3M4 13a8 8 0 0 0 14.9 3"/><path d="M5 3v5h5M19 21v-5h-5"/>',
};
const icon = (name, color = "currentColor", size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (v, d = 2) => v.toLocaleString("vi-VN", { maximumFractionDigits: d });
const label = (p) => (p ? p.slice(5) + "/" + p.slice(0, 4) : "");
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
function shell(title, state, crumb, actions, content) {
  const { proj, period, page } = state;
  const subOf = (on) => (on ? `<div class="sub">${GROUPS.map((g) => `<a href="#${g.id}">${esc(g.name)}</a>`).join("")}</div>` : "");
  const tree = PROJECTS.filter((p) => p.id !== "ALL").map((p) => {
    const on = page === "home" && p.id === proj;
    const sub = on ? `<div class="sub">${GROUPS.map((g) => `<a href="#${g.id}">${esc(g.name)}</a>`).join("")}</div>` : "";
    return `<a class="nav${on ? " on" : ""}" href="${link(p.id, period)}"${on ? ' aria-current="page"' : ""}><span class="pdot" style="background:${p.color}"></span><span class="nt">${esc(p.short)}<small>${esc(p.desc)}</small></span>${icon("chev", "#8a94a6", 14)}</a>${sub}`;
  }).join("");
  const tabs = PROJECTS.map((p) => `<a class="htab${p.id === proj && page === "home" ? " on" : ""}" href="${link(p.id, period)}"><span class="pdot" style="background:${p.color}"></span>/ ${esc(p.short)}</a>`).join("");
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>
<div class="win">
<header class="hdr"><a class="brand" href="${link("ALL", period)}"><span class="logo">${icon("grid", "#fff", 16)}</span>VEC Digital</a><nav class="htabs" aria-label="Dự án">${tabs}</nav></header>
<div class="body"><aside>
<a class="nav home${page === "home" && proj === "ALL" ? " on" : ""}" href="${link("ALL", period)}">${icon("grid", "currentColor", 16)}<span class="nt">Dashboard<small>Tất cả dự án</small></span></a>${subOf(page === "home" && proj === "ALL")}
<div class="tree">${tree}</div>
<a class="nav${page === "edit" ? " on" : ""}" href="/edit?proj=${proj}${period ? "&p=" + period : ""}">${icon("edit", "currentColor", 16)}<span class="nt">Cập nhật số</span></a>
<p class="foot">Benchmark kiểm lại ngày ${CHECKED_ON}</p></aside>
<main class="main"><div class="bar"><span class="crumb">${icon("grid", "#5b6578", 16)}${crumb}${icon("star", "#5b6578", 14)}</span><span class="acts">${actions}</span></div>
<div class="content">${content}</div></main></div></div>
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
:root{--ink:#1a2233;--mute:#6b7487;--line:#e3e9f2;--ok:#2f8a3c;--warn:#d6334a;--blue:#0072CE}
*{box-sizing:border-box}html,body{margin:0}
body{font-family:"Be Vietnam Pro",Arial,Helvetica,sans-serif;color:var(--ink);font-size:13px;line-height:1.45;min-height:100vh;padding:28px;font-variant-numeric:tabular-nums;
background:radial-gradient(900px 600px at 0% 0%,#cfe0f7 0,transparent 60%),radial-gradient(800px 700px at 100% 10%,#b9c9ee 0,transparent 60%),radial-gradient(900px 700px at 30% 100%,#9cc3ec 0,transparent 60%),linear-gradient(135deg,#dce8f7,#6fa6e0 55%,#c9d6ee)}
a{color:var(--blue)}
:focus-visible{outline:2px solid #0072CE;outline-offset:2px;border-radius:6px}
.win{max-width:1480px;margin:0 auto;background:rgba(255,255,255,.55);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.8);border-radius:18px;box-shadow:0 30px 80px rgba(30,70,140,.25);overflow:hidden}
.hdr{display:flex;align-items:center;gap:18px;padding:10px 16px;background:rgba(255,255,255,.85);border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:8px;font-weight:700;font-size:17px;color:var(--ink);text-decoration:none;padding-right:16px;border-right:1px solid var(--line)}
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
.demo{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:#fff6d6;border:1px solid #f3d675;color:#5a4300;border-radius:10px;padding:10px 12px;margin-bottom:10px;font-size:12.5px}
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

@media (max-width:1250px){.cards,.core{grid-template-columns:repeat(3,minmax(0,1fr))}.r2{grid-template-columns:minmax(0,1fr)}}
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
  return `<a class="card" href="#${k.group}"><div class="t"><span class="tile" style="background:${c}14;border-color:${c}55">${icon(k.group, c, 18)}</span>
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
  const dl = (a, b) => (a === b ? `<i>●</i>Không đổi so với kỳ trước` : `<i>${a > b ? "▲" : "▼"}</i>${a > b ? "+" : "−"}${Math.abs(a - b)} so với kỳ trước`);
  const rows = [
    ["Đạt benchmark", now.ok, before.ok, "#2f8a3c"],
    ["Dưới benchmark", now.warn, before.warn, "#d6334a"],
    ["Chưa có số", now.none, before.none, "#3b82c4"],
  ].map(([t, n, b, col]) => `<li><span class="ri" style="border-color:${col}55;background:${col}12"><svg width="8" height="8"><circle cx="4" cy="4" r="3" fill="${col}"/></svg></span><span><b>${n} chỉ số</b><small>${t}</small></span><span class="d">${dl(n, b)}</span></li>`).join("");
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
  const weak = comp.map((k) => ({ k, r: ratio(k, vals[k.id]) })).filter((x) => x.r !== null && x.r < 1).sort((a, b) => a.r - b.r).slice(0, 3);
  const strong = comp.map((k) => ({ k, r: ratio(k, vals[k.id]) })).filter((x) => x.r !== null && x.r >= 1).sort((a, b) => b.r - a.r).slice(0, 3 - weak.length);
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
  const W = 1100, H = 210, nodeW = 150, gap = (W - nodeW) / (st.length - 1);
  const lo = Math.log10(Math.min(...st.map((s) => s.v)) + 1), hi = Math.log10(Math.max(...st.map((s) => s.v)) + 1);
  const hOf = (v) => 26 + (H - 26) * (hi > lo ? (Math.log10(v + 1) - lo) / (hi - lo) : 1);
  const pal = ["#2bbf9a", "#f39a6b", "#4a7fe0", "#7cc4e8", "#8a6fd6"];
  let svg = "";
  st.forEach((s, i) => {
    const x = i * gap, h = hOf(s.v), c = pal[i % pal.length];
    if (i < st.length - 1) {
      const nx = (i + 1) * gap, nh = hOf(st[i + 1].v);
      svg += `<path d="M${x + nodeW} 0 C${x + nodeW + (nx - x - nodeW) / 2} 0, ${x + nodeW + (nx - x - nodeW) / 2} 0, ${nx} 0 L${nx} ${nh} C${x + nodeW + (nx - x - nodeW) / 2} ${nh}, ${x + nodeW + (nx - x - nodeW) / 2} ${h}, ${x + nodeW} ${h} Z" fill="${c}22"/>`;
      const rate = (st[i + 1].v / s.v) * 100;
      svg += `<text x="${x + nodeW + (nx - x - nodeW) / 2}" y="${Math.min(h, nh) / 2 + 5}" text-anchor="middle" font-size="12" fill="#3d4658">${nf(rate, rate < 1 ? 2 : 1)}%</text>`;
    }
    svg += `<rect x="${x}" y="0" width="${nodeW}" height="${h}" fill="${c}26"/><rect x="${x}" y="0" width="4" height="${h}" fill="${c}"/>
<text x="${x + 10}" y="16" font-size="12" fill="#1a2233">${esc(s.name)}</text><text x="${x + 10}" y="33" font-size="13" font-weight="600" fill="#1a2233">${fmt(s.v, "count", true)}</text>`;
  });
  return `<svg class="sankey" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sơ đồ chuyển đổi">${svg}</svg>`;
}

function overview(hist, idx, proj, vals, prevVals) {
  const core = CORE_IDS.map((id) => {
    const k = K(id), v = vals[id], d = deltaPct(v, prevVals[id]), r = ratio(k, v);
    const good = d === null ? "" : (k.better === "up") === d >= 0 ? "up" : "dn";
    return `<div class="cc"><div class="n">${esc(k.name)}</div><div class="row1"><span class="v">${fmt(v, k.unit)}</span><span class="cmpv">Kỳ trước <span class="${good}">${d === null ? "–" : (d >= 0 ? "▲ " : "▼ ") + nf(Math.abs(d), 1) + "%"}</span><br>So benchmark <span class="${r === null ? "" : r >= 1 ? "up" : "dn"}">${r === null ? "–" : nf(r * 100, 0) + "%"}</span></span></div>${spark(idx >= 0 ? seriesOf(hist, idx, proj, id) : [], "#2bbf9a")}</div>`;
  }).join("");
  return `<section class="panel" style="margin-bottom:10px"><div class="ph"><div><h2>Tổng quan dữ liệu</h2><p>Chỉ số cốt lõi và hành trình từ quảng cáo đến đăng ký tham quan</p></div></div>
<div class="pb"><div class="sec2">Chỉ số cốt lõi</div><div class="core">${core}</div><div class="sec2">Hành trình chuyển đổi</div>${sankey(vals)}
<p class="note" style="margin-top:6px">Chiều cao theo thang log. Số quảng cáo và số web đến từ hai hệ thống khác nhau nên tỷ lệ nhấp sang phiên chỉ để tham khảo.</p></div></section>`;
}

// ---------- bảng (ảnh 2) ----------
function compare(cur, prev, proj, period, targets) {
  const rows = PROJECTS.filter((p) => p.id !== "ALL").concat(PROJECTS.filter((p) => p.id === "ALL"));
  const head = COMPARE_IDS.map((id) => `<th>${esc(K(id).name.replace(" (VND)", ""))}</th>`).join("");
  const body = rows.map((p) => {
    const v = pv(cur, p.id), pr = pv(prev, p.id), t = tOf(targets, period, p.id);
    const cells = COMPARE_IDS.map((id) => {
      const k = K(id), s = status(k, v[id]), d = deltaPct(v[id], pr[id]);
      return `<td><span class="val ${s ? s.cls : ""}">${fmt(v[id], k.unit, true)}</span><span class="delta">Kỳ trước ${d === null ? "–" : (d >= 0 ? "↑ " : "↓ ") + nf(Math.abs(d), 1) + "%"}</span>${doneHtml(k, v[id], t[id], "delta tg")}</td>`;
    }).join("");
    return `<tr class="${p.id === proj ? "on" : ""}${p.id === "ALL" ? " total" : ""}"><td><a class="lname" href="${link(p.id, period)}">${esc(p.short)}</a><span class="lsub">${esc(p.desc)}</span></td>${cells}</tr>`;
  }).join("");
  return `<section class="panel" style="margin-bottom:10px"><div class="ph"><div><h2>Chi tiết theo dự án</h2><p>Kỳ ${esc(label(period))}. Số xanh là đạt benchmark, số đỏ là dưới benchmark. Dòng "Mục tiêu" là % hoàn thành mục tiêu của dự án.</p></div></div>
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
export function renderDashboard(hist, p, proj = "ALL", sync = null, demo = false, targets = {}) {
  const { cur, prev, idx } = pick(hist, p);
  const vals = pv(cur, proj), pr = pv(prev, proj);
  const tg = cur ? tOf(targets, cur.period, proj) : {};
  const pj = P(proj);
  const period = cur ? cur.period : "";
  const crumb = `Dashboard / <b>${esc(pj.short)}</b>`;
  const actions = `<a class="lime" href="/edit?proj=${proj}${period ? "&p=" + period : ""}">${icon("plus", "currentColor", 14)}Cập nhật số</a>${periodSelect(hist, cur, proj, "/")}
<form method="post" action="/sync?months=12&back=${encodeURIComponent(link(proj, period))}" style="margin:0"><button class="ghost" type="submit" title="Lấy lại số 12 tháng từ GA4, Google Sheets và Meta">${icon("sync", "currentColor", 14)}Đồng bộ</button></form>`;
  const syncLine = sync
    ? `<span class="dotst ${sync.ok ? "ok" : "warn"}"></span>Đồng bộ lần cuối ${esc(vnTime(sync.at))}${sync.ok ? "" : `<details class="err"><summary>${sync.errors.length} lỗi đồng bộ</summary><ul>${sync.errors.map((e) => `<li>${esc(e.slice(0, 220))}</li>`).join("")}</ul></details>`}`
    : `<span class="dotst"></span>Chưa đồng bộ Google lần nào`;
  let c = `<div class="syncnote">${syncLine}</div>`;
  if (demo) c += `<div class="demo"><span style="flex:1;min-width:260px"><b>Đây là số mẫu để xem thử giao diện, không phải số liệu thật của VEC.</b> Mục tiêu trên trang cũng là số mẫu. Số mẫu tự ẩn khi có số thật đầu tiên (đồng bộ Google hoặc nhập tay).</span><form method="post" action="/demo?on=0" style="margin:0"><button class="ghost" type="submit">Xoá số mẫu</button></form></div>`;
  else if (!hist.length) c += `<form method="post" action="/demo?on=1" style="margin:0 0 10px"><button class="ghost" type="submit">Xem thử với số mẫu</button></form>`;
  if (!cur) c += `<div class="empty">Chưa có số thực tế. Bấm Đồng bộ để nạp số từ Google, hoặc Cập nhật số để nhập tay.</div>`;
  else if (!Object.keys(vals).length) c += `<div class="empty">Kỳ ${esc(label(period))} chưa có số cho ${esc(pj.short)}. Chọn kỳ khác, hoặc bấm Cập nhật số.</div>`;
  c += `<div class="cards">${CARD_IDS.map((id) => card(K(id), vals, pr, period, cur ? seriesOf(hist, idx, proj, id) : [], tg)).join("")}</div>`;
  c += `<div class="row r2">${benchPanel(vals, pr)}${barsPanel(vals, pr)}</div>`;
  c += overview(hist, idx, proj, vals, pr);
  if (cur) c += compare(cur, prev, proj, period, targets);
  c += tables(vals, pr, tg);
  c += `<p class="note">Benchmark kiểm lại ngày ${CHECKED_ON}. Số WordStream là dữ liệu chiến dịch tại Mỹ; chi phí bằng USD nên chỉ để tham khảo. Tỷ lệ mở email bị ảnh hưởng bởi Apple Mail Privacy Protection. Dự án "Khác" trong file tổng quảng cáo được tính vào VEC.${cur ? ` Số kỳ này cập nhật lúc ${esc(vnTime(cur.updatedAt))} (${cur.by === "google" ? "tự động từ Google" : cur.by === "api" ? "tự động" : "nhập tay"}).` : ""}</p>`;
  return shell((demo ? "[Số mẫu] " : "") + "VEC Digital, " + pj.short, { proj, period, page: "home" }, crumb, actions, c);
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
