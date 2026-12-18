// Giao diện dashboard: nền sáng gradient xanh nhạt, sidebar cây dự án, thẻ KPI có sparkline và % so kỳ trước,
// phễu chuyển đổi, bảng so sánh dự án, bộ lọc bảng chi tiết. Màu theo 5 màu chính của VEC.
import { KPIS, GROUPS, PROJECTS, CHECKED_ON } from "./kpis.js";

const COLORS = { ads: "#0072CE", web: "#0072CE", google: "#78BE20", meta: "#FFA300", email: "#E4002B", event: "#B9975B" };
const CARD_IDS = ["ads_spend", "ads_clicks", "fb_ctr_traffic", "fb_cpl", "ga_users"];
const COMPARE_IDS = ["ads_spend", "ads_clicks", "fb_ctr_traffic", "fb_cpc", "fb_cpl", "ga_users", "ga_key_events"];
const FUNNEL = [
  ["ads_impressions", "Hiển thị QC"],
  ["ads_clicks", "Nhấp QC"],
  ["ga_engaged_sessions", "Phiên tương tác"],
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
  home: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  book: '<path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3Z"/><path d="M4 17a3 3 0 0 1 3-3h11"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
};
const icon = (name, color = "currentColor", size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (v, d = 2) => v.toLocaleString("vi-VN", { maximumFractionDigits: d });
const label = (p) => (p ? p.slice(5) + "/" + p.slice(0, 4) : "");
const K = (id) => KPIS.find((k) => k.id === id);
const P = (id) => PROJECTS.find((p) => p.id === id);
const groupOf = (k) => GROUPS.find((g) => g.id === k.group);
const pv = (h, proj) => (h && h.projects && h.projects[proj]) || {};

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
  return `<span class="delta ${cls}">${up ? "▲" : "▼"} ${nf(Math.abs(d), 1)}%${compact ? "" : " so với kỳ trước"}</span>`;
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
    const sub = on
      ? `<div class="sub">${GROUPS.map((g) => `<a href="#${g.id}">${esc(g.name)}</a>`).join("")}</div>`
      : "";
    return `<a class="nav${on ? " on" : ""}" href="${link(p.id, period)}"><span class="pdot" style="background:${p.color}"></span>${esc(p.short)}<small>${esc(p.id === "ALL" ? "Tổng hợp" : p.name.split("·")[1] || "Thương hiệu")}</small>${icon("chev", "#9aa5b8", 14)}</a>${sub}`;
  }).join("");
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(title)}</title><style>${CSS}</style></head><body>
<div class="app"><aside><div class="brand"><span class="logo">VEC</span><span>Digital KPI</span></div>
<div class="navlabel">Dự án</div><nav class="tree">${tree}</nav>
<div class="navlabel">Công cụ</div><nav>
<a class="nav${page === "edit" ? " on" : ""}" href="/edit?proj=${proj}${period ? "&p=" + period : ""}">${icon("edit")}Cập nhật số</a>
<a class="nav" href="${link(proj, period, "#nguon")}">${icon("book")}Nguồn benchmark</a></nav>
<div class="aside-foot">Benchmark kiểm ngày ${CHECKED_ON}</div></aside>
<div class="main"><div class="topbar">${top}</div>${content}</div></div>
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
:root{--blue:#0072CE;--green:#78BE20;--yellow:#FFA300;--red:#E4002B;--dusty:#B9975B;--ink:#1b2333;--mute:#6a7385;--line:#e6eaf1;--panel:#fff;--ok:#3d7d12;--warn:#c4001f}
*{box-sizing:border-box}html,body{margin:0}
body{font-family:Arial,Helvetica,sans-serif;color:var(--ink);font-size:14px;line-height:1.45;min-height:100vh;
background:radial-gradient(1200px 700px at 8% -10%,#d9ecff 0,transparent 60%),radial-gradient(900px 600px at 100% 0,#e6f0ff 0,transparent 55%),linear-gradient(160deg,#eef5fd 0,#dfeaf8 100%)}
.app{display:grid;grid-template-columns:244px minmax(0,1fr);max-width:1480px;margin:20px auto;background:rgba(255,255,255,.72);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.9);border-radius:22px;box-shadow:0 20px 60px rgba(20,60,120,.12);overflow:hidden}
aside{background:rgba(247,250,255,.92);border-right:1px solid var(--line);padding:18px 12px;display:flex;flex-direction:column;gap:6px}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:15px;padding:4px 6px 12px}
.logo{background:var(--blue);color:#fff;border-radius:9px;padding:5px 8px;font-size:13px;letter-spacing:.5px}
.navlabel{font-size:11px;color:var(--mute);text-transform:uppercase;letter-spacing:.6px;padding:10px 10px 4px}
nav{display:flex;flex-direction:column;gap:2px}
.nav{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;color:#3a4458;text-decoration:none;font-size:13px}
.tree .nav{display:grid;grid-template-columns:10px 1fr 14px;grid-template-rows:auto auto;column-gap:10px}
.tree .nav small{grid-column:2;font-size:11px;color:var(--mute);margin-top:-2px}.tree .nav svg{grid-row:1/3;grid-column:3;align-self:center}
.tree .nav .pdot{grid-row:1/3;align-self:center}
.pdot{width:10px;height:10px;border-radius:3px;display:inline-block;flex:none}
.nav:hover{background:#eaf2fc}.nav.on{background:linear-gradient(90deg,#d7ebff,#eaf5ff);color:var(--blue);font-weight:700}
.sub{display:flex;flex-direction:column;margin:2px 0 6px 30px;border-left:1px solid #cfdcec}
.sub a{font-size:12px;color:#4a5568;text-decoration:none;padding:4px 10px}.sub a:hover{color:var(--blue)}
.aside-foot{margin-top:auto;font-size:11px;color:var(--mute);padding:6px}
.main{padding:16px 20px 28px;min-width:0}
.topbar{display:flex;align-items:center;gap:12px;padding:4px 2px 14px;border-bottom:1px solid var(--line);margin-bottom:14px;flex-wrap:wrap}
.crumb{flex:1;font-size:14px;color:var(--mute);min-width:180px}.crumb b{color:var(--ink)}.crumb a{color:var(--mute);text-decoration:none}
.tabs{display:flex;gap:4px;background:#eef3fa;border-radius:12px;padding:3px;flex-wrap:wrap}
.tabs a{font-size:12px;font-weight:700;text-decoration:none;color:#4a5568;padding:6px 11px;border-radius:9px;display:flex;align-items:center;gap:6px}
.tabs a.on{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(20,60,120,.12)}
select,.chip{font:inherit;font-size:13px;border:1px solid var(--line);background:#fff;border-radius:10px;padding:7px 10px;color:var(--ink)}
.btn{display:inline-flex;align-items:center;gap:8px;background:#e9f6d9;color:#2f5f0c;border:1px solid #cfe9b0;border-radius:10px;padding:7px 14px;text-decoration:none;font-weight:700;font-size:13px;cursor:pointer}
.btn.primary{background:var(--blue);border-color:var(--blue);color:#fff}
.hero{display:flex;align-items:center;gap:12px;margin:2px 0 14px;flex-wrap:wrap}.hero h1{font-size:20px;margin:0}.hero .def{margin:0}
.cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:14px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:16px;overflow:hidden;display:flex;flex-direction:column}
.card .top{display:flex;gap:10px;padding:12px 12px 4px;align-items:flex-start}
.tile{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;flex:none;border:1px solid}
.card .t{font-weight:700;font-size:13px}.card .s{font-size:11px;color:var(--mute)}
.card .mid{display:flex;align-items:baseline;gap:8px;padding:6px 12px 0;flex-wrap:wrap}
.card .v{font-size:24px;font-weight:700;letter-spacing:-.3px;white-space:nowrap}
.card .meta{font-size:11px;color:var(--mute);padding:2px 12px 0;min-height:16px}
.card .spark{margin-top:auto;padding:6px 0 0;background:linear-gradient(180deg,transparent,#f3f8ff)}
.grid2{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.6fr);gap:12px;margin-bottom:14px}
.grid2b{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,.8fr);gap:12px;margin-bottom:14px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:14px 16px;margin-bottom:14px}
.grid2 .panel,.grid2b .panel{margin-bottom:0}
.panel h3{margin:0;font-size:14px;display:flex;align-items:center;gap:8px}.panel .sub2{font-size:12px;color:var(--mute);margin:2px 0 12px}
.bar-h{width:3px;height:14px;background:var(--blue);border-radius:2px;display:inline-block}
.donut-wrap{display:flex;gap:16px;align-items:center}
.legend{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px;font-size:13px}
.legend li{display:flex;gap:8px;align-items:center}.dot{width:10px;height:10px;border-radius:50%;flex:none}
.legend b{font-size:18px;margin-right:4px}
.bars{display:flex;justify-content:center;align-items:flex-end;gap:10px;height:200px;margin-top:30px;position:relative;border-bottom:1px solid var(--line)}
.bars .line{position:absolute;left:0;right:0;border-top:1.5px dashed #8aa3c2;z-index:1}
.bars .line span{position:absolute;left:0;top:-9px;z-index:2;border-radius:6px;border:1px solid var(--line);font-size:11px;color:var(--mute);background:#fff;padding:0 4px}
.bar{flex:1;min-width:0;max-width:150px;height:100%;position:relative}
.bar .pct{position:absolute;left:0;right:0;text-align:center;font-weight:700;font-size:15px}
.bar .col{position:absolute;left:0;right:0;bottom:0;border-radius:8px 8px 0 0;border-top:3px solid}
.barlabels{display:flex;justify-content:center;gap:10px;margin-top:8px}.barlabels div{flex:1;min-width:0;max-width:150px;text-align:center;font-size:11px;color:var(--mute)}
.barlabels .pill{margin-bottom:4px}
.watch{list-style:none;margin:14px 0 0;padding:12px 0 0;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:8px;font-size:12px}
.watch li{display:flex;justify-content:space-between;gap:8px}
.funnel{width:100%;height:auto;display:block}
.trend{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
.tr{border:1px solid var(--line);border-radius:12px;padding:10px 12px}.tr .n{font-size:12px;color:var(--mute)}.tr .v{font-weight:700;font-size:16px}
.src{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:10px;font-size:12px}
.src li{display:flex;gap:8px}.src a{color:var(--blue)}
.pill{display:inline-block;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700}
.pill.ok{background:#eaf6dc;color:var(--ok)}.pill.warn{background:#fde8ec;color:var(--warn)}
.delta{display:inline-block;font-size:11px;color:var(--mute);white-space:nowrap}.delta.ok{color:var(--ok)}.delta.warn{color:var(--warn)}
td .delta{display:block}
h2.sec{display:flex;align-items:center;gap:10px;font-size:15px;margin:20px 0 10px}
.tablewrap{overflow-x:auto;border:1px solid var(--line);border-radius:14px;background:#fff}
table{width:100%;border-collapse:separate;border-spacing:0;background:#fff}
.panel>table,.gtable table{border:1px solid var(--line);border-radius:14px;overflow:hidden}
th,td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:top}tr:last-child td{border-bottom:0}
th{background:#f5f8fc;font-size:12px;color:var(--mute);font-weight:700;white-space:nowrap}
td.num{white-space:nowrap;font-weight:700}.def{color:var(--mute);font-size:12px}a{color:var(--blue)}
.cmp td{white-space:nowrap}.cmp td.pn a{display:flex;align-items:center;gap:8px;color:var(--ink);text-decoration:none;font-weight:700}
.cmp td.pn small{display:block;font-weight:400;color:var(--mute);font-size:11px}
.cmp tr.on td{background:#f2f8ff}.cmp tr.total td{background:#f8fafc;font-weight:700}
.cmp .val{font-weight:700}
.filters{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin:18px 0 0;font-size:13px}
.filters label{display:flex;gap:6px;align-items:center;cursor:pointer}
.empty{background:#fff;border:1px dashed #bcd0e8;padding:16px 18px;border-radius:14px;margin-bottom:14px;color:#3a4458}
input[type=text]{width:180px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;font:inherit}
.note{color:var(--mute);font-size:12px;margin-top:18px}
@media (max-width:1200px){.cards{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:1000px){.cards{grid-template-columns:repeat(2,minmax(0,1fr))}.grid2,.grid2b{grid-template-columns:minmax(0,1fr)}.grid2 .panel,.grid2b .panel{overflow-x:auto}.bars,.barlabels{min-width:640px}}
@media (max-width:760px){.app{grid-template-columns:minmax(0,1fr);margin:0;border-radius:0}aside{display:none}.cards{grid-template-columns:minmax(0,1fr)}.main{padding:12px}.gtable table{display:block;overflow-x:auto}.donut-wrap{flex-wrap:wrap}}
`;

function periodSelect(hist, cur, proj, path) {
  if (!hist.length) return "";
  const opts = hist.slice().reverse().map((h) => `<option value="${esc(h.period)}"${cur && h.period === cur.period ? " selected" : ""}>Kỳ ${esc(label(h.period))}</option>`).join("");
  return `<select aria-label="Chọn kỳ" onchange="location='${path}?proj=${proj}&p='+this.value">${opts}</select>`;
}

function tabs(proj, period) {
  return `<div class="tabs">${PROJECTS.map((p) => `<a class="${p.id === proj ? "on" : ""}" href="${link(p.id, period)}"><span class="pdot" style="background:${p.color}"></span>${esc(p.short)}</a>`).join("")}</div>`;
}

// ---------- khối ----------
function spark(series, color, H = 40) {
  const pts = series.filter((x) => x !== undefined);
  if (pts.length < 2) return `<svg width="100%" height="${H}" aria-hidden="true"></svg>`;
  const W = 200, min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1;
  const step = W / Math.max(1, series.length - 1);
  const xy = series.map((v, i) => (v === undefined ? null : [i * step, H - 5 - ((v - min) / span) * (H - 12)])).filter(Boolean);
  const d = xy.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const area = d + ` L${xy[xy.length - 1][0].toFixed(1)} ${H} L${xy[0][0].toFixed(1)} ${H} Z`;
  const last = xy[xy.length - 1];
  return `<svg width="100%" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${area}" fill="${color}22"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/><circle cx="${last[0]}" cy="${last[1]}" r="2.5" fill="${color}"/></svg>`;
}

function seriesOf(hist, idx, proj, id, n = 8) {
  return hist.slice(Math.max(0, idx - n + 1), idx + 1).map((h) => pv(h, proj)[id]);
}

function card(k, vals, prev, series) {
  const c = COLORS[k.group];
  const s = status(k, vals[k.id]);
  let meta = "";
  if (k.id === "ads_spend" && vals.ads_budget) meta = `${nf((vals.ads_spend || 0) / vals.ads_budget * 100, 0)}% ngân sách ${fmt(vals.ads_budget, "vnd", true)}`;
  else if (s) meta = `<span class="pill ${s.cls}">${s.txt}</span>`;
  else if (k.benchmark && !k.benchmark.compare) meta = "Benchmark Mỹ chỉ tham khảo";
  else if (vals[k.id] === undefined) meta = "Chưa có số kỳ này";
  return `<div class="card"><div class="top"><div class="tile" style="background:${c}1a;border-color:${c}40">${icon(k.group, c, 18)}</div>
<div><div class="t">${esc(k.name)}</div><div class="s">${esc(groupOf(k).name)}</div></div></div>
<div class="mid"><div class="v">${fmt(vals[k.id], k.unit, true)}</div>${deltaHtml(k, vals[k.id], prev[k.id], true)}</div>
<div class="meta">${meta}</div><div class="spark">${spark(series, c)}</div></div>`;
}

function funnel(vals) {
  const st = FUNNEL.map(([id, name]) => ({ id, name, v: vals[id] })).filter((s) => s.v);
  if (st.length < 2) return `<div class="panel"><h3><span class="bar-h"></span>Hành trình chuyển đổi</h3><div class="sub2">Cần ít nhất 2 bước có số (hiển thị, nhấp, phiên tương tác, key events, đăng ký) để vẽ phễu.</div></div>`;
  const W = 1000, H = 230, top = 46, colW = 18, gap = (W - colW) / (st.length - 1);
  const max = Math.log10(Math.max(...st.map((s) => s.v)) + 1);
  const hOf = (v) => 24 + (H - top - 34) * (Math.log10(v + 1) / max);
  const pal = ["#0072CE", "#3a8fe0", "#78BE20", "#FFA300", "#B9975B"];
  let svg = "";
  st.forEach((s, i) => {
    const x = i * gap, h = hOf(s.v), y = H - 10 - h, col = pal[i % pal.length];
    if (i < st.length - 1) {
      const n = st[i + 1], nx = (i + 1) * gap, nh = hOf(n.v), ny = H - 10 - nh;
      svg += `<path d="M${x + colW} ${y} C${x + colW + gap * 0.45} ${y}, ${nx - gap * 0.45} ${ny}, ${nx} ${ny} L${nx} ${H - 10} L${x + colW} ${H - 10} Z" fill="${col}1c"/>`;
      const rate = (n.v / s.v) * 100;
      svg += `<text x="${x + colW + (gap - colW) / 2}" y="${Math.min(y, ny) + (H - 10 - Math.min(y, ny)) / 2}" text-anchor="middle" font-size="13" font-weight="700" fill="#3a4458">${nf(rate, rate < 1 ? 2 : 1)}%</text>`;
    }
    svg += `<rect x="${x}" y="${y}" width="${colW}" height="${h}" rx="4" fill="${col}"/>`;
    const anchor = i === 0 ? "start" : i === st.length - 1 ? "end" : "middle";
    const tx = i === 0 ? x : i === st.length - 1 ? x + colW : x + colW / 2;
    svg += `<text x="${tx}" y="${y - 22}" text-anchor="${anchor}" font-size="12" fill="#6a7385">${esc(s.name)}</text><text x="${tx}" y="${y - 6}" text-anchor="${anchor}" font-size="15" font-weight="700" fill="#1b2333">${fmt(s.v, "count", true)}</text>`;
  });
  return `<div class="panel"><h3><span class="bar-h"></span>Hành trình chuyển đổi</h3><div class="sub2">Tỷ lệ giữa hai bước liền nhau. Chiều cao cột theo thang log để các bước chênh lệch lớn vẫn nhìn được. Số quảng cáo và số website đến từ hai nguồn khác nhau nên tỷ lệ nhấp → phiên chỉ để tham khảo.</div>
<svg class="funnel" viewBox="0 0 ${W} ${H}" role="img" aria-label="Phễu chuyển đổi">${svg}</svg></div>`;
}

function donut(vals) {
  const comp = KPIS.filter((k) => k.benchmark && k.benchmark.compare);
  const ok = comp.filter((k) => status(k, vals[k.id])?.cls === "ok").length;
  const warn = comp.filter((k) => status(k, vals[k.id])?.cls === "warn").length;
  const none = comp.length - ok - warn;
  const R = 54, C = 2 * Math.PI * R;
  let off = 0;
  const seg = (n, col) => {
    if (!n) return "";
    const len = (n / comp.length) * C;
    const s = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${col}" stroke-width="16" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`;
    off += len;
    return s;
  };
  const w = comp.map((k) => ({ k, r: ratio(k, vals[k.id]) })).filter((x) => x.r !== null && x.r < 1).sort((a, b) => a.r - b.r);
  return `<div class="panel"><h3><span class="bar-h"></span>Tình trạng so với benchmark</h3><div class="sub2">${comp.length} chỉ số tỷ lệ có benchmark để so</div>
<div class="donut-wrap"><svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="${ok} đạt, ${warn} dưới benchmark, ${none} chưa có số">
<circle r="${R}" cx="70" cy="70" fill="none" stroke="#eef2f7" stroke-width="16"/>${seg(ok, "#9fd36a")}${seg(warn, "#f4a3b1")}${seg(none, "#d7dee8")}
<text x="70" y="66" text-anchor="middle" font-size="22" font-weight="700" fill="#1b2333">${ok}/${comp.length}</text>
<text x="70" y="86" text-anchor="middle" font-size="11" fill="#6a7385">đạt benchmark</text></svg><ul class="legend">
<li><span class="dot" style="background:#9fd36a"></span><b>${ok}</b>Đạt benchmark</li>
<li><span class="dot" style="background:#f4a3b1"></span><b>${warn}</b>Dưới benchmark</li>
<li><span class="dot" style="background:#d7dee8"></span><b>${none}</b>Chưa có số</li></ul></div>
${w.length ? `<ul class="watch"><li><b>Cần chú ý</b><span class="def">so với benchmark</span></li>${w.map(({ k, r }) => `<li><span>${esc(k.name)}</span><span class="pill warn">${nf(r * 100, 0)}%</span></li>`).join("")}</ul>` : ""}
<p class="def" style="margin:12px 0 0">Chỉ số chi phí không chấm vì benchmark là USD tại Mỹ.</p></div>`;
}

function bars(vals) {
  const items = KPIS.map((k) => ({ k, r: ratio(k, vals[k.id]) })).filter((x) => x.r !== null);
  const head = `<h3><span class="bar-h"></span>VEC so với benchmark</h3><div class="sub2">Phần trăm so với mức benchmark, 100% là bằng benchmark. Chỉ số càng thấp càng tốt (hủy đăng ký) đã quy đổi chiều.</div>`;
  if (!items.length) return `<div class="panel">${head}<div class="empty" style="margin:0">Chưa có số tỷ lệ nào cho kỳ này.</div></div>`;
  const MAX = 1.5;
  const cols = items.map(({ k, r }) => {
    const c = COLORS[k.group];
    const h = Math.max(3, (Math.min(r, MAX) / MAX) * 100);
    return `<div class="bar" title="${esc(k.name)}: VEC ${fmt(vals[k.id], k.unit)}, benchmark ${nf(k.benchmark.value)}%"><div class="pct" style="bottom:calc(${h}% + 6px)">${nf(r * 100, 0)}%</div>
<div class="col" style="height:${h}%;background:linear-gradient(180deg,${c}38,${c}0d);border-color:${c}"></div></div>`;
  }).join("");
  const labs = items.map(({ k }) => { const s = status(k, vals[k.id]); return `<div><span class="pill ${s.cls}">${fmt(vals[k.id], k.unit)}</span><br>${esc(k.name)}</div>`; }).join("");
  return `<div class="panel">${head}<div class="bars"><div class="line" style="bottom:${(1 / MAX) * 100}%"><span>Mức benchmark</span></div>${cols}</div><div class="barlabels">${labs}</div></div>`;
}

function compare(cur, prev, proj, period) {
  const rows = PROJECTS.filter((p) => p.id !== "ALL").concat(PROJECTS.filter((p) => p.id === "ALL"));
  const head = COMPARE_IDS.map((id) => `<th>${esc(K(id).name.replace(" (VND)", ""))}</th>`).join("");
  const body = rows.map((p) => {
    const v = pv(cur, p.id), pr = pv(prev, p.id);
    const cells = COMPARE_IDS.map((id) => {
      const k = K(id), s = status(k, v[id]);
      return `<td><span class="val"${s ? ` style="color:var(--${s.cls})"` : ""}>${fmt(v[id], k.unit, true)}</span>${deltaHtml(k, v[id], pr[id], true)}</td>`;
    }).join("");
    return `<tr class="${p.id === proj ? "on" : ""}${p.id === "ALL" ? " total" : ""}"><td class="pn"><a href="${link(p.id, period)}"><span class="pdot" style="background:${p.color}"></span><span>${esc(p.short)}<small>${esc(p.id === "ALL" ? "Tổng hợp" : p.name.split("·")[1] || "Thương hiệu, cho thuê")}</small></span></a></td>${cells}</tr>`;
  }).join("");
  return `<div class="panel"><h3><span class="bar-h"></span>So sánh dự án · Kỳ ${esc(label(period))}</h3><div class="sub2">Bấm tên dự án để xem chi tiết. Mũi tên là thay đổi so với kỳ trước của chính dự án đó; số tô xanh hoặc đỏ là đạt hoặc dưới benchmark.</div>
<div class="tablewrap"><table class="cmp"><thead><tr><th>Dự án</th>${head}</tr></thead><tbody>${body}</tbody></table></div></div>`;
}

function trend(hist, idx, proj) {
  const win = hist.slice(Math.max(0, idx - 11), idx + 1);
  const items = KPIS.filter((k) => k.highlight).map((k) => {
    const series = win.map((h) => pv(h, proj)[k.id]);
    return `<div class="tr"><div class="n">${esc(k.name)}</div><div class="v">${fmt(series[series.length - 1], k.unit, true)}</div>${spark(series, COLORS[k.group], 36)}</div>`;
  }).join("");
  return `<div class="panel"><h3><span class="bar-h"></span>Xu hướng chỉ số nổi bật</h3><div class="sub2">${win.length > 1 ? `Từ kỳ ${esc(label(win[0].period))} đến ${esc(label(win[win.length - 1].period))}` : "Tối đa 12 kỳ gần nhất"}</div><div class="trend">${items}</div></div>`;
}

function sources() {
  const seen = new Map();
  for (const k of KPIS) if (k.benchmark && !seen.has(k.benchmark.url)) seen.set(k.benchmark.url, { ...k.benchmark, color: COLORS[k.group] });
  const li = [...seen.values()].map((b) => `<li><span class="dot" style="background:${b.color};margin-top:4px"></span><div><a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(b.source)}</a><br><span class="def">${esc(b.period)}</span></div></li>`).join("");
  return `<div class="panel" id="nguon"><h3><span class="bar-h"></span>Nguồn benchmark</h3><div class="sub2">Kiểm lại ngày ${CHECKED_ON}</div><ul class="src">${li}
<li><span class="dot" style="background:${COLORS.web};margin-top:4px"></span><div><a href="https://support.google.com/analytics/answer/12195621" target="_blank" rel="noopener">Google Analytics Help</a><br><span class="def">Định nghĩa chỉ số GA4, không dùng benchmark ngoài</span></div></li></ul></div>`;
}

function tables(vals, prev) {
  let out = `<div class="filters"><b>Bảng chi tiết</b><label><input type="checkbox" id="fWarn" data-filter> Chỉ xem chỉ số dưới benchmark</label><label><input type="checkbox" id="fEmpty" data-filter> Ẩn chỉ số chưa có số</label></div>`;
  for (const g of GROUPS) {
    const c = COLORS[g.id];
    out += `<div class="gtable"><h2 class="sec" id="${g.id}"><span class="tile" style="width:30px;height:30px;border-radius:9px;background:${c}1a;border-color:${c}40">${icon(g.id, c, 16)}</span>${esc(g.name)}</h2>
<table><thead><tr><th style="width:26%">Chỉ số</th><th style="width:16%">Thực tế</th><th style="width:30%">Benchmark</th><th>Nguồn</th></tr></thead><tbody>`;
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
  const top = `<div class="crumb"><a href="${link("ALL", period)}">Dashboard</a> / <b>${esc(pj.short)}</b>${cur ? " / Kỳ " + esc(label(period)) : ""}</div>${tabs(proj, period)}${periodSelect(hist, cur, proj, "/")}
<form method="post" action="/sync?months=12&back=${encodeURIComponent(link(proj, period))}" style="margin:0"><button class="btn" type="submit" title="Lấy lại số 12 tháng từ GA4, Google Sheets và Meta">↻ Đồng bộ ngay</button></form>`;
  const syncLine = sync
    ? `<span class="def">Đồng bộ Google, Meta lần cuối ${esc(new Date(sync.at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }))}${sync.ok ? "" : ` · <span style="color:var(--warn)" title="${esc(sync.errors.join("; "))}">${sync.errors.length} lỗi: ${esc(sync.errors[0].slice(0, 90))}${sync.errors[0].length > 90 ? "…" : ""}</span>`}</span>`
    : `<span class="def">Chưa đồng bộ Google lần nào</span>`;
  let c = `<div class="hero"><span class="pdot" style="background:${pj.color};width:14px;height:14px"></span><h1>${esc(pj.name)}</h1><span style="margin-left:auto">${syncLine}</span></div>`;
  if (!cur) c += `<div class="empty">Chưa có số thực tế. Bấm <a href="/edit">Cập nhật số</a> để nhập kỳ đầu tiên, hoặc bấm Đồng bộ Google để nạp số từ GA4 và file tổng quảng cáo.</div>`;
  else if (!Object.keys(vals).length) c += `<div class="empty">Kỳ ${esc(label(period))} chưa có số cho ${esc(pj.short)}. Chọn kỳ khác, hoặc bấm <a href="/edit?proj=${proj}&p=${period}">Cập nhật số</a>.</div>`;
  c += `<div class="cards">${CARD_IDS.map((id) => card(K(id), vals, pr, cur ? seriesOf(hist, idx, proj, id) : [])).join("")}</div>`;
  c += funnel(vals);
  if (cur) c += compare(cur, prev, proj, period);
  c += `<div class="grid2">${donut(vals)}${bars(vals)}</div>`;
  c += `<div class="grid2b">${cur ? trend(hist, idx, proj) : `<div class="panel"><h3>Xu hướng chỉ số nổi bật</h3><div class="sub2">Sẽ hiện khi có số từ 2 kỳ</div></div>`}${sources()}</div>`;
  c += tables(vals, pr);
  c += `<p class="note">Số WordStream là dữ liệu chiến dịch tại Mỹ; chi phí bằng USD nên chỉ để tham khảo. Tỷ lệ mở email bị ảnh hưởng bởi Apple Mail Privacy Protection. Dự án "Khác" trong file tổng quảng cáo được tính vào VEC.${cur ? ` Cập nhật lần cuối: ${esc(new Date(cur.updatedAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }))} (${cur.by === "google" ? "tự động từ Google" : cur.by === "api" ? "tự động" : "nhập tay"}).` : ""}</p>`;
  return shell("VEC Digital KPI · " + pj.short, { proj, period, page: "home" }, top, c);
}

export function renderEdit(hist, p, proj = "ALL") {
  const { cur } = pick(hist, p);
  const now = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7);
  const period = p || (cur ? cur.period : now);
  const vals = pv(hist.find((h) => h.period === period), proj);
  const top = `<div class="crumb"><a href="${link(proj, period)}">Dashboard</a> / <b>Cập nhật số</b></div><a class="btn" href="${link(proj, period)}">Về dashboard</a>`;
  const opts = PROJECTS.map((x) => `<option value="${x.id}"${x.id === proj ? " selected" : ""}>${esc(x.name)}</option>`).join("");
  let c = `<form method="post" action="/api/actuals"><div class="panel"><div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center">
<label><b>Dự án</b> &nbsp;<select name="project" onchange="location='/edit?proj='+this.value+'&p='+document.querySelector('[name=period]').value">${opts}</select></label>
<label><b>Kỳ báo cáo (YYYY-MM)</b> &nbsp;<input type="text" name="period" value="${esc(period)}" pattern="\\d{4}-(0[1-9]|1[0-2])" required></label></div>
<p class="def" style="margin:8px 0 0">Phần trăm nhập số (3,5 nghĩa là 3,5%). Tiền nhập VND. Ô để trống thì giữ số cũ. "Tất cả dự án" là số tổng, nhập riêng (dashboard không tự cộng các dự án vì tỷ lệ không cộng được).</p></div>`;
  for (const g of GROUPS) {
    const col = COLORS[g.id];
    c += `<h2 class="sec"><span class="tile" style="width:30px;height:30px;border-radius:9px;background:${col}1a;border-color:${col}40">${icon(g.id, col, 16)}</span>${esc(g.name)}</h2><table class="panel" style="padding:0"><tbody>`;
    for (const k of KPIS.filter((x) => x.group === g.id)) {
      c += `<tr><td style="width:45%"><b>${esc(k.name)}</b><div class="def">${esc(k.def)}</div></td><td><input type="text" inputmode="decimal" name="${k.id}" value="${vals[k.id] ?? ""}"> ${k.unit === "pct" ? "%" : k.unit === "vnd" ? "VND" : ""}</td></tr>`;
    }
    c += `</tbody></table>`;
  }
  c += `<p><button class="btn primary" type="submit">Lưu số</button></p></form>`;
  return shell("Cập nhật số · VEC Digital KPI", { proj, period, page: "edit" }, top, c);
}
