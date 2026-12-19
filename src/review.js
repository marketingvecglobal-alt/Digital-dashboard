// Đánh giá hiệu quả từng chiến dịch và quảng cáo, gợi ý Tiếp tục / Dừng / Tối ưu.
// Dữ liệu: KV "ads" = { "<kỳ>": bản dựng từ tools/build_ads.py (tab Raw + Báo cáo nghiệm thu của file DVQC) }.
// Mỗi gợi ý kèm lý do và nguồn. Ngưỡng nào là quy ước nội bộ (chưa có nguồn công khai) thì ghi rõ để người dùng chỉnh.
import { shell, esc, fmt, nf, icon, P } from "./ui.js";
import { KPIS, PROJECTS } from "./kpis.js";

const K = (id) => KPIS.find((k) => k.id === id);
const BM = {
  ctrTraffic: K("fb_ctr_traffic").benchmark,
  ctrLead: K("fb_ctr_lead").benchmark,
  cvrLead: K("fb_cvr_lead").benchmark,
};
const LEARN = { label: "WordStream, Facebook learning phase (cập nhật 26/11/2024)", url: "https://www.wordstream.com/blog/facebook-learning-phase" };
const FATIGUE = { label: "Meta for Developers, Creative fatigue", url: "https://developers.facebook.com/documentation/ads-commerce/marketing-api/ads-webhooks/creative-fatigue" };

// Ngưỡng dùng để gợi ý. "src" là nguồn; "noi_bo" nghĩa là quy ước nội bộ, chỉnh ở đây rồi deploy lại.
export const RULES = [
  { id: "plan", text: "So đơn giá thực tế (chi VND chia số kết quả) với đơn giá kế hoạch của từng hạng mục.", src: "File DVQC, tab Báo cáo nghiệm thu, cột Kế hoạch (i), chưa gồm phí target" },
  { id: "learn", value: 50, text: "Dưới 50 kết quả (nhấp với chiến dịch CPC, lead với CPL, 1.000 lượt hiển thị với CPM) thì chưa kết luận, chỉ theo dõi thêm.", src: "WordStream: nên có từ 50 sự kiện tối ưu trong 7 ngày để qua giai đoạn học", url: LEARN.url },
  { id: "budget", value: 20, text: "Khi tăng hoặc giảm ngân sách, giá thầu, mỗi ngày không đổi quá 20% để không quay lại giai đoạn học.", src: "WordStream, cùng bài trên", url: LEARN.url },
  { id: "bench", text: `CTR traffic so với ${nf(BM.ctrTraffic.value)}%; CTR lead so với ${nf(BM.ctrLead.value)}%; tỷ lệ chuyển đổi lead so với ${nf(BM.cvrLead.value)}% (trung bình mọi ngành).`, src: BM.ctrTraffic.source, url: BM.ctrTraffic.url },
  { id: "stopLead", text: "Chiến dịch lead đã chi bằng hoặc hơn một lần CPL kế hoạch mà chưa có lead nào: gợi ý dừng hoặc thay nội dung.", src: "Quy ước nội bộ, dựa trên CPL kế hoạch" },
  { id: "stop", value: 2, text: "Đủ dữ liệu mà đơn giá gấp từ 2 lần kế hoạch trở lên: gợi ý dừng.", src: "Quy ước nội bộ, chỉnh được" },
  { id: "fatigue", value: 30, text: "CTR ngày trọn vẹn gần nhất thấp hơn trung bình các ngày trước từ 30% trở lên (mỗi ngày từ 1.000 lượt hiển thị; ngày đang chạy dở không tính; không áp dụng cho chiến dịch CPM): dấu hiệu mỏi nội dung.", src: "Meta mô tả mỏi nội dung làm CTR giảm, chi phí tăng; ngưỡng 30% là quy ước nội bộ", url: FATIGUE.url },
  { id: "aud", value: 20, text: "Cùng một nội dung, tệp Lookalike rẻ hơn tệp gốc từ 20% (cả hai đủ 50 kết quả): gợi ý chuyển bớt ngân sách sang tệp rẻ hơn.", src: "Quy ước nội bộ, chỉnh được" },
];
const R = Object.fromEntries(RULES.filter((r) => r.value !== undefined).map((r) => [r.id, r.value]));

