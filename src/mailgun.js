// Số email từ Mailgun Analytics API (POST /v1/analytics/metrics), lấy định kỳ cùng cron đồng bộ.
// Secret MAILGUN_API_KEY: API key của tài khoản Mailgun (đăng nhập Basic Auth, tên người dùng "api").
// Biến MAILGUN_DOMAINS: "tênmiền:DỰ_ÁN,tênmiền:DỰ_ÁN", ví dụ "mg.vec.global:VEC,mail.geec.vn:GEEC". Để trống thì lấy tổng mọi tên miền vào ALL.
// Biến MAILGUN_REGION: "us" (mặc định) hoặc "eu".
// Tỷ lệ tự tính từ số đếm: mở = unique_opened_count / delivered_count, nhấp = unique_clicked_count / delivered_count,
// hủy = unsubscribed_count / delivered_count (định nghĩa: https://documentation.mailgun.com/docs/mailgun/user-manual/reporting/metric-definitions).
import { lastMonths } from "./google.js";

const PROJ = ["VEC", "VIIF", "GEEC", "VIEW", "GHW"];
const METRICS = ["delivered_count", "unique_opened_count", "unique_clicked_count", "unsubscribed_count"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n) => String(n).padStart(2, "0");
// RFC 2822 theo giờ Việt Nam (+0700)
export function rfc2822(y, m, d, hh = 0, mm = 0, ss = 0) {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${DAYS[dt.getUTCDay()]}, ${pad(d)} ${MONTHS[m - 1]} ${y} ${pad(hh)}:${pad(mm)}:${pad(ss)} +0700`;
}

export function parseDomains(v) {
  return String(v || "").split(",").map((x) => x.trim()).filter(Boolean).map((x) => {
    const [domain, p] = x.split(":").map((y) => y.trim());
    return { domain, project: PROJ.includes(String(p).toUpperCase()) ? String(p).toUpperCase() : "VEC" };
  }).filter((x) => x.domain);
}

export function rates(c) {
  if (!c.delivered_count) return {};
  const r = (n) => Math.round((n / c.delivered_count) * 10000) / 100;
  return { em_delivered: c.delivered_count, em_opens_unique: c.unique_opened_count || 0, em_clicks_unique: c.unique_clicked_count || 0,
    em_open: r(c.unique_opened_count || 0), em_click: r(c.unique_clicked_count || 0), em_unsub: r(c.unsubscribed_count || 0) };
}

async function monthCounts(env, period, domain) {
  const [y, m] = period.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const body = { start: rfc2822(y, m, 1), end: rfc2822(y, m, last, 23, 59, 59), resolution: "month", dimensions: [], metrics: METRICS, include_aggregates: true };
  if (domain) body.filter = { AND: [{ attribute: "domain", comparator: "=", values: [{ label: domain, value: domain }] }] };
  const host = String(env.MAILGUN_REGION || "us").toLowerCase() === "eu" ? "https://api.eu.mailgun.net" : "https://api.mailgun.net";
  const res = await fetch(`${host}/v1/analytics/metrics`, {
    method: "POST",
    headers: { Authorization: "Basic " + btoa("api:" + env.MAILGUN_API_KEY), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Mailgun${domain ? " " + domain : ""}: ${j.message || res.status}`);
  const src = j.aggregates?.metrics && Object.keys(j.aggregates.metrics).length ? j.aggregates.metrics : (j.items || []).reduce((acc, it) => {
    for (const k of METRICS) acc[k] = (acc[k] || 0) + (Number(it.metrics?.[k]) || 0);
    return acc;
  }, {});
  const out = {};
  for (const k of METRICS) out[k] = Number(src[k]) || 0;
  return out;
}

// Trả {updates, errors}. Nhiều tên miền cùng dự án thì cộng số đếm rồi mới tính tỷ lệ.
export async function pullMailgun(env, months) {
  const updates = [], errors = [];
  if (!env.MAILGUN_API_KEY) return { updates, errors };
  const domains = parseDomains(env.MAILGUN_DOMAINS);
  const periods = lastMonths(months);
  const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7);
  for (const k of periods) {
    if (k > today) continue;
    const acc = {};
    const add = (p, c) => { acc[p] ??= {}; for (const x of METRICS) acc[p][x] = (acc[p][x] || 0) + c[x]; };
    try {
      if (!domains.length) add("ALL", await monthCounts(env, k, null));
      else for (const d of domains) { const c = await monthCounts(env, k, d.domain); add(d.project, c); add("ALL", c); }
    } catch (e) { errors.push(String(e.message || e)); break; }
    for (const [p, c] of Object.entries(acc)) { const v = rates(c); if (Object.keys(v).length) updates.push({ period: k, project: p, values: v }); }
  }
  return { updates, errors };
}
