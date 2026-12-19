// MCP server (Streamable HTTP, không giữ phiên) tại /mcp để Claude hoặc công cụ khác đọc và cập nhật số.
// Xác thực: header "Authorization: Bearer <MCP_TOKEN>" (secret MCP_TOKEN trên Cloudflare).
import { KPIS, GROUPS, PROJECTS, CHECKED_ON } from "./kpis.js";

const PROJ_IDS = PROJECTS.map((p) => p.id);
const PERIOD = { type: "string", pattern: "^\\d{4}-(0[1-9]|1[0-2])$", description: "Kỳ báo cáo dạng YYYY-MM, ví dụ 2026-11" };
const PROJECT = { type: "string", enum: PROJ_IDS, description: "ALL là số tổng; VEC, VIIF, GEEC, VIEW, GHW là từng dự án" };

const TOOLS = [
  { name: "list_kpis", description: "Danh mục chỉ số của dashboard VEC: mã, tên, đơn vị, nhóm, chiều tốt, benchmark và nguồn. Gọi trước khi nhập số để biết mã chỉ số.", inputSchema: { type: "object", properties: {} }, annotations: { readOnlyHint: true } },
  { name: "get_data", description: "Đọc số thực tế đã lưu. Bỏ trống period để lấy mọi kỳ; bỏ trống project để lấy mọi dự án.", inputSchema: { type: "object", properties: { period: PERIOD, project: PROJECT } }, annotations: { readOnlyHint: true } },
  { name: "update_data", description: "Nhập hoặc sửa số của một kỳ cho một dự án. values là object {mã chỉ số: số}. Phần trăm ghi số (3.5 nghĩa là 3,5%), tiền ghi VND. Chỉ số không gửi thì giữ nguyên.", inputSchema: { type: "object", properties: { period: PERIOD, project: PROJECT, values: { type: "object", additionalProperties: { type: "number" }, description: "Ví dụ {\"ads_spend\": 150000000, \"fb_ctr_traffic\": 1.8}" } }, required: ["period", "project", "values"] } },
  { name: "delete_data", description: "Xoá số đã lưu: cả kỳ (bỏ trống project), một dự án trong kỳ, hoặc chỉ vài chỉ số (kpi_ids).", inputSchema: { type: "object", properties: { period: PERIOD, project: PROJECT, kpi_ids: { type: "array", items: { type: "string" } } }, required: ["period"] }, annotations: { destructiveHint: true } },
  { name: "update_targets", description: "Đặt mục tiêu (kế hoạch) cho một kỳ và một dự án. values là {mã chỉ số: số mục tiêu}. Gửi giá trị null để xoá mục tiêu của chỉ số đó.", inputSchema: { type: "object", properties: { period: PERIOD, project: PROJECT, values: { type: "object", additionalProperties: { type: ["number", "null"] } } }, required: ["period", "project", "values"] } },
  { name: "get_targets", description: "Đọc mục tiêu đã đặt. Bỏ trống period hoặc project để lấy tất cả.", inputSchema: { type: "object", properties: { period: PERIOD, project: PROJECT } }, annotations: { readOnlyHint: true } },
  { name: "update_ads", description: "Thay toàn bộ số theo từng quảng cáo của một kỳ (dùng cho trang Chiến dịch và Quảng cáo). data là bản dựng của tools/build_ads.py từ file DVQC: {period, updated, sheet, sheetId, fx, lines:{mã:{campaign,name,proj,type,plan,planQty,vnd,qty}}, rows:[{camp,adset,ad,aud,days:[{d,usd,vnd,reach,impr,clk,lead}]}]}. Gửi data null để xoá kỳ.", inputSchema: { type: "object", properties: { period: PERIOD, data: { type: ["object", "null"] } }, required: ["period", "data"] }, annotations: { destructiveHint: true } },
  { name: "get_ads", description: "Đọc số theo từng quảng cáo đã lưu (bỏ trống period để lấy mọi kỳ).", inputSchema: { type: "object", properties: { period: PERIOD } }, annotations: { readOnlyHint: true } },
  { name: "sync_now", description: "Lấy lại số từ GA4, file tổng quảng cáo Google Sheets và Meta ngay bây giờ.", inputSchema: { type: "object", properties: { months: { type: "integer", minimum: 1, maximum: 12, description: "Số tháng gần nhất, mặc định 2" } } } },
  { name: "sync_status", description: "Lần đồng bộ gần nhất và lỗi nếu có.", inputSchema: { type: "object", properties: {} }, annotations: { readOnlyHint: true } },
];

export async function handleMcp(req, env, api) {
  if (req.method !== "POST") return new Response("Dùng POST (MCP Streamable HTTP)", { status: 405, headers: { Allow: "POST" } });
  let msg;
  try { msg = await req.json(); } catch { return rpcRes({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }); }
  if (Array.isArray(msg)) {
    const out = (await Promise.all(msg.map((m) => one(m, env, api)))).filter(Boolean);
    return out.length ? rpcRes(out) : new Response(null, { status: 202 });
  }
  const r = await one(msg, env, api);
  return r ? rpcRes(r) : new Response(null, { status: 202 });
}

