// Dashboard chỉ số nổi bật báo cáo digital VEC, chạy trên Cloudflare Workers.
// - Mọi trang và API xem dữ liệu yêu cầu mật khẩu (Basic Auth, secret DASH_PASSWORD).
// - Số thực tế lưu trong KV (binding KPI_DATA), cập nhật qua trang /edit hoặc POST /api/actuals.
// - Máy (Apps Script, Make, n8n…) đẩy số bằng header "Authorization: Bearer <INGEST_TOKEN>".
import { KPIS, GROUPS, PROJECTS, CHECKED_ON } from "./kpis.js";
import { renderDashboard, renderEdit, renderMix } from "./ui.js";
import { pullGoogle } from "./google.js";
import { pullMeta } from "./meta.js";
import { pullMetaPages } from "./metaPage.js";
import { pullMailgun } from "./mailgun.js";
import { handleMcp } from "./mcp.js";
import { staticFile } from "./static.js";
import { analyse, renderCampaigns, renderAds } from "./review.js";

const KEY = "history"; // mảng [{period, updatedAt, by, projects:{ALL:{id:number}, VIIF:{...}}}], mới nhất ở cuối
const MAX_PERIODS = 36;

export default {
  // Cron (wrangler.toml): mỗi giờ lấy số 2 tháng gần nhất từ Google
  async scheduled(event, env, ctx) {
    ctx.waitUntil(syncGoogle(env, 2));
  },

  async fetch(req, env) {
    const url = new URL(req.url);
    const pub = req.method === "GET" ? staticFile(url.pathname) : null;
    if (pub) return pub;
    if (!env.DASH_PASSWORD) return text("Chưa đặt secret DASH_PASSWORD.", 500);

    // MCP cho Claude và công cụ khác: Bearer MCP_TOKEN riêng
    if (url.pathname === "/mcp") {
      const t = (req.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i);
      if (!env.MCP_TOKEN) return text("Chưa đặt secret MCP_TOKEN.", 503);
      if (!t || !safeEq(t[1].trim(), env.MCP_TOKEN)) return text("Sai hoặc thiếu MCP token", 401);
      return handleMcp(req, env, { load, merge, save, sync: syncGoogle, syncInfo, loadTargets, saveTargets, setTargets, cleanValues, loadAds, saveAds });
    }

    // Máy đẩy số: chỉ cho phép POST /api/actuals với Bearer token
    const bearer = (req.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i);
    if (bearer) {
      if (!env.INGEST_TOKEN || !safeEq(bearer[1], env.INGEST_TOKEN)) return text("Sai token", 401);
      if (url.pathname === "/api/actuals" && req.method === "POST") return saveActuals(req, env, "api");
      return text("Token chỉ dùng cho POST /api/actuals", 403);
    }

    if (!checkBasic(req, env.DASH_PASSWORD)) {
      return new Response(lockedPage(url.origin), {
        status: 401,
        headers: { "Content-Type": "text/html; charset=utf-8", "WWW-Authenticate": 'Basic realm="VEC KPI", charset="UTF-8"', "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
      });
    }

    if (url.pathname === "/sync" && req.method === "POST") {
      const months = Math.min(12, Math.max(1, Number(url.searchParams.get("months")) || 2));
      const r = await syncGoogle(env, months);
      const back = url.searchParams.get("back");
      if (back && back.startsWith("/")) return Response.redirect(new URL(back, req.url).toString(), 303);
      return json(r);
    }
    const proj = PROJECTS.some((p) => p.id === url.searchParams.get("proj")) ? url.searchParams.get("proj") : "ALL";
    if (url.pathname === "/" && req.method === "GET") {
      const hist = await load(env), targets = await loadTargets(env);
      return html(renderDashboard(hist, url.searchParams.get("p"), proj, await syncInfo(env), targets));
    }
    if (url.pathname === "/mix" && req.method === "GET") {
      const conn = { ga: !!(env.GOOGLE_SA_KEY && env.GA4_PROPERTY_ID), metaPage: !!(env.META_PAGES && (env.META_PAGE_TOKEN || env.META_TOKEN)), mailgun: !!env.MAILGUN_API_KEY };
      return html(renderMix(await load(env), url.searchParams.get("p"), proj, conn, await syncInfo(env)));
    }
    if ((url.pathname === "/campaigns" || url.pathname === "/ads") && req.method === "GET") {
      const ads = await loadAds(env), periods = Object.keys(ads).sort(), per = ads[url.searchParams.get("p")] ? url.searchParams.get("p") : periods[periods.length - 1];
      const a = analyse(per ? ads[per] : null);
      return html(url.pathname === "/ads" ? renderAds(a, proj, url.searchParams.get("c") || "") : renderCampaigns(a, proj));
    }
    if (url.pathname === "/api/ads" && req.method === "GET") return json(await loadAds(env));
    if (url.pathname === "/edit" && req.method === "GET") return html(renderEdit(await load(env), url.searchParams.get("p"), proj, await loadTargets(env)));
    if (url.pathname === "/api/actuals" && req.method === "GET") return json(await load(env));
    if (url.pathname === "/api/actuals" && req.method === "POST") return saveActuals(req, env, "web");
    if (url.pathname === "/api/kpis") return json({ checkedOn: CHECKED_ON, groups: GROUPS, kpis: KPIS });
    return text("Không tìm thấy", 404);
  },
};

// ---------- dữ liệu ----------
async function load(env) {
  const raw = await env.KPI_DATA.get(KEY);
  const hist = raw ? JSON.parse(raw) : [];
  // bản cũ chỉ có values (tổng) thì chuyển sang projects.ALL
  for (const h of hist) {
    if (!h.projects) h.projects = { ALL: h.values || {} };
    delete h.values;
  }
  return hist;
}

async function saveActuals(req, env, by) {
  let period, project, values = {}, targets = {};
  const ct = req.headers.get("Content-Type") || "";
  if (ct.includes("application/json")) {
    const body = await req.json().catch(() => null);
    if (!body) return text("JSON không hợp lệ", 400);
    period = body.period;
    project = body.project;
    values = body.values || {};
    targets = body.targets || {};
  } else {
    const f = await req.formData();
    period = f.get("period");
    project = f.get("project");
    for (const k of KPIS) {
      const v = f.get(k.id);
      if (v !== null && String(v).trim() !== "") values[k.id] = v;
      const t = f.get("t_" + k.id);
      if (t !== null && String(t).trim() !== "") targets[k.id] = t;
    }
  }
  period = String(period || "").trim();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) return text("period phải dạng YYYY-MM, ví dụ 2026-11", 400);
  project = String(project || "ALL").trim().toUpperCase();
  if (!PROJECTS.some((p) => p.id === project)) return text("project phải là một trong: " + PROJECTS.map((p) => p.id).join(", "), 400);

  const clean = cleanValues(values), cleanT = cleanValues(targets);
  if (Object.keys(clean).length) await merge(env, [{ period, project, values: clean }], by);
  if (Object.keys(cleanT).length) await setTargets(env, period, project, cleanT);

  if (by === "web") return Response.redirect(new URL("/?p=" + period + "&proj=" + project, req.url).toString(), 303);
  return json({ ok: true, period, project, saved: Object.keys(clean), targets: Object.keys(cleanT) });
}