export const ACTS = {
  stop: { name: "Dừng", cls: "a-stop" },
  creative: { name: "Sửa nội dung", cls: "a-cre" },
  bid: { name: "Chỉnh giá thầu, ngân sách", cls: "a-bid" },
  audience: { name: "Đổi tệp đối tượng", cls: "a-aud" },
  watch: { name: "Theo dõi thêm", cls: "a-watch" },
  keep: { name: "Tiếp tục", cls: "a-keep" },
  off: { name: "Đã ngừng chạy", cls: "a-off" },
};
const ORDER = ["stop", "creative", "bid", "audience", "watch", "keep", "off"];
const TYPE = { CPC: "nhấp", CPL: "lead", CPM: "1.000 hiển thị" };
const vnd = (v) => fmt(v, "vnd");
const dm = (d) => (d ? d.slice(8, 10) + "/" + d.slice(5, 7) : "");

function metrics(days, type, partial) {
  const m = { vnd: 0, impr: 0, clk: 0, lead: 0, hasClk: false };
  const byDay = {};
  for (const d of days) { if (!d.d) continue; const x = (byDay[d.d] ||= { d: d.d, impr: 0, clk: 0 }); x.impr += d.impr || 0; x.clk += d.clk || 0; }
  for (const d of days) { m.vnd += d.vnd || 0; m.impr += d.impr || 0; m.lead += d.lead || 0; if (d.clk !== null && d.clk !== undefined) { m.clk += d.clk; m.hasClk = true; } }
  m.res = type === "CPC" ? m.clk : type === "CPL" ? m.lead : m.impr / 1000;
  m.unit = m.res > 0 ? m.vnd / m.res : null;
  m.ctr = m.hasClk && m.impr ? (m.clk / m.impr) * 100 : null;
  m.cvr = type === "CPL" && m.clk ? (m.lead / m.clk) * 100 : null;
  m.last = days.map((d) => d.d).filter(Boolean).sort().pop() || null;
  m.daily = type === "CPM" ? [] : Object.values(byDay).sort((a, b) => (a.d < b.d ? -1 : 1)).filter((d) => d.impr >= 1000).map((d) => ({ d: d.d, ctr: (d.clk / d.impr) * 100, partial: d.d === partial }));
  return m;
}
function fatigue(m) {
  const full = m.daily.filter((x) => !x.partial); // ngày đang chạy dở (giờ cập nhật trong ngày) không tính
  if (full.length < 2) return null;
  const last = full[full.length - 1], prev = full.slice(0, -1);
  const avg = prev.reduce((a, x) => a + x.ctr, 0) / prev.length;
  const drop = avg ? ((avg - last.ctr) / avg) * 100 : 0;
  return drop >= R.fatigue ? { drop, last, avg } : null;
}
const resTxt = (m, type) => (type === "CPM" ? `${fmt(m.impr, "count")} lượt hiển thị` : `${fmt(m.res, "count")} ${TYPE[type]}`);

