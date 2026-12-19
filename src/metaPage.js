// Số tự nhiên của Fanpage từ Meta Graph API (Page Insights).
// Biến META_PAGES: "pageId:DỰ_ÁN,pageId:DỰ_ÁN", ví dụ "1234567890:VEC,2345678901:GEEC".
// Token: secret META_PAGE_TOKEN (nếu có), không thì dùng META_TOKEN. Token cần quyền read_insights và pages_read_engagement
// trên Fanpage; Worker đổi sang Page access token qua /{page-id}?fields=access_token.
// Chỉ số (Graph API v25+, sau khi Meta bỏ impressions ngày 15/11/2025 và bỏ reach cũ tháng 6/2026):
//   page_media_view (breakdown is_from_ads) → og_fb_views (không từ quảng cáo), og_fb_paid_views (từ quảng cáo)
//   page_post_engagements → og_fb_engagements; page_daily_follows_unique → og_fb_follows
import { lastMonths } from "./google.js";

const PROJ = ["VEC", "VIIF", "GEEC", "VIEW", "GHW"];
const pad = (n) => String(n).padStart(2, "0");

export function parsePages(v) {
  return String(v || "").split(",").map((x) => x.trim()).filter(Boolean).map((x) => {
    const [id, p] = x.split(":").map((y) => y.trim());
    return { id, project: PROJ.includes(String(p).toUpperCase()) ? String(p).toUpperCase() : "VEC" };
  }).filter((x) => /^\d+$/.test(x.id));
}

async function get(url) {
  const res = await fetch(url);
  const j = await res.json();
  if (!res.ok || j.error) throw new Error(j.error?.message || String(res.status));
  return j;
}

// Đọc giá trị một ngày có tách is_from_ads. Trả {paid, organic} hoặc null nếu không nhận ra kiểu dữ liệu.
export function splitFromAds(item, value) {
  const truthy = (k) => /^(1|true|yes|paid|is_from_ads)$/i.test(String(k));
  const falsy = (k) => /^(0|false|no|organic|not_from_ads)$/i.test(String(k));
  // Kiểu 1: value là object {"true": n, "false": m} hoặc {"1": n, "0": m}
  if (value && typeof value === "object" && !Array.isArray(value)) {
    let paid = 0, organic = 0, ok = false;
    for (const [k, n] of Object.entries(value)) {
      if (truthy(k)) { paid += Number(n) || 0; ok = true; }
      else if (falsy(k)) { organic += Number(n) || 0; ok = true; }
    }
    return ok ? { paid, organic } : null;
  }
  // Kiểu 2: mỗi dòng dữ liệu có nhãn breakdown riêng, value là số
  const tag = item?.breakdowns?.is_from_ads ?? item?.is_from_ads ?? item?.dimension_values?.[0];
  if (typeof value === "number" || /^\d+$/.test(String(value))) {
    if (tag !== undefined && truthy(tag)) return { paid: Number(value), organic: 0 };
    if (tag !== undefined && falsy(tag)) return { paid: 0, organic: Number(value) };
  }
  return null;
}

async function pageMonth(ver, page, token, period) {
  const [y, m] = period.split("-").map(Number);
  const since = `${period}-01`;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  let until = `${period}-${pad(last)}`;
  if (since > today) return {};
  if (until > today) until = today;
  // until của Meta là mốc kết thúc (không gồm ngày đó) nên cộng 1 ngày
  const u = new Date(until + "T00:00:00Z"); u.setUTCDate(u.getUTCDate() + 1);
  const range = `since=${since}&until=${u.toISOString().slice(0, 10)}&period=day&access_token=${encodeURIComponent(token)}`;
  const out = {}, base = `https://graph.facebook.com/${ver}/${page}/insights`;

  const views = await get(`${base}?metric=page_media_view&breakdown=is_from_ads&${range}`);
  let paid = 0, organic = 0, seen = false, sample = null;
  for (const item of views.data || []) for (const val of item.values || []) {
    const r = splitFromAds(item, val.value);
    if (r) { paid += r.paid; organic += r.organic; seen = true; } else if (!sample) sample = JSON.stringify({ item: { ...item, values: undefined }, value: val.value }).slice(0, 160);
  }
  if (seen) { out.og_fb_views = organic; out.og_fb_paid_views = paid; }
  else if (sample) throw new Error(`chưa đọc được kiểu tách is_from_ads của page_media_view: ${sample}`);

  const other = await get(`${base}?metric=page_post_engagements,page_daily_follows_unique&${range}`);
  for (const item of other.data || []) {
    const sum = (item.values || []).reduce((s, v) => s + (Number(v.value) || 0), 0);
    if (item.name === "page_post_engagements") out.og_fb_engagements = sum;
    if (item.name === "page_daily_follows_unique") out.og_fb_follows = sum;
  }
  return out;
}

// Trả {updates, errors}. Số của nhiều Fanpage cùng dự án được cộng lại; ALL là tổng mọi Fanpage.
export async function pullMetaPages(env, months) {
  const updates = [], errors = [];
  const pages = parsePages(env.META_PAGES);
  const userToken = env.META_PAGE_TOKEN || env.META_TOKEN;
  if (!pages.length || !userToken) return { updates, errors };
  const ver = env.META_API_VERSION || "v25.0";
  const periods = lastMonths(months);
  const acc = {};
  for (const pg of pages) {
    let token = userToken;
    try {
      const j = await get(`https://graph.facebook.com/${ver}/${pg.id}?fields=access_token&access_token=${encodeURIComponent(userToken)}`);
      if (j.access_token) token = j.access_token;
    } catch (e) { /* token có thể đã là Page token */ }
    for (const k of periods) {
      try {
        const v = await pageMonth(ver, pg.id, token, k);
        for (const p of [pg.project, "ALL"]) {
          acc[k] ??= {}; acc[k][p] ??= {};
          for (const [id, n] of Object.entries(v)) acc[k][p][id] = (acc[k][p][id] || 0) + n;
        }
      } catch (e) { errors.push(`Meta Page ${pg.id}: ${e.message || e}`); break; }
    }
  }
  for (const [k, byP] of Object.entries(acc)) for (const [p, v] of Object.entries(byP)) if (Object.keys(v).length) updates.push({ period: k, project: p, values: v });
  return { updates, errors };
}