async function one(m, env, api) {
  if (!m || m.id === undefined || m.id === null) return null; // notification
  const ok = (result) => ({ jsonrpc: "2.0", id: m.id, result });
  const err = (code, message) => ({ jsonrpc: "2.0", id: m.id, error: { code, message } });
  switch (m.method) {
    case "initialize":
      return ok({ protocolVersion: (m.params && m.params.protocolVersion) || "2025-06-18", capabilities: { tools: {} },
        serverInfo: { name: "vec-kpi-dashboard", version: "1.0.0" },
        instructions: "Dashboard chỉ số digital của VEC. Gọi list_kpis để biết mã chỉ số, get_data để đọc, update_data để nhập số thực tế, update_targets để đặt mục tiêu, update_ads để nạp số từng quảng cáo. Không bịa số: chỉ nhập số người dùng đưa hoặc đọc được từ nguồn." });
    case "ping": return ok({});
    case "tools/list": return ok({ tools: TOOLS });
    case "tools/call": {
      const name = m.params && m.params.name, a = (m.params && m.params.arguments) || {};
      try { return ok(textResult(await call(name, a, env, api))); }
      catch (e) { return ok({ content: [{ type: "text", text: "Lỗi: " + String(e.message || e) }], isError: true }); }
    }
    default: return err(-32601, "Method not found: " + m.method);
  }
}

const textResult = (o) => ({ content: [{ type: "text", text: typeof o === "string" ? o : JSON.stringify(o, null, 2) }] });

function checkPeriod(p) { if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(p || ""))) throw new Error("period phải dạng YYYY-MM"); return p; }
function checkProject(p, required) {
  if (p === undefined || p === null || p === "") { if (required) throw new Error("Thiếu project"); return null; }
  const id = String(p).toUpperCase(); if (!PROJ_IDS.includes(id)) throw new Error("project phải là: " + PROJ_IDS.join(", ")); return id;
}

async function call(name, a, env, api) {
  switch (name) {
    case "list_kpis":
      return { checkedOn: CHECKED_ON, projects: PROJECTS.map(({ id, name }) => ({ id, name })), groups: GROUPS,
        kpis: KPIS.map((k) => ({ id: k.id, group: k.group, name: k.name, unit: k.unit, better: k.better, definition: k.def, benchmark: k.benchmark ? { value: k.benchmark.value, label: k.benchmark.label, source: k.benchmark.source, url: k.benchmark.url, compare: !!k.benchmark.compare } : null })) };
    case "get_data": {
      const period = a.period ? checkPeriod(a.period) : null, project = checkProject(a.project);
      let hist = await api.load(env);
      if (period) hist = hist.filter((h) => h.period === period);
      if (project) hist = hist.map((h) => ({ ...h, projects: { [project]: h.projects[project] || {} } }));
      return hist.length ? hist : "Chưa có số cho điều kiện này.";
    }
    case "update_data": {
      const period = checkPeriod(a.period), project = checkProject(a.project, true);
      const ids = new Set(KPIS.map((k) => k.id)), clean = {}, skipped = [];
      for (const [k, v] of Object.entries(a.values || {})) {
        const n = Number(v);
        if (ids.has(k) && Number.isFinite(n)) clean[k] = n; else skipped.push(k);
      }
      if (!Object.keys(clean).length) throw new Error("Không có chỉ số hợp lệ. Gọi list_kpis để xem mã.");
      await api.merge(env, [{ period, project, values: clean }], "mcp");
      return { ok: true, period, project, saved: clean, skipped };
    }
    case "delete_data": {
      const period = checkPeriod(a.period), project = checkProject(a.project);
      const hist = await api.load(env), i = hist.findIndex((h) => h.period === period);
      if (i < 0) return "Kỳ này chưa có số, không có gì để xoá.";
      if (!project) hist.splice(i, 1);
      else if (Array.isArray(a.kpi_ids) && a.kpi_ids.length) { for (const k of a.kpi_ids) delete (hist[i].projects[project] || {})[k]; }
      else delete hist[i].projects[project];
      await api.save(env, hist);
      return { ok: true, deleted: { period, project: project || "cả kỳ", kpi_ids: a.kpi_ids || "tất cả" } };
    }
    case "update_targets": {
      const period = checkPeriod(a.period), project = checkProject(a.project, true);
      const t = await api.loadTargets(env), vals = a.values || {};
      const set = api.cleanValues(Object.fromEntries(Object.entries(vals).filter(([, v]) => v !== null)));
      const clear = Object.keys(vals).filter((k) => vals[k] === null);
      t[period] = t[period] || {};
      const cur = { ...(t[period][project] || {}), ...set };
      for (const k of clear) delete cur[k];
      t[period][project] = cur;
      await api.saveTargets(env, t);
      return { ok: true, period, project, targets: cur, cleared: clear };
    }
    case "get_targets": {
      const period = a.period ? checkPeriod(a.period) : null, project = checkProject(a.project);
      const t = await api.loadTargets(env), out = {};
      for (const [p, byProj] of Object.entries(t)) {
        if (period && p !== period) continue;
        out[p] = project ? { [project]: byProj[project] || {} } : byProj;
      }
      return Object.keys(out).length ? out : "Chưa đặt mục tiêu nào cho điều kiện này.";
    }
    case "update_ads": {
      const period = checkPeriod(a.period), d = a.data;
      if (d !== null) {
        if (!d || typeof d !== "object" || !d.lines || !Array.isArray(d.rows)) throw new Error("data cần có lines và rows");
        if (d.period && d.period !== period) throw new Error("data.period khác period");
        for (const r of d.rows) if (!d.lines[r.camp] || !Array.isArray(r.days)) throw new Error("Dòng không hợp lệ: " + (r.ad || "?"));
        d.period = period;
      }
      await api.saveAds(env, period, d);
      return { ok: true, period, rows: d ? d.rows.length : 0 };
    }
    case "get_ads": {
      const all = await api.loadAds(env);
      return a.period ? all[checkPeriod(a.period)] || "Chưa có số kỳ này." : all;
    }
    case "sync_now": return api.sync(env, Math.min(12, Math.max(1, Number(a.months) || 2)));
    case "sync_status": return (await api.syncInfo(env)) || "Chưa đồng bộ lần nào.";
    default: throw new Error("Không có công cụ " + name);
  }
}

const rpcRes = (o) => new Response(JSON.stringify(o), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