// Gợi ý cho một dòng (quảng cáo hoặc chiến dịch). ctx: { line, latest, sib }
export function evaluate(m, ctx) {
  const { line, latest, sib } = ctx, type = line.type, plan = line.plan, why = [];
  const ctrB = type === "CPC" ? BM.ctrTraffic.value : type === "CPL" ? BM.ctrLead.value : null;
  const ctrLow = ctrB !== null && m.ctr !== null && m.ctr < ctrB;
  const ratio = m.unit !== null ? m.unit / plan : null;
  const unitTxt = m.unit !== null ? `Đơn giá ${vnd(m.unit)}/${TYPE[type]}, kế hoạch ${vnd(plan)}` : "";
  if (latest && m.last && m.last < latest) {
    return { act: "off", ratio, why: [`Không có số ngày ${dm(latest)} (ngày mới nhất trong file), lần chạy cuối ${dm(m.last)}. Nhóm quảng cáo đã tắt hoặc hết ngân sách, không cần thao tác.`] };
  }
  if (type === "CPL" && m.lead === 0 && m.vnd >= plan) {
    return { act: "stop", ratio, why: [`Đã chi ${vnd(m.vnd)}, bằng hoặc hơn một lần CPL kế hoạch (${vnd(plan)}), nhưng chưa có lead. Dừng hoặc thay nội dung khác.`] };
  }
  if (m.res < R.learn) {
    why.push(`Mới có ${resTxt(m, type)}, dưới ngưỡng 50 kết quả nên chưa đủ dữ liệu để kết luận.`);
    if (unitTxt) why.push(unitTxt + ".");
    return { act: "watch", ratio, why };
  }
  const fat = fatigue(m), lal = sib && sib.better;
  if (ratio !== null && ratio >= R.stop) {
    why.push(`${unitTxt}: gấp ${nf(ratio, 1)} lần kế hoạch.`);
    if (ctrLow) why.push(`CTR ${nf(m.ctr)}%, dưới benchmark ${nf(ctrB)}%.`);
    return { act: "stop", ratio, why };
  }
  if (ratio !== null && ratio > 1) {
    why.push(`${unitTxt}: cao hơn kế hoạch ${nf((ratio - 1) * 100, 0)}%.`);
    if (ctrLow || fat) {
      if (ctrLow) why.push(`CTR ${nf(m.ctr)}%, dưới benchmark ${nf(ctrB)}%: nội dung chưa đủ hút nhấp nên đơn giá cao.`);
      if (fat) why.push(`CTR ngày ${dm(fat.last.d)} là ${nf(fat.last.ctr)}%, thấp hơn ${nf(fat.drop, 0)}% so với trung bình các ngày trước (${nf(fat.avg)}%): dấu hiệu mỏi nội dung.`);
      return { act: "creative", ratio, why };
    }
    if (lal) { why.push(lal); return { act: "audience", ratio, why }; }
    why.push(type === "CPM" ? "Giá mỗi 1.000 hiển thị cao: hạ giá thầu hoặc mở rộng tệp, mỗi ngày đổi không quá 20%." : "CTR vẫn ổn: hạ giá thầu hoặc mở rộng tệp, mỗi ngày đổi không quá 20%.");
    return { act: "bid", ratio, why };
  }
  // đơn giá trong kế hoạch
  if (ratio !== null) why.push(ratio > 0.99 ? `${unitTxt}: ngang kế hoạch.` : `${unitTxt}: thấp hơn kế hoạch ${nf((1 - ratio) * 100, 0)}%.`);
  if (ctrB !== null && m.ctr !== null) why.push(ctrLow ? `CTR ${nf(m.ctr)}%, dưới benchmark ${nf(ctrB)}%: chi phí vẫn trong kế hoạch, nên thử thêm mẫu nội dung mới.` : `CTR ${nf(m.ctr)}%, đạt benchmark ${nf(ctrB)}%.`);
  if (m.cvr !== null && m.cvr < BM.cvrLead.value) why.push(`Tỷ lệ chuyển đổi lead ${nf(m.cvr)}%, dưới benchmark ${nf(BM.cvrLead.value)}%: xem lại form (số câu hỏi, lời mời).`);
  if (fat) why.push(`CTR ngày ${dm(fat.last.d)} giảm ${nf(fat.drop, 0)}% so với các ngày trước: chuẩn bị nội dung thay thế.`);
  if (lal) why.push(lal);
  if (ratio !== null && ratio <= 0.8 && !ctrLow && !fat) why.push("Có thể tăng ngân sách, mỗi lần không quá 20% một ngày.");
  return { act: "keep", ratio, why };
}

const normAd = (s) => s.replace(/\s*-\s*(Tệp\s*)?Lookalike.*$/i, "").replace(/^CD2_VIIF_/, "").replace(/\.$/, "").trim();

