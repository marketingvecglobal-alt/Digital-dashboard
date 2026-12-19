// Lấy số thẳng từ Google bằng service account (không cần Apps Script).
// Secret GOOGLE_SA_KEY: toàn bộ nội dung file JSON khoá của service account.
// Service account cần: quyền Viewer trên property GA4, và được chia sẻ (Người xem) file Google Sheets tổng quảng cáo.

const SCOPES = "https://www.googleapis.com/auth/analytics.readonly https://www.googleapis.com/auth/spreadsheets.readonly";
const PROJ = ["VIIF", "GEEC", "VIEW", "GHW"];

// ---------- xác thực ----------
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64urlStr = (s) => b64url(new TextEncoder().encode(s));

export async function accessToken(env) {
  if (!env.GOOGLE_SA_KEY) throw new Error("Chưa đặt secret GOOGLE_SA_KEY");
  const key = JSON.parse(env.GOOGLE_SA_KEY);
  const pem = key.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const pk = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const now = Math.floor(Date.now() / 1000);
  const unsigned = b64urlStr(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." +
    b64urlStr(JSON.stringify({ iss: key.client_email, scope: SCOPES, aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pk, new TextEncoder().encode(unsigned));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=" + unsigned + "." + b64url(sig),
  });
  const j = await res.json();
  if (!j.access_token) throw new Error("Google từ chối khoá: " + JSON.stringify(j).slice(0, 200));
  return j.access_token;
}

// ---------- tiện ích ----------
const pad = (n) => String(n).padStart(2, "0");
export function lastMonths(n, now = new Date()) {
  const vn = new Date(now.getTime() + 7 * 3600e3);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth() - i, 1));
    out.push(d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1));
  }
  return out;
}
export function periodOf(v) {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") { // số serial ngày của Sheets
    const d = new Date(Date.UTC(1899, 11, 30) + v * 864e5);
    return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1);
  }
  const m = String(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? m[3] + "-" + pad(m[2]) : null;
}
export function num(v) {
  if (typeof v === "number") return v;
  const s = String(v ?? "").trim();
  if (!s) return 0;
  const n = Number(s.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}
export const projectOf = (v) => { const p = String(v || "").trim().toUpperCase(); return PROJ.includes(p) ? p : "VEC"; };

// ---------- GA4 ----------
async function ga4Month(token, cfg, period) {
  const [id, host] = String(cfg).split("|").map((x) => x.trim());
  const [y, m] = period.split("-").map(Number);
  const start = `${period}-01`;
  let end = `${period}-${pad(new Date(Date.UTC(y, m, 0)).getUTCDate())}`;
  const yesterday = new Date(Date.now() + 7 * 3600e3 - 864e5).toISOString().slice(0, 10);
  if (start > yesterday) return {};
  if (end > yesterday) end = yesterday;
  const body = {
    dateRanges: [{ startDate: start, endDate: end }],
    metrics: ["activeUsers", "engagedSessions", "engagementRate", "keyEvents", "sessionKeyEventRate"].map((name) => ({ name })),
  };
  if (host) body.dimensionFilter = { filter: { fieldName: "hostName", stringFilter: { matchType: "CONTAINS", value: host } } };
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${id}:runReport`, {
    method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const j = await res.json();
  if (!res.ok) throw new Error(`GA4 ${id}: ${j.error?.message || res.status}`);
  const v = j.rows?.[0]?.metricValues?.map((x) => Number(x.value));
  if (!v || !v[0]) return {};
  const rate = (x) => Math.round((x <= 1 ? x * 100 : x) * 100) / 100; // API trả tỷ lệ 0–1
  const out = { ga_users: v[0], ga_engaged_sessions: v[1], ga_engagement_rate: rate(v[2]), ga_key_events: v[3], ga_key_event_rate: rate(v[4]) };
  // Tách phiên theo nhóm kênh mặc định của GA4 (sessionDefaultChannelGroup)
  const body2 = { dateRanges: body.dateRanges, dimensions: [{ name: "sessionDefaultChannelGroup" }], metrics: [{ name: "sessions" }] };
  if (body.dimensionFilter) body2.dimensionFilter = body.dimensionFilter;
  const r2 = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${id}:runReport`, {
    method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(body2),
  });
  const j2 = await r2.json();
  if (!r2.ok) throw new Error(`GA4 ${id} (kênh): ${j2.error?.message || r2.status}`);
  Object.assign(out, splitChannels((j2.rows || []).map((r) => [r.dimensionValues?.[0]?.value, Number(r.metricValues?.[0]?.value) || 0])));
  return out;
}

// Nhóm kênh mặc định GA4: https://support.google.com/analytics/answer/9756891
export const PAID_CHANNELS = ["Paid Search", "Paid Social", "Paid Video", "Paid Shopping", "Paid Other", "Display", "Cross-network"];
export const ORGANIC_CHANNELS = ["Organic Search", "Organic Social", "Organic Video", "Organic Shopping"];
export function splitChannels(rows) {
  let total = 0, paid = 0, organic = 0;
  for (const [ch, n] of rows) {
    total += n;
    if (PAID_CHANNELS.includes(ch)) paid += n;
    else if (ORGANIC_CHANNELS.includes(ch)) organic += n;
  }
  return total ? { ga_sessions: total, ga_sess_paid: paid, ga_sess_organic: organic } : {};
}

