// Số MẪU để xem thử dashboard khi chưa có số thật. Không phải số liệu thật của VEC.
// Chỉ hiện khi KV "demo" = "on" và chưa có số thật nào trong "history".
const SHARE = { VEC: 0.3, VIIF: 0.25, GEEC: 0.15, VIEW: 0.12, GHW: 0.18 };

// Nhiễu cố định theo chuỗi để mỗi lần mở trang đều ra cùng số.
function rnd(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

export function demoHistory(endPeriod = "2026-11", n = 12) {
  const [y, m] = endPeriod.split("-").map(Number);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    const period = d.toISOString().slice(0, 7);
    const t = (n - 1 - i) / (n - 1);
    const projects = {};
    const sum = { ads_spend: 0, ads_budget: 0, ads_impressions: 0, ads_clicks: 0, ga_users: 0, ga_engaged_sessions: 0, ga_key_events: 0, ev_registrations: 0 };
    for (const [p, f] of Object.entries(SHARE)) {
      const r = (k) => 0.85 + rnd(period + p + k) * 0.3;
      const g = (0.8 + t * 0.4) * r("g");
      const v = {
        ads_spend: Math.round(400e6 * f * g), ads_budget: Math.round(480e6 * f),
        ads_impressions: Math.round(3.4e6 * f * g * r("i")), ads_clicks: Math.round(48000 * f * g * r("c")),
        fb_ctr_traffic: +(1.5 + t * 0.6 * r("ct")).toFixed(2), fb_ctr_lead: +(2.2 + t * 0.6 * r("cl")).toFixed(2),
        fb_cvr_lead: +(6.5 + t * 2.5 * r("cv")).toFixed(2), fb_cpc: Math.round(9500 - t * 2500 * r("cp")), fb_cpl: Math.round(130000 - t * 35000 * r("pl")),
        gg_ctr: +(5 + t * 1.5 * r("gc")).toFixed(2), gg_cvr: +(6.8 + t * 2 * r("gv")).toFixed(2), gg_cpc: Math.round(14000 - t * 2000 * r("gp")),
        ga_users: Math.round(56000 * f * g * r("u")), ga_engaged_sessions: Math.round(33000 * f * g * r("s")), ga_engagement_rate: +(52 + t * 10 * r("er")).toFixed(1),
        ga_key_events: Math.round(2800 * f * g * r("k")), ga_key_event_rate: +(4 + t * 2 * r("kr")).toFixed(2),
        em_open: +(27 + t * 7 * r("eo")).toFixed(2), em_click: +(2 + t * 1 * r("ec")).toFixed(2), em_unsub: +(0.32 - t * 0.12 * r("eu")).toFixed(2),
        ev_registrations: Math.round(1500 * f * g * r("rg")),
      };
      v.ev_cost_per_reg = Math.round(v.ads_spend / v.ev_registrations);
      projects[p] = v;
      for (const k of Object.keys(sum)) sum[k] += v[k];
    }
    const subs = Object.values(projects);
    const avg = (k) => +(subs.reduce((a, v) => a + v[k], 0) / subs.length).toFixed(2);
    projects.ALL = { ...sum, ev_cost_per_reg: Math.round(sum.ads_spend / sum.ev_registrations) };
    for (const k of ["fb_ctr_traffic", "fb_ctr_lead", "fb_cvr_lead", "fb_cpc", "fb_cpl", "gg_ctr", "gg_cvr", "gg_cpc", "ga_engagement_rate", "ga_key_event_rate", "em_open", "em_click", "em_unsub"]) projects.ALL[k] = avg(k);
    out.push({ period, updatedAt: new Date(Date.UTC(y, m - 1 - i, 28)).toISOString(), by: "demo", projects });
  }
  return out;
}

// Mục tiêu MẪU: lấy số mẫu của kỳ đó nhân hệ số cố định, để có kỳ đạt và kỳ chưa đạt.
const T_IDS = ["ads_clicks", "ga_users", "ga_key_events", "ev_registrations", "fb_ctr_traffic", "fb_cpl", "ads_spend"];
export function demoTargets(hist) {
  const out = {};
  for (const h of hist) {
    out[h.period] = {};
    for (const [p, v] of Object.entries(h.projects)) {
      const t = {};
      for (const id of T_IDS) if (v[id] !== undefined) {
        const f = 0.9 + rnd(h.period + p + id + "t") * 0.25;
        const raw = v[id] * (id === "fb_cpl" ? 2 - f : f), mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(raw)) - 1));
        t[id] = id === "fb_ctr_traffic" ? +(v[id] * f).toFixed(1) : Math.round(raw / mag) * mag;
      }
      out[h.period][p] = t;
    }
  }
  return out;
}