// Tính sẵn mọi dòng của một kỳ
export function analyse(data) {
  if (!data) return null;
  const latest = data.rows.flatMap((r) => r.days.map((d) => d.d)).filter(Boolean).sort().pop();
  const partial = /\d{2}:\d{2}/.test(data.updated || "") && !/23:5\d/.test(data.updated) ? data.updated.slice(0, 10) : null;
  const rows = data.rows.map((r) => ({ ...r, line: data.lines[r.camp], m: metrics(r.days, data.lines[r.camp].type, partial) }));
  // so tệp gốc và Lookalike của cùng một nội dung
  const groups = {};
  rows.forEach((r) => { (groups[r.camp + "|" + normAd(r.ad)] ||= []).push(r); });
  for (const g of Object.values(groups)) {
    const core = g.filter((r) => r.aud === "core" && r.m.res >= R.learn && r.m.unit), lal = g.filter((r) => r.aud === "lal" && r.m.res >= R.learn && r.m.unit);
    for (const c of core) for (const l of lal) {
      if (l.m.unit <= c.m.unit * (1 - R.aud / 100)) c.sib = { better: `Tệp Lookalike của cùng nội dung có đơn giá ${vnd(l.m.unit)}, rẻ hơn tệp gốc ${nf((1 - l.m.unit / c.m.unit) * 100, 0)}%: chuyển bớt ngân sách sang tệp Lookalike.` };
      else if (c.m.unit <= l.m.unit * (1 - R.aud / 100)) l.sib = { better: `Tệp gốc của cùng nội dung có đơn giá ${vnd(c.m.unit)}, rẻ hơn tệp Lookalike ${nf((1 - c.m.unit / l.m.unit) * 100, 0)}%: chuyển bớt ngân sách về tệp gốc.` };
    }
  }
  rows.forEach((r) => { r.ev = evaluate(r.m, { line: r.line, latest, sib: r.sib }); });
  const camps = Object.entries(data.lines).map(([code, line]) => {
    const rs = rows.filter((r) => r.camp === code);
    const m = metrics(rs.flatMap((r) => r.days), line.type, partial);
    const ev = evaluate(m, { line, latest: null });
    const counts = {}; rs.forEach((r) => { counts[r.ev.act] = (counts[r.ev.act] || 0) + 1; });
    return { code, line, m, ev, rows: rs, counts };
  }).filter((c) => c.rows.length);
  return { data, latest, partial, rows, camps };
}

// ---------- giao diện ----------
const badge = (act) => `<span class="abadge ${ACTS[act].cls}">${esc(ACTS[act].name)}</span>`;
const pdot = (proj) => `<span class="pdot" style="background:${P(proj).color}"></span>`;
function unitCell(m, line) {
  if (m.unit === null) return `<td class="num">–</td>`;
  const r = m.unit / line.plan, w = Math.min(100, (r / 2) * 100);
  return `<td class="num"><b class="${r > 1 ? "dn" : "up"}">${vnd(m.unit)}</b><span class="ubar" title="So với kế hoạch ${vnd(line.plan)}"><i style="width:${w.toFixed(1)}%" class="${r > 1 ? "warn" : "ok"}"></i><em></em></span><small class="lsub">KH ${vnd(line.plan)}</small></td>`;
}
function ctrCell(m, type) {
  if (type === "CPM") return `<td class="num">–<small class="lsub">CPM không xét CTR</small></td>`;
  if (m.ctr === null) return `<td class="num">–</td>`;
  const b = type === "CPC" ? BM.ctrTraffic.value : type === "CPL" ? BM.ctrLead.value : null;
  const cvr = m.cvr === null ? "" : `<span class="cvr">Chuyển đổi <b class="${m.cvr >= BM.cvrLead.value ? "up" : "dn"}">${nf(m.cvr)}%</b><small class="lsub">BM ${nf(BM.cvrLead.value)}%</small></span>`;
  return `<td class="num"><b class="${b === null ? "" : m.ctr >= b ? "up" : "dn"}">${nf(m.ctr)}%</b>${b === null ? "" : `<small class="lsub">BM ${nf(b)}%</small>`}${cvr}</td>`;
}
function trend(m, type) {
  if (type === "CPM" || type === undefined) return `<td class="num">–</td>`;
  if (m.daily.length < 2) return `<td class="num"><small class="lsub">chưa đủ ngày</small></td>`;
  const max = Math.max(...m.daily.map((x) => x.ctr)) || 1;
  return `<td><span class="tbars" role="img" aria-label="CTR theo ngày: ${m.daily.map((x) => dm(x.d) + " " + nf(x.ctr) + "%").join(", ")}">${m.daily.map((x) => `<i class="${x.partial ? "pt" : ""}" style="height:${Math.max(8, (x.ctr / max) * 100).toFixed(0)}%" title="${dm(x.d)}: ${nf(x.ctr)}%${x.partial ? " (ngày đang chạy, chưa đủ ngày)" : ""}"></i>`).join("")}</span></td>`;
}
const whyList = (ev) => `<ul class="why">${ev.why.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>`;

