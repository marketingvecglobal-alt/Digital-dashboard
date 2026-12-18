// Dashboard chỉ số nổi bật báo cáo digital VEC, chạy trên Cloudflare Workers.
// - Mọi trang và API xem dữ liệu yêu cầu mật khẩu (Basic Auth, secret DASH_PASSWORD).
// - Số thực tế lưu trong KV (binding KPI_DATA), cập nhật qua trang /edit hoặc POST /api/actuals.
// - Máy (Apps Script, Make, n8n…) đẩy số bằng header "Authorization: Bearer <INGEST_TOKEN>".
import { KPIS, GROUPS, CHECKED_ON } from "./kpis.js";
import { renderDashboard, renderEdit } from "./ui.js";

const KEY = "history"; // mảng [{period, updatedAt, by, values:{id:number}}], mới nhất ở cuối
const MAX_PERIODS = 36;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!env.DASH_PASSWORD) return text("Chưa đặt secret DASH_PASSWORD.", 500);

    // Máy đẩy số: chỉ cho phép POST /api/actuals với Bearer token
    const bearer = (req.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i);
    if (bearer) {
      if (!env.INGEST_TOKEN || !safeEq(bearer[1], env.INGEST_TOKEN)) return text("Sai token", 401);
      if (url.pathname === "/api/actuals" && req.method === "POST") return saveActuals(req, env, "api");
      return text("Token chỉ dùng cho POST /api/actuals", 403);
    }

    if (!checkBasic(req, env.DASH_PASSWORD)) {
      return new Response("Cần mật khẩu", {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="VEC KPI", charset="UTF-8"', "Cache-Control": "no-store" },
      });
    }

    if (url.pathname === "/" && req.method === "GET") return html(renderDashboard(await load(env), url.searchParams.get("p")));
    if (url.pathname === "/edit" && req.method === "GET") return html(renderEdit(await load(env), url.searchParams.get("p")));
    if (url.pathname === "/api/actuals" && req.method === "GET") return json(await load(env));
    if (url.pathname === "/api/actuals" && req.method === "POST") return saveActuals(req, env, "web");
    if (url.pathname === "/api/kpis") return json({ checkedOn: CHECKED_ON, groups: GROUPS, kpis: KPIS });
    return text("Không tìm thấy", 404);
  },
};

// ---------- dữ liệu ----------
async function load(env) {
  const raw = await env.KPI_DATA.get(KEY);
  return raw ? JSON.parse(raw) : [];
}

async function saveActuals(req, env, by) {
  let period, values = {};
  const ct = req.headers.get("Content-Type") || "";
  if (ct.includes("application/json")) {
    const body = await req.json().catch(() => null);
    if (!body) return text("JSON không hợp lệ", 400);
    period = body.period;
    values = body.values || {};
  } else {
    const f = await req.formData();
    period = f.get("period");
    for (const k of KPIS) {
      const v = f.get(k.id);
      if (v !== null && String(v).trim() !== "") values[k.id] = v;
    }
  }
  period = String(period || "").trim();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) return text("period phải dạng YYYY-MM, ví dụ 2026-11", 400);

  const ids = new Set(KPIS.map((k) => k.id));
  const clean = {};
  for (const [k, v] of Object.entries(values)) {
    if (!ids.has(k)) continue;
    const n = typeof v === "number" ? v : Number(String(v).replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
    if (Number.isFinite(n)) clean[k] = n;
  }

  const hist = await load(env);
  const i = hist.findIndex((h) => h.period === period);
  const entry = { period, updatedAt: new Date().toISOString(), by, values: { ...(i >= 0 ? hist[i].values : {}), ...clean } };
  if (i >= 0) hist[i] = entry; else hist.push(entry);
  hist.sort((a, b) => a.period.localeCompare(b.period));
  while (hist.length > MAX_PERIODS) hist.shift();
  await env.KPI_DATA.put(KEY, JSON.stringify(hist));

  if (by === "web") return Response.redirect(new URL("/?p=" + period, req.url).toString(), 303);
  return json({ ok: true, period, saved: Object.keys(clean) });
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
