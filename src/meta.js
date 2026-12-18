// Lấy số Facebook/Instagram Ads thẳng từ Meta Marketing API (Insights).
// Secret META_TOKEN: access token của system user có quyền ads_read trên các tài khoản quảng cáo.
// Biến META_AD_ACCOUNTS: danh sách id tài khoản quảng cáo, cách nhau dấu phẩy (số, không cần "act_").
// Chiến dịch được gắn vào dự án theo tên: có chữ viif / geec / view / ghw thì vào dự án đó, còn lại vào VEC.
import { lastMonths } from "./google.js";

const TRAFFIC = ["OUTCOME_TRAFFIC", "LINK_CLICKS"];
const LEADS = ["OUTCOME_LEADS", "LEAD_GENERATION"];

export const projectOfCampaign = (name) => {
  const n = String(name || "").toLowerCase();
  for (const p of ["viif", "geec", "view", "ghw"]) if (n.includes(p)) return p.toUpperCase();
  return "VEC";
};

async function insights(env, acct, since, until) {
  const ver = env.META_API_VERSION || "v25.0";
  const params = new URLSearchParams({
    level: "campaign",
    time_increment: "monthly",
    time_range: JSON.stringify({ since, until }),
    fields: "campaign_name,objective,impressions,inline_link_clicks,spend,actions",
    limit: "500",
    access_token: env.META_TOKEN,
  });
  let url = `https://graph.facebook.com/${ver}/act_${acct}/insights?${params}`;
  const rows = [];
  for (let page = 0; url && page < 20; page++) {
    const res = await fetch(url);
    const j = await res.json();
    if (!res.ok || j.error) throw new Error(`Meta act_${acct}: ${j.error?.message || res.status}`);
    rows.push(...(j.data || []));
    url = j.paging?.next || null;
  }
  return rows;
}

export function aggregateMeta(rows) {
  const raw = {};
  const add = (k, p, key, v) => {
    for (const x of [p, "ALL"]) { raw[k] ??= {}; raw[k][x] ??= {}; raw[k][x][key] = (raw[k][x][key] || 0) + v; }
  };
  for (const r of rows) {
    const k = String(r.date_start || "").slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(k)) continue;
    const p = projectOfCampaign(r.campaign_name);
    const imp = Number(r.impressions) || 0, clk = Number(r.inline_link_clicks) || 0, sp = Number(r.spend) || 0;
    const leads = (r.actions || []).filter((a) => a.action_type === "lead").reduce((s, a) => s + Number(a.value || 0), 0);
    if (TRAFFIC.includes(r.objective)) { add(k, p, "tImp", imp); add(k, p, "tClk", clk); add(k, p, "tSp", sp); }
    if (LEADS.includes(r.objective)) { add(k, p, "lImp", imp); add(k, p, "lClk", clk); add(k, p, "lSp", sp); add(k, p, "lead", leads); }
  }
  const out = {};
  for (const [k, byP] of Object.entries(raw)) {
    out[k] = {};
    for (const [p, o] of Object.entries(byP)) {
      const v = {};
      if (o.tImp && o.tClk) v.fb_ctr_traffic = Math.round((o.tClk / o.tImp) * 10000) / 100;
      if (o.tClk && o.tSp) v.fb_cpc = Math.round(o.tSp / o.tClk);
      if (o.lImp && o.lClk) v.fb_ctr_lead = Math.round((o.lClk / o.lImp) * 10000) / 100;
      if (o.lClk && o.lead) v.fb_cvr_lead = Math.round((o.lead / o.lClk) * 10000) / 100;
      if (o.lead && o.lSp) v.fb_cpl = Math.round(o.lSp / o.lead);
      if (Object.keys(v).length) out[k][p] = v;
    }
  }
  return out;
}

// Trả {updates, errors}
export async function pullMeta(env, months) {
  const updates = [], errors = [];
  if (!env.META_TOKEN || !env.META_AD_ACCOUNTS) return { updates, errors };
  const periods = lastMonths(months);
  const since = periods[0] + "-01";
  const until = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const rows = [];
  for (const acct of String(env.META_AD_ACCOUNTS).split(",").map((s) => s.trim().replace(/^act_/, "")).filter(Boolean)) {
    try { rows.push(...(await insights(env, acct, since, until))); } catch (e) { errors.push(String(e.message || e)); }
  }
  const agg = aggregateMeta(rows);
  for (const k of periods) for (const [p, v] of Object.entries(agg[k] || {})) updates.push({ period: k, project: p, values: v });
  return { updates, errors };
}