function rulesDrawer(data) {
  return `<div class="drawer" id="detail" hidden><div class="dback" data-close></div><div class="dpanel" role="dialog" aria-modal="true" aria-labelledby="rt">
<button class="ghost dclose" data-close>Đóng</button><h2 id="rt" style="margin:4px 0 6px;font-size:17px">Cách gợi ý</h2>
<p class="note" style="margin:0 0 12px">Gợi ý để hỗ trợ quyết định. Người phụ trách kiểm lại trên Ads Manager, TikTok Ads trước khi thao tác.</p>
<table class="cmp"><thead><tr><th>Quy tắc</th><th>Nguồn</th></tr></thead><tbody>${RULES.map((r) => `<tr><td style="white-space:normal">${esc(r.text)}</td><td style="white-space:normal">${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.src)}</a>` : esc(r.src)}</td></tr>`).join("")}</tbody></table>
${data ? `<p class="note">Số: file Google Sheets ${esc(data.sheet)}, tab Data FB | Raw và Data Tiktok | Raw, cập nhật ${esc(data.updated)}. Tiền VND bằng chi USD trong tài khoản quảng cáo nhân ${fmt(data.fx, "count")}: tỷ giá suy ra từ tab Báo cáo nghiệm thu (thành tiền chia chi USD), khớp ở mọi hạng mục. Số TikTok là tổng cả kỳ, không có theo ngày và không có lượt nhấp. Chiến dịch GEEC 2027_CPC chạy tháng 10 nên không nằm trong kỳ này.</p>` : ""}
</div></div>`;
}
function head(a) {
  return `<button class="ghost" data-open="detail">${icon("book", "currentColor", 15)}Cách gợi ý</button>${a ? `<span class="chipst">Kỳ ${a.data.period.slice(5)}/${a.data.period.slice(0, 4)}</span>` : ""}`;
}
function summary(items) {
  const c = {}; items.forEach((x) => { c[x.ev.act] = (c[x.ev.act] || 0) + 1; });
  return ORDER.filter((k) => c[k]).map((k) => `<button class="achip ${ACTS[k].cls}" data-act="${k}" aria-pressed="false"><b>${c[k]}</b> ${esc(ACTS[k].name)}</button>`).join("");
}
const empty = `<div class="empty">Chưa có số theo từng quảng cáo cho kỳ này. Nhắn Claude "cập nhật quảng cáo" để nạp từ file DVQC, hoặc dùng công cụ MCP update_ads.</div>`;

export function renderCampaigns(a, proj = "ALL") {
  const period = a ? a.data.period : "";
  const camps = a ? a.camps.filter((c) => proj === "ALL" || c.line.proj === proj) : [];
  const crumb = `Hiệu quả quảng cáo / Chiến dịch / <b>${esc(P(proj).short)}</b>`;
  let c = "";
  if (!camps.length) c = empty;
  else {
    const rows = camps.sort((x, y) => ORDER.indexOf(x.ev.act) - ORDER.indexOf(y.ev.act)).map((x) => {
      const pct = x.line.planQty ? (x.m.res / x.line.planQty) * 100 : null;
      const tot = x.rows.length, bar = ORDER.filter((k) => x.counts[k]).map((k) => `<i class="${ACTS[k].cls}" style="flex:${x.counts[k]}" title="${x.counts[k]} ${ACTS[k].name}"></i>`).join("");
      return `<tr data-act="${x.ev.act}"><td><a class="lname" href="/ads?proj=${proj}&c=${x.code}">${pdot(x.line.proj)} ${esc(x.line.name)}</a><small class="lsub">${esc(x.line.campaign)}</small></td>