function cleanValues(values) {
  const ids = new Set(KPIS.map((k) => k.id)), clean = {};
  for (const [k, v] of Object.entries(values || {})) {
    if (!ids.has(k)) continue;
    const n = typeof v === "number" ? v : Number(String(v).replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
    if (Number.isFinite(n)) clean[k] = n;
  }
  return clean;
}

// ---------- số theo từng quảng cáo: KV "ads" = {"YYYY-MM": bản dựng của tools/build_ads.py} ----------
async function loadAds(env) {
  const raw = await env.KPI_DATA.get("ads");
  return raw ? JSON.parse(raw) : {};
}
async function saveAds(env, period, data) {
  const all = await loadAds(env);
  if (data === null) delete all[period]; else all[period] = data;
  await env.KPI_DATA.put("ads", JSON.stringify(all));
}

// ---------- mục tiêu: KV "targets" = {"YYYY-MM": {VIIF: {kpiId: số}}} ----------
async function loadTargets(env) {
  const raw = await env.KPI_DATA.get("targets");
  return raw ? JSON.parse(raw) : {};
}
async function saveTargets(env, t) { await env.KPI_DATA.put("targets", JSON.stringify(t)); }
async function setTargets(env, period, project, vals) {
  const t = await loadTargets(env);
  t[period] = t[period] || {};
  t[period][project] = { ...(t[period][project] || {}), ...vals };
  await saveTargets(env, t);
}

async function merge(env, updates, by) {
  const hist = await load(env);
  for (const u of updates) {
    let h = hist.find((x) => x.period === u.period);
    if (!h) { h = { period: u.period, projects: {} }; hist.push(h); }
    h.projects[u.project] = { ...(h.projects[u.project] || {}), ...u.values };
    h.updatedAt = new Date().toISOString();
    h.by = by;
  }
  hist.sort((a, b) => a.period.localeCompare(b.period));
  while (hist.length > MAX_PERIODS) hist.shift();
  await save(env, hist);
}

async function save(env, hist) {
  await env.KPI_DATA.put(KEY, JSON.stringify(hist));
}

async function syncGoogle(env, months) {
  const updates = [], errors = [];
  if (env.GOOGLE_SA_KEY) {
    try { const r = await pullGoogle(env, months); updates.push(...r.updates); errors.push(...r.errors); }
    catch (e) { errors.push("Google: " + String(e.message || e)); }
  } else errors.push("Chưa đặt secret GOOGLE_SA_KEY");
  // Meta sau cùng để số Facebook lấy thẳng từ Meta được ưu tiên hơn số tính từ file DVQC
  try { const r = await pullMeta(env, months); updates.push(...r.updates); errors.push(...r.errors); }
  catch (e) { errors.push("Meta: " + String(e.message || e)); }
  try { const r = await pullMetaPages(env, months); updates.push(...r.updates); errors.push(...r.errors); }
  catch (e) { errors.push("Meta Page: " + String(e.message || e)); }
  try { const r = await pullMailgun(env, months); updates.push(...r.updates); errors.push(...r.errors); }
  catch (e) { errors.push("Mailgun: " + String(e.message || e)); }
  if (updates.length) await merge(env, updates, "google");
  const info = { at: new Date().toISOString(), ok: !errors.length, count: updates.length, errors, meta: !!env.META_TOKEN };
  await env.KPI_DATA.put("sync", JSON.stringify(info));
  return info;
}

async function syncInfo(env) {
  const raw = await env.KPI_DATA.get("sync");
  return raw ? JSON.parse(raw) : null;
}

// ---------- auth ----------
function checkBasic(req, password) {
  const h = req.headers.get("Authorization") || "";
  const m = h.match(/^Basic\s+(.+)$/i);
  if (!m) return false;
  let decoded = "";
  try { decoded = new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0))); } catch { return false; }
  const pass = decoded.slice(decoded.indexOf(":") + 1);
  return safeEq(pass, password);
}

