// Giao diện dashboard: nền sáng gradient xanh nhạt, sidebar trái, thẻ KPI có icon pastel,
// biểu đồ cột pastel so với benchmark, vòng tròn tình trạng, đường xu hướng. Màu theo 5 màu chính của VEC.
import { KPIS, GROUPS, CHECKED_ON } from "./kpis.js";

const COLORS = { web: "#0072CE", google: "#78BE20", meta: "#FFA300", email: "#E4002B", event: "#B9975B" };
const CARD_IDS = ["ga_users", "ga_key_events", "gg_ctr", "fb_cpl", "ev_registrations"];

const ICONS = {
  web: '<path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/><circle cx="12" cy="12" r="9"/>',
  google: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  meta: '<path d="M4 15V9a1 1 0 0 1 1-1h3l7-4v16l-7-4H5a1 1 0 0 1-1-1Z"/><path d="M19 9a4 4 0 0 1 0 6"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  event: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 15h3"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/>',
  home: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  book: '<path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3Z"/><path d="M4 17a3 3 0 0 1 3-3h11"/>',
};
const icon = (name, color = "currentColor", size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (v, d = 2) => v.toLocaleString("vi-VN", { maximumFractionDigits: d });
const label = (p) => (p ? p.slice(5) + "/" + p.slice(0, 4) : "");
const groupOf = (k) => GROUPS.find((g) => g.id === k.group);

function fmt(v, unit) {
  if (v === undefined || v === null) return "–";
  if (unit === "pct") return nf(v) + "%";
  if (unit === "vnd") return Math.round(v).toLocaleString("vi-VN") + " ₫";
  if (unit === "sec") return nf(v, 0) + " giây";
  return Math.round(v).toLocaleString("vi-VN");
}

// tỷ lệ so với benchmark, quy về "càng cao càng tốt": 1 = bằng benchmark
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

function delta(k, v, prev) {
  if (v === undefined || prev === undefined || prev === 0) return "";
  const pct = ((v - prev) / Math.abs(prev)) * 100;
  const up = pct >= 0;
  const good = k.better ? (k.better === "up") === up : null;
  const cls = good === null ? "" : good ? "ok" : "warn";
  return `<span class="delta ${cls}">${up ? "▲" : "▼"} ${nf(Math.abs(pct), 1)}% so với kỳ trước</span>`;
}

function pick(hist, p) {
  if (!hist.length) return { cur: null, prev: null, idx: -1 };
  let i = p ? hist.findIndex((h) => h.period === p) : hist.length - 1;
  if (i < 0) i = hist.length - 1;
  return { cur: hist[i], prev: i > 0 ? hist[i - 1] : null, idx: i };
}

// ---------- khung trang ----------
function shell(title, active, top, content) {
  const nav = [
    `<a class="nav${active === "home" ? " on" : ""}" href="/">${icon("home")}Tổng quan</a>`,
    ...GROUPS.map((g) => `<a class="nav" href="/#${g.id}">${icon(g.id)}${esc(g.name)}</a>`),
    `<a class="nav${active === "edit" ? " on" : ""}" href="/edit">${icon("edit")}Cập nhật số</a>`,
    `<a class="nav" href="/#nguon">${icon("book")}Nguồn benchmark</a>`,
  ].join("");
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(title)}</title><style>${CSS}</style></head><body>
<div class="app"><aside><div class="brand"><span class="logo">VEC</span><span>Digital KPI</span></div><nav>${nav}</nav>
<div class="aside-foot">Benchmark kiểm ngày ${CHECKED_ON}</div></aside>
<div class="main"><div class="topbar">${top}</div>${content}</div></div></body></html>`;
}

const CSS = `
:root{--blue:#0072CE;--green:#78BE20;--yellow:#FFA300;--red:#E4002B;--dusty:#B9975B;--ink:#1b2333;--mute:#6a7385;--line:#e6eaf1;--panel:#fff;--ok:#3d7d12;--warn:#c4001f}
*{box-sizing:border-box}html,body{margin:0}
body{font-family:Arial,Helvetica,sans-serif;color:var(--ink);font-size:14px;line-height:1.45;min-height:100vh;
background:radial-gradient(1200px 700px at 8% -10%,#d9ecff 0,transparent 60%),radial-gradient(900px 600px at 100% 0,#e6f0ff 0,transparent 55%),linear-gradient(160deg,#eef5fd 0,#dfeaf8 100%)}
.app{display:grid;grid-template-columns:232px 1fr;gap:0;max-width:1440px;margin:20px auto;background:rgba(255,255,255,.72);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.9);border-radius:22px;box-shadow:0 20px 60px rgba(20,60,120,.12);overflow:hidden}
aside{background:rgba(247,250,255,.9);border-right:1px solid var(--line);padding:18px 14px;display:flex;flex-direction:column;gap:14px}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:15px;padding:4px 6px 10px}
.logo{background:var(--blue);color:#fff;border-radius:9px;padding:5px 8px;font-size:13px;letter-spacing:.5px}
nav{display:flex;flex-direction:column;gap:2px}
.nav{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:10px;color:#3a4458;text-decoration:none;font-size:13px}
.nav:hover{background:#eaf2fc}.nav.on{background:linear-gradient(90deg,#d7ebff,#eaf5ff);color:var(--blue);font-weight:700}
.aside-foot{margin-top:auto;font-size:11px;color:var(--mute);padding:6px}
.main{padding:16px 20px 28px;min-width:0}
.topbar{display:flex;align-items:center;gap:12px;padding:4px 2px 14px;border-bottom:1px solid var(--line);margin-bottom:16px;flex-wrap:wrap}
.crumb{flex:1;font-size:14px;color:var(--mute)}.crumb b{color:var(--ink)}
select,.chip{font:inherit;font-size:13px;border:1px solid var(--line);background:#fff;border-radius:10px;padding:7px 10px;color:var(--ink)}
.btn{display:inline-flex;align-items:center;gap:8px;background:#e9f6d9;color:#2f5f0c;border:1px solid #cfe9b0;border-radius:10px;padding:7px 14px;text-decoration:none;font-weight:700;font-size:13px;cursor:pointer}
.btn.primary{background:var(--blue);border-color:var(--blue);color:#fff}
.cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:14px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:16px;overflow:hidden;display:flex;flex-direction:column}
.card .top{display:flex;gap:10px;padding:12px 12px 6px;align-items:flex-start}
.tile{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;flex:none;border:1px solid}
.card .t{font-weight:700;font-size:13px}.card .s{font-size:11px;color:var(--mute)}
.card .bot{display:flex;align-items:flex-end;gap:10px;padding:8px 12px 12px;margin-top:auto}
.card .v{font-size:24px;font-weight:700;letter-spacing:-.3px;white-space:nowrap}
.card .meta{font-size:11px;color:var(--mute);line-height:1.35}
.grid2{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.6fr);gap:12px;margin-bottom:14px}
.grid2b{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,.8fr);gap:12px;margin-bottom:14px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:14px 16px}
.panel h3{margin:0;font-size:14px}.panel .sub{font-size:12px;color:var(--mute);margin:2px 0 12px}
.donut-wrap{display:flex;gap:16px;align-items:center}
.legend{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px;font-size:13px}
.legend li{display:flex;gap:8px;align-items:center}.dot{width:10px;height:10px;border-radius:50%;flex:none}
.legend b{font-size:18px;margin-right:4px}
.bars{display:flex;align-items:flex-end;gap:10px;height:200px;margin-top:30px;position:relative;border-bottom:1px solid var(--line)}
.bars .line{position:absolute;left:0;right:0;border-top:1.5px dashed #8aa3c2;z-index:1}
.bars .line span{position:absolute;left:0;top:-9px;z-index:2;border-radius:6px;border:1px solid var(--line);font-size:11px;color:var(--mute);background:#fff;padding:0 4px}
.bar{flex:1;min-width:0;height:100%;position:relative}
.bar .pct{position:absolute;left:0;right:0;text-align:center;font-weight:700;font-size:15px}
.bar .col{position:absolute;left:0;right:0;bottom:0;border-radius:8px 8px 0 0;border-top:3px solid}
.watch{list-style:none;margin:14px 0 0;padding:12px 0 0;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:8px;font-size:12px}
.watch li{display:flex;justify-content:space-between;gap:8px}
.barlabels{display:flex;gap:10px;margin-top:8px}.barlabels div{flex:1;min-width:0;text-align:center;font-size:11px;color:var(--mute)}
.barlabels .pill{margin-bottom:4px}
.trend{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
.tr{border:1px solid var(--line);border-radius:12px;padding:10px 12px}.tr .n{font-size:12px;color:var(--mute)}.tr .v{font-weight:700;font-size:16px}
.src{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:10px;font-size:12px}
.src li{display:flex;gap:8px}.src a{color:var(--blue)}
.pill{display:inline-block;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700}
.pill.ok{background:#eaf6dc;color:var(--ok)}.pill.warn{background:#fde8ec;color:var(--warn)}
.delta{display:block;font-size:11px;color:var(--mute)}.delta.ok{color:var(--ok)}.delta.warn{color:var(--warn)}
h2.sec{display:flex;align-items:center;gap:10px;font-size:15px;margin:22px 0 10px}
table{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden}
th,td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:top}tr:last-child td{border-bottom:0}
th{background:#f5f8fc;font-size:12px;color:var(--mute);font-weight:700}
td.num{white-space:nowrap;font-weight:700}.def{color:var(--mute);font-size:12px}a{color:var(--blue)}
.empty{background:#fff;border:1px dashed #bcd0e8;padding:16px 18px;border-radius:14px;margin-bottom:14px;color:#3a4458}
input[type=text]{width:180px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;font:inherit}
.note{color:var(--mute);font-size:12px;margin-top:18px}
@media (max-width:1100px){.cards{grid-template-columns:repeat(2,minmax(0,1fr))}.grid2,.grid2b{grid-template-columns:minmax(0,1fr)}.panel{overflow-x:auto}.bars,.barlabels{min-width:640px}}
@media (max-width:760px){.app{grid-template-columns:minmax(0,1fr);margin:0;border-radius:0}aside{display:none}.cards{grid-template-columns:minmax(0,1fr)}.main{padding:12px}table{display:block;overflow-x:auto}.donut-wrap{flex-wrap:wrap}}
`;

function periodSelect(hist, cur, path) {
  if (!hist.length) return "";
  const opts = hist.slice().reverse().map((h) => `<option value="${esc(h.period)}"${cur && h.period === cur.period ? " selected" : ""}>Kỳ ${esc(label(h.period))}</option>`).join("");
  return `<select aria-label="Chọn kỳ" onchange="location='${path}?p='+this.value">${opts}</select>`;
}

// ---------- các khối ----------
function card(k, vals, pv) {
  const c = COLORS[k.group];
  const s = status(k, vals[k.id]);
  const b = k.benchmark;
  return `<div class="card"><div class="top"><div class="tile" style="background:${c}1a;border-color:${c}40">${icon(k.group, c, 20)}</div>
<div><div class="t">${esc(k.name)}</div><div class="s">${esc(groupOf(k).name)}</div></div></div>
<div class="bot"><div class="v">${fmt(vals[k.id], k.unit)}</div><div class="meta">${s ? `<span class="pill ${s.cls}">${s.txt}</span>` : b && !b.compare ? "Benchmark Mỹ chỉ tham khảo" : ""}${delta(k, vals[k.id], pv[k.id]) || (vals[k.id] === undefined ? "Chưa có số kỳ này" : "")}</div></div></div>`;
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
  const svg = `<svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="${ok} đạt, ${warn} dưới benchmark, ${none} chưa có số">
<circle r="${R}" cx="70" cy="70" fill="none" stroke="#eef2f7" stroke-width="16"/>${seg(ok, "#9fd36a")}${seg(warn, "#f4a3b1")}${seg(none, "#d7dee8")}
<text x="70" y="66" text-anchor="middle" font-size="22" font-weight="700" fill="#1b2333">${ok}/${comp.length}</text>
<text x="70" y="86" text-anchor="middle" font-size="11" fill="#6a7385">đạt benchmark</text></svg>`;
  return `<div class="panel"><h3>Tình trạng so với benchmark</h3><div class="sub">${comp.length} chỉ số tỷ lệ có benchmark để so</div>
<div class="donut-wrap">${svg}<ul class="legend">
<li><span class="dot" style="background:#9fd36a"></span><b>${ok}</b>Đạt benchmark</li>
<li><span class="dot" style="background:#f4a3b1"></span><b>${warn}</b>Dưới benchmark</li>
<li><span class="dot" style="background:#d7dee8"></span><b>${none}</b>Chưa có số</li></ul></div>
${watch(comp, vals)}<p class="def" style="margin:12px 0 0">Chỉ số chi phí không chấm vì benchmark là USD tại Mỹ.</p></div>`;
}

function watch(comp, vals) {
  const w = comp.map((k) => ({ k, r: ratio(k, vals[k.id]) })).filter((x) => x.r !== null && x.r < 1).sort((a, b) => a.r - b.r);
  if (!w.length) return "";
  return `<ul class="watch"><li><b>Cần chú ý</b><span class="def">so với benchmark</span></li>${w.map(({ k, r }) => `<li><span>${esc(k.name)}</span><span class="pill warn">${nf(r * 100, 0)}%</span></li>`).join("")}</ul>`;
}

function bars(vals) {
  const items = KPIS.map((k) => ({ k, r: ratio(k, vals[k.id]) })).filter((x) => x.r !== null);
  if (!items.length) return `<div class="panel"><h3>VEC so với benchmark</h3><div class="sub">Phần trăm so với mức benchmark, 100% là bằng benchmark</div><div class="empty" style="margin:0">Chưa có số tỷ lệ nào cho kỳ này.</div></div>`;
  const MAX = 1.5; // cột cao nhất = 150% benchmark
  const cols = items.map(({ k, r }) => {
    const c = COLORS[k.group];
    const h = Math.max(3, (Math.min(r, MAX) / MAX) * 100);
    return `<div class="bar" title="${esc(k.name)}: VEC ${fmt(vals[k.id], k.unit)}, benchmark ${nf(k.benchmark.value)}%"><div class="pct" style="bottom:calc(${h}% + 6px)">${nf(r * 100, 0)}%</div>
<div class="col" style="height:${h}%;background:linear-gradient(180deg,${c}38,${c}0d);border-color:${c}"></div></div>`;
  }).join("");
  const labs = items.map(({ k }) => { const s = status(k, vals[k.id]); return `<div><span class="pill ${s.cls}">${fmt(vals[k.id], k.unit)}</span><br>${esc(k.name)}</div>`; }).join("");
  return `<div class="panel"><h3>VEC so với benchmark</h3><div class="sub">Phần trăm so với mức benchmark, 100% là bằng benchmark. Chỉ số càng thấp càng tốt (hủy đăng ký) đã quy đổi chiều.</div>
<div class="bars"><div class="line" style="bottom:${(1 / MAX) * 100}%"><span>Mức benchmark</span></div>${cols}</div><div class="barlabels">${labs}</div></div>`;
}

function spark(series, color) {
  const pts = series.filter((x) => x !== undefined);
  if (pts.length < 2) return `<div class="def">Cần từ 2 kỳ để vẽ xu hướng</div>`;
  const W = 180, H = 40, min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1;
  const step = W / (series.length - 1);
  const xy = series.map((v, i) => (v === undefined ? null : [i * step, H - 4 - ((v - min) / span) * (H - 8)])).filter(Boolean);
  const d = xy.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const area = d + ` L${xy[xy.length - 1][0].toFixed(1)} ${H} L${xy[0][0].toFixed(1)} ${H} Z`;
  const last = xy[xy.length - 1];
  return `<svg width="100%" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${area}" fill="${color}1f"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/><circle cx="${last[0]}" cy="${last[1]}" r="3" fill="${color}"/></svg>`;
}

function trend(hist, idx) {
  const win = hist.slice(Math.max(0, idx - 11), idx + 1);
  const items = KPIS.filter((k) => k.highlight).map((k) => {
    const series = win.map((h) => h.values[k.id]);
    return `<div class="tr"><div class="n">${esc(k.name)}</div><div class="v">${fmt(series[series.length - 1], k.unit)}</div>${spark(series, COLORS[k.group])}</div>`;
  }).join("");
  return `<div class="panel"><h3>Xu hướng chỉ số nổi bật</h3><div class="sub">${win.length > 1 ? `Từ kỳ ${esc(label(win[0].period))} đến ${esc(label(win[win.length - 1].period))}` : "Tối đa 12 kỳ gần nhất"}</div><div class="trend">${items}</div></div>`;
}

function sources() {
  const seen = new Map();
  for (const k of KPIS) if (k.benchmark && !seen.has(k.benchmark.url)) seen.set(k.benchmark.url, { ...k.benchmark, color: COLORS[k.group] });
  const li = [...seen.values()].map((b) => `<li><span class="dot" style="background:${b.color};margin-top:4px"></span><div><a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(b.source)}</a><br><span class="def">${esc(b.period)}</span></div></li>`).join("");
  return `<div class="panel" id="nguon"><h3>Nguồn benchmark</h3><div class="sub">Kiểm lại ngày ${CHECKED_ON}</div><ul class="src">${li}
<li><span class="dot" style="background:${COLORS.web};margin-top:4px"></span><div><a href="https://support.google.com/analytics/answer/12195621" target="_blank" rel="noopener">Google Analytics Help</a><br><span class="def">Định nghĩa chỉ số GA4, không dùng benchmark ngoài</span></div></li></ul></div>`;
}

function tables(vals, pv) {
  let out = "";
  for (const g of GROUPS) {
    const c = COLORS[g.id];
    out += `<h2 class="sec" id="${g.id}"><span class="tile" style="width:30px;height:30px;border-radius:9px;background:${c}1a;border-color:${c}40">${icon(g.id, c, 16)}</span>${esc(g.name)}</h2>
<table><thead><tr><th style="width:26%">Chỉ số</th><th style="width:16%">VEC thực tế</th><th style="width:30%">Benchmark</th><th>Nguồn</th></tr></thead><tbody>`;
    for (const k of KPIS.filter((x) => x.group === g.id)) {
      const s = status(k, vals[k.id]);
      const b = k.benchmark;
      out += `<tr><td><b>${esc(k.name)}</b><div class="def">${esc(k.def)}${k.docUrl ? ` <a href="${esc(k.docUrl)}" target="_blank" rel="noopener">Định nghĩa gốc</a>` : ""}</div></td>
<td class="num">${fmt(vals[k.id], k.unit)}${s ? `<br><span class="pill ${s.cls}">${s.txt}</span>` : ""}${delta(k, vals[k.id], pv[k.id])}</td>
<td>${b ? esc(b.label) : `<span class="def">Không dùng benchmark ngoài, theo dõi xu hướng giữa các kỳ.</span>`}</td>
<td class="def">${b ? `<a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(b.source)}</a><br>${esc(b.period)}` : "–"}</td></tr>`;
    }
    out += `</tbody></table>`;
  }
  return out;
}

// ---------- trang ----------
export function renderDashboard(hist, p) {
  const { cur, prev, idx } = pick(hist, p);
  const vals = cur ? cur.values : {};
  const pv = prev ? prev.values : {};
  const top = `<div class="crumb">Dashboard / <b>${cur ? "Kỳ " + esc(label(cur.period)) : "Chưa có kỳ nào"}</b></div>${periodSelect(hist, cur, "/")}
<a class="btn" href="/edit${cur ? "?p=" + esc(cur.period) : ""}">${icon("edit", "#2f5f0c", 16)}Cập nhật số</a>`;
  let c = "";
  if (!cur) c += `<div class="empty">Chưa có số thực tế. Bấm <a href="/edit">Cập nhật số</a> để nhập kỳ đầu tiên, hoặc cho Apps Script đẩy số vào <code>/api/actuals</code>. Benchmark bên dưới vẫn xem được.</div>`;
  c += `<div class="cards">${CARD_IDS.map((id) => card(KPIS.find((k) => k.id === id), vals, pv)).join("")}</div>`;
  c += `<div class="grid2">${donut(vals)}${bars(vals)}</div>`;
  c += `<div class="grid2b">${cur ? trend(hist, idx) : `<div class="panel"><h3>Xu hướng chỉ số nổi bật</h3><div class="sub">Sẽ hiện khi có số từ 2 kỳ</div></div>`}${sources()}</div>`;
  c += tables(vals, pv);
  c += `<p class="note">Số WordStream là dữ liệu chiến dịch tại Mỹ; chi phí bằng USD nên chỉ để tham khảo. Tỷ lệ mở email bị ảnh hưởng bởi Apple Mail Privacy Protection.${cur ? ` Cập nhật lần cuối: ${esc(new Date(cur.updatedAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }))} (${cur.by === "api" ? "tự động" : "nhập tay"}).` : ""}</p>`;
  return shell("VEC Digital KPI", "home", top, c);
}

export function renderEdit(hist, p) {
  const { cur } = pick(hist, p);
  const now = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7);
  const period = p || (cur ? cur.period : now);
  const vals = (hist.find((h) => h.period === period) || {}).values || {};
  const top = `<div class="crumb">Dashboard / <b>Cập nhật số</b></div><a class="btn" href="/">Về dashboard</a>`;
  let c = `<form method="post" action="/api/actuals"><div class="panel" style="margin-bottom:6px"><label><b>Kỳ báo cáo (YYYY-MM)</b> &nbsp;<input type="text" name="period" value="${esc(period)}" pattern="\\d{4}-(0[1-9]|1[0-2])" required></label>
<p class="def" style="margin:8px 0 0">Phần trăm nhập số (3,5 nghĩa là 3,5%). Tiền nhập VND. Ô để trống thì giữ số cũ của kỳ đó.</p></div>`;
  for (const g of GROUPS) {
    const col = COLORS[g.id];
    c += `<h2 class="sec"><span class="tile" style="width:30px;height:30px;border-radius:9px;background:${col}1a;border-color:${col}40">${icon(g.id, col, 16)}</span>${esc(g.name)}</h2><table><tbody>`;
    for (const k of KPIS.filter((x) => x.group === g.id)) {
      c += `<tr><td style="width:45%"><b>${esc(k.name)}</b><div class="def">${esc(k.def)}</div></td><td><input type="text" inputmode="decimal" name="${k.id}" value="${vals[k.id] ?? ""}"> ${k.unit === "pct" ? "%" : k.unit === "vnd" ? "VND" : ""}</td></tr>`;
    }
    c += `</tbody></table>`;
  }
  c += `<p><button class="btn primary" type="submit">Lưu số</button></p></form>`;
  return shell("Cập nhật số · VEC Digital KPI", "edit", top, c);
}