<td class="num">${x.line.type}</td><td class="num">${vnd(x.m.vnd)}</td>
<td class="num">${fmt(x.m.res, "count")}<small class="lsub">${pct === null ? "" : `${nf(pct, 1)}% kế hoạch ${fmt(x.line.planQty, "count")}`}</small></td>
${unitCell(x.m, x.line)}${ctrCell(x.m, x.line.type)}
<td><span class="stack">${bar}</span><small class="lsub">${ORDER.filter((k) => x.counts[k]).map((k) => `${x.counts[k]} ${ACTS[k].name.toLowerCase()}`).join(", ")}</small></td>
<td class="evc">${badge(x.ev.act)}${whyList(x.ev)}</td></tr>`;
    }).join("");
    const spend = camps.reduce((s, x) => s + x.m.vnd, 0);
    c = `<div class="rv"><div class="rvtop"><div class="rvk"><span>Chi thực chạy</span><b>${fmt(spend, "vnd", true)}</b><small>${camps.length} chiến dịch, ${camps.reduce((s, x) => s + x.rows.length, 0)} quảng cáo</small></div><div class="rvchips" role="group" aria-label="Lọc theo gợi ý">${summary(camps)}</div><p class="rvsrc">Số tới ${esc(a.data.updated)}, file ${esc(a.data.sheet)}</p></div>
<section class="panel rvp"><div class="ph"><div><h2>Chiến dịch</h2><p>Gợi ý cho cả chiến dịch, dựa trên tổng số của các quảng cáo. Bấm tên để xem từng quảng cáo.</p></div></div>
<div class="tablewrap"><table class="cmp rvt"><thead><tr><th>Chiến dịch</th><th class="w-s">Loại</th><th class="w-n">Chi (VND)</th><th class="w-n">Kết quả</th><th class="w-n">Đơn giá</th><th class="w-s">CTR</th><th class="w-n">Gợi ý quảng cáo</th><th class="evc">Gợi ý chiến dịch</th></tr></thead><tbody>${rows}</tbody></table></div></section></div>`;
  }
  return shell("Chiến dịch, VEC Digital", { proj, period, page: "campaigns" }, crumb, head(a), c + rulesDrawer(a && a.data) + RV_JS);
}

export function renderAds(a, proj = "ALL", code = "") {
  const period = a ? a.data.period : "";
  const camps = a ? a.camps.filter((c) => proj === "ALL" || c.line.proj === proj) : [];
  const crumb = `Hiệu quả quảng cáo / Quảng cáo / <b>${esc(P(proj).short)}</b>`;
  let c = "";
  if (!camps.length) c = empty;
  else {
    const sel = camps.some((x) => x.code === code) ? code : "";
    const items = camps.flatMap((x) => x.rows);
    const tabs = `<button class="ctab${sel ? "" : " on"}" role="tab" aria-selected="${!sel}" data-camp="">${icon("layers", "currentColor", 14)}<span>Tất cả<small>${items.length} quảng cáo</small></span></button>` +
      camps.map((x) => `<button class="ctab${sel === x.code ? " on" : ""}" role="tab" aria-selected="${sel === x.code}" data-camp="${x.code}">${pdot(x.line.proj)}<span>${esc(x.line.name)}<small>${x.rows.length} quảng cáo${(() => { const n = x.rows.filter((r) => ["stop", "creative", "bid", "audience"].includes(r.ev.act)).length; return n ? ` · <em class="need">${n} cần xử lý</em>` : ""; })()}</small></span></button>`).join("");
    const rows = items.sort((x, y) => ORDER.indexOf(x.ev.act) - ORDER.indexOf(y.ev.act) || y.m.vnd - x.m.vnd).map((r) => `<tr data-act="${r.ev.act}" data-camp="${r.camp}"${sel && r.camp !== sel ? " hidden" : ""}>