function safeEq(a, b) {
  const x = new TextEncoder().encode(String(a)), y = new TextEncoder().encode(String(b));
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}

const html = (s) => new Response(s, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "DENY" } });
const json = (o) => new Response(JSON.stringify(o, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const text = (s, status = 200) => new Response(s, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

// Trang khi chưa nhập mật khẩu: chỉ có tên, logo và thẻ chia sẻ link, không có số liệu.
function lockedPage(origin) {
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>VEC Digital, dashboard chỉ số digital</title><meta name="robots" content="noindex,nofollow,noarchive">
<meta name="description" content="Dashboard nội bộ của Phòng Marketing, Trung tâm Triển lãm Việt Nam. Cần mật khẩu để xem.">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest"><meta name="theme-color" content="#0072CE">
<meta property="og:type" content="website"><meta property="og:site_name" content="VEC Digital"><meta property="og:locale" content="vi_VN">
<meta property="og:title" content="VEC Digital, dashboard chỉ số digital"><meta property="og:description" content="Dashboard nội bộ của Phòng Marketing, Trung tâm Triển lãm Việt Nam. Cần mật khẩu để xem.">
<meta property="og:url" content="${origin}/"><meta property="og:image" content="${origin}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:Arial,sans-serif;color:#1a2233;background:#fff;text-align:center}img{height:96px;margin-bottom:28px}p{color:#4a5466}a{color:#0072CE}</style></head>
<body><main><img src="/logo-vec.png" alt="VEC"><h1>VEC Digital</h1><p>Dashboard nội bộ, cần mật khẩu để xem.</p><p><a href="/">Nhập mật khẩu</a></p></main></body></html>`;
}