// ---------- Google Sheets: file tổng quảng cáo ----------
async function sheetValues(token, sheetId, range) {
  const u = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(range)}?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING`;
  const res = await fetch(u, { headers: { Authorization: "Bearer " + token } });
  const j = await res.json();
  if (!res.ok) throw new Error(`Sheets ${range}: ${j.error?.message || res.status}`);
  return j.values || [];
}

// Gộp số quảng cáo theo kỳ và dự án. Trả {period:{ALL:{...},VEC:{...},...}}
export function aggregateAds(theoNgay, hangMuc) {
  const raw = {};
  const add = (k, pj, key, v) => {
    for (const p of [pj, "ALL"]) {
      raw[k] ??= {}; raw[k][p] ??= {};
      raw[k][p][key] = (raw[k][p][key] || 0) + v;
    }
  };
  // Theo ngày: Ngày | File | Dự án | Kênh | Hiển thị | Click | Tương tác | Đã chi
  for (const r of theoNgay) {
    const k = periodOf(r[0]);
    if (!k) continue;
    const pj = projectOf(r[2]), ch = String(r[3] ?? "").trim();
    add(k, pj, "_imp", num(r[4])); add(k, pj, "_clk", num(r[5]));
    if (ch === "Facebook Traffic") { add(k, pj, "_fbImp", num(r[4])); add(k, pj, "_fbClk", num(r[5])); add(k, pj, "_fbSpend", num(r[7])); }
  }
  // Hạng mục: Dự án(0) … Hạng mục(4) Đơn vị(5) KPI KH(6) KPI thực(7) %(8) Tiền KH(9) Đã chi(10) … Bắt đầu(15)
  for (const r of hangMuc) {
    const k = periodOf(r[15]);
    if (!k) continue;
    const pj = projectOf(r[0]), ch = String(r[4] ?? "").trim(), real = num(r[7]), plan = num(r[9]), spent = num(r[10]);
    if (plan) add(k, pj, "_budget", plan);
    if (spent) add(k, pj, "_spend", spent);
    if (!real || !spent) continue;
    if (ch === "Google Search") { add(k, pj, "_ggClk", real); add(k, pj, "_ggSpend", spent); }
    if (ch === "Facebook Leadform") { add(k, pj, "_fbLead", real); add(k, pj, "_fbLeadSpend", spent); }
  }
  const out = {};
  for (const [k, byP] of Object.entries(raw)) {
    out[k] = {};
    for (const [p, o] of Object.entries(byP)) {
      const v = {};
      if (o._spend) v.ads_spend = Math.round(o._spend);
      if (o._budget) v.ads_budget = Math.round(o._budget);
      if (o._imp) v.ads_impressions = o._imp;
      if (o._clk) v.ads_clicks = o._clk;
      if (o._fbImp && o._fbClk) v.fb_ctr_traffic = Math.round((o._fbClk / o._fbImp) * 10000) / 100;
      if (o._fbClk && o._fbSpend) v.fb_cpc = Math.round(o._fbSpend / o._fbClk);
      if (o._ggClk && o._ggSpend) v.gg_cpc = Math.round(o._ggSpend / o._ggClk);
      if (o._fbLead && o._fbLeadSpend) v.fb_cpl = Math.round(o._fbLeadSpend / o._fbLead);
      out[k][p] = v;
    }
  }
  return out;
}

// ---------- đồng bộ ----------
// Trả {updates:[{period, project, values}], errors:[...]}
export async function pullGoogle(env, months) {
  const token = await accessToken(env);
  const updates = [], errors = [];
  const periods = lastMonths(months);

  if (env.ADS_SHEET_ID) {
    try {
      const [tn, hm] = await Promise.all([
        sheetValues(token, env.ADS_SHEET_ID, "Theo ngày!A2:H"),
        sheetValues(token, env.ADS_SHEET_ID, "Hạng mục!A2:S"),
      ]);
      const ads = aggregateAds(tn, hm);
      for (const k of periods) for (const [p, v] of Object.entries(ads[k] || {})) if (Object.keys(v).length) updates.push({ period: k, project: p, values: v });
    } catch (e) { errors.push(String(e.message || e)); }
  }

  let map = {};
  try { map = JSON.parse(env.GA4_MAP || "{}"); } catch { errors.push("GA4_MAP không phải JSON hợp lệ"); }
  if (env.GA4_PROPERTY_ID && !map.ALL) map.ALL = env.GA4_PROPERTY_ID;
  for (const [p, cfg] of Object.entries(map)) {
    for (const k of periods) {
      try {
        const v = await ga4Month(token, cfg, k);
        if (Object.keys(v).length) updates.push({ period: k, project: p, values: v });
      } catch (e) { errors.push(String(e.message || e)); break; }
    }
  }
  return { updates, errors };
}