<td><span class="adn">${esc(normAd(r.ad))}</span><small class="lsub">${pdot(r.line.proj)} ${esc(r.line.name)}${r.aud === "lal" ? ' <span class="tag aud">Lookalike</span>' : ""}</small></td>
<td class="num">${vnd(r.m.vnd)}</td><td class="num">${r.line.type === "CPM" ? fmt(r.m.impr, "count") + '<small class="lsub">hiển thị</small>' : fmt(r.m.res, "count") + `<small class="lsub">${TYPE[r.line.type]}</small>`}</td>
${unitCell(r.m, r.line)}${ctrCell(r.m, r.line.type)}${trend(r.m, r.line.type)}
<td class="evc">${badge(r.ev.act)}${whyList(r.ev)}</td></tr>`).join("");
    c = `<div class="rv ads"><nav class="ctabs" role="tablist" aria-orientation="vertical" aria-label="Chiến dịch">${tabs}</nav>
<div class="rvmain"><div class="rvtop"><div class="rvchips" role="group" aria-label="Lọc theo gợi ý">${summary(items)}</div><p class="rvsrc">Số tới ${esc(a.data.updated)}, file ${esc(a.data.sheet)}</p></div>
<section class="panel rvp"><div class="tablewrap"><table class="cmp rvt"><thead><tr><th>Quảng cáo</th><th class="w-n">Chi (VND)</th><th class="w-n">Kết quả</th><th class="w-n">Đơn giá</th><th class="w-n">CTR</th><th class="w-s">CTR theo ngày</th><th class="evc">Gợi ý và lý do</th></tr></thead><tbody>${rows}</tbody></table></div></section></div></div>`;
  }
  return shell("Quảng cáo, VEC Digital", { proj, period, page: "ads" }, crumb, head(a), c + rulesDrawer(a && a.data) + RV_JS);
}

const RV_JS = `<script>(function(){
var act='',camp=document.querySelector('.ctab.on');camp=camp?camp.dataset.camp:'';
function apply(){document.querySelectorAll('.rvt tbody tr').forEach(function(tr){tr.hidden=(act&&tr.dataset.act!==act)||(camp&&tr.dataset.camp&&tr.dataset.camp!==camp)})}
document.querySelectorAll('.achip').forEach(function(b){b.addEventListener('click',function(){act=act===b.dataset.act?'':b.dataset.act;document.querySelectorAll('.achip').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.act===act)});apply()})});
var tabs=[].slice.call(document.querySelectorAll('.ctab'));
function pickTab(t){camp=t.dataset.camp;tabs.forEach(function(x){x.classList.toggle('on',x===t);x.setAttribute('aria-selected',x===t);x.tabIndex=x===t?0:-1});var u=new URL(location);camp?u.searchParams.set('c',camp):u.searchParams.delete('c');history.replaceState(null,'',u);apply()}
tabs.forEach(function(t,i){t.tabIndex=t.classList.contains('on')?0:-1;t.addEventListener('click',function(){pickTab(t)});t.addEventListener('keydown',function(e){var j=e.key==='ArrowDown'?i+1:e.key==='ArrowUp'?i-1:-1;if(j<0||j>=tabs.length)return;e.preventDefault();tabs[j].focus();pickTab(tabs[j])})});
apply();})();</script>`;
