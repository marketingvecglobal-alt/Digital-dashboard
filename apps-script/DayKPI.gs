/**
 * ĐẨY SỐ THẬT VÀO DASHBOARD VEC DIGITAL KPI
 * Dán file này vào Apps Script của file "VEC_MKT_Dashboard Quảng cáo" (Tiện ích mở rộng > Apps Script > dấu + > Tập lệnh, đặt tên DayKPI).
 *
 * Cài một lần:
 *  1. Bên trái chọn Dịch vụ (+) > "Google Analytics Data API" > Thêm (tên AnalyticsData).
 *  2. Cài đặt dự án (bánh răng) > Thuộc tính tập lệnh, thêm:
 *       DASH_URL      https://vec-kpi-dashboard.marketingvec-global.workers.dev
 *       INGEST_TOKEN  (token mình gửi riêng)
 *       GA4_PROPERTY_ID  513619092
 *     Tuỳ chọn, để có số GA4 riêng từng dự án: GA4_MAP dạng JSON, mỗi dự án là "propertyId" hoặc "propertyId|tên miền", ví dụ
 *       {"GEEC":"513619092|globalenergyvietnam.com","GHW":"123456789"}
 *  3. Chọn hàm caiDatKPI rồi bấm Chạy, cấp quyền. Hàm này nạp lịch sử 12 tháng và bật chạy mỗi giờ.
 *
 * Lưu ý: menu "Quảng cáo VEC > Tắt tự động" hoặc "Bật tự động" xoá mọi trigger của dự án, kể cả trigger này.
 * Bấm xong thì chạy lại caiDatKPI.
 *
 * Số được đẩy theo dự án: ALL (tổng), VEC (gồm "Khác"), VIIF, GEEC, VIEW, GHW.
 * Nguồn số:
 *  - GA4 (property 513619092): người dùng hoạt động, phiên tương tác, tỷ lệ tương tác, key events, tỷ lệ key event.
 *  - Tab "Theo ngày": Facebook Traffic theo ngày, cộng theo tháng ra CTR và CPC.
 *  - Tab "Hạng mục": Google Search (CPC) và Facebook Leadform (CPL), gắn vào tháng bắt đầu của hạng mục.
 */
var KPI_TZ = 'Asia/Ho_Chi_Minh';

function caiDatKPI() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'dayKPI') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('dayKPI').timeBased().everyHours(1).create();
  napLichSuKPI();
}

/** Chạy mỗi giờ: đẩy tháng này và tháng trước. */
function dayKPI() {
  var d = new Date();
  var ky = [thangCach_(d, -1), thangCach_(d, 0)];
  dayCacKy_(ky);
}

/** Nạp 12 tháng gần nhất. */
function napLichSuKPI() {
  var d = new Date(), ky = [];
  for (var i = -11; i <= 0; i++) ky.push(thangCach_(d, i));
  dayCacKy_(ky);
}

var KPI_PROJECTS = ['ALL', 'VEC', 'VIIF', 'GEEC', 'VIEW', 'GHW'];

function dayCacKy_(ky) {
  var ads = soQuangCao_();
  var map = {};
  try { map = JSON.parse(PropertiesService.getScriptProperties().getProperty('GA4_MAP') || '{}'); } catch (e) { Logger.log('GA4_MAP không phải JSON hợp lệ'); }
  var goc = PropertiesService.getScriptProperties().getProperty('GA4_PROPERTY_ID');
  if (goc && !map.ALL) map.ALL = goc;
  ky.forEach(function (k) {
    KPI_PROJECTS.forEach(function (pj) {
      var values = {};
      if (map[pj]) {
        var ga = soGA4_(k, String(map[pj]));
        Object.keys(ga).forEach(function (x) { values[x] = ga[x]; });
      }
      var a = (ads[k] && ads[k][pj]) || {};
      Object.keys(a).forEach(function (x) { values[x] = a[x]; });
      if (Object.keys(values).length) gui_(k, pj, values);
    });
  });
}

// ---------- GA4 ----------
function soGA4_(ky, cauHinh) {
  var parts = cauHinh.split('|'), id = parts[0].trim(), host = (parts[1] || '').trim();
  if (!id) return {};
  var nam = +ky.slice(0, 4), thang = +ky.slice(5, 7);
  var tu = ky + '-01';
  var den = Utilities.formatDate(new Date(nam, thang, 0), KPI_TZ, 'yyyy-MM-dd');
  var homQua = Utilities.formatDate(new Date(Date.now() - 864e5), KPI_TZ, 'yyyy-MM-dd');
  if (tu > homQua) return {};
  if (den > homQua) den = homQua;
  var req = {
    dateRanges: [{ startDate: tu, endDate: den }],
    metrics: [{ name: 'activeUsers' }, { name: 'engagedSessions' }, { name: 'engagementRate' },
              { name: 'keyEvents' }, { name: 'sessionKeyEventRate' }]
  };
  if (host) req.dimensionFilter = { filter: { fieldName: 'hostName', stringFilter: { matchType: 'CONTAINS', value: host } } };
  var r = AnalyticsData.Properties.runReport(req, 'properties/' + id);
  if (!r.rows || !r.rows.length) return {};
  var v = r.rows[0].metricValues.map(function (x) { return Number(x.value); });
  if (!v[0]) return {};
  return {
    ga_users: v[0],
    ga_engaged_sessions: v[1],
    ga_engagement_rate: tile_(v[2]),
    ga_key_events: v[3],
    ga_key_event_rate: tile_(v[4])
  };
}

// GA4 trả tỷ lệ dạng 0–1; nếu đã là phần trăm (>1) thì giữ nguyên
function tile_(x) { return x <= 1 ? Math.round(x * 10000) / 100 : Math.round(x * 100) / 100; }

// ---------- Quảng cáo từ file tổng ----------
function duAn_(v) {
  var p = String(v || '').trim().toUpperCase();
  return ['VIIF', 'GEEC', 'VIEW', 'GHW'].indexOf(p) >= 0 ? p : 'VEC'; // "Khác" và còn lại tính vào VEC
}

function soQuangCao_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), raw = {};
  function cong(ky, pj, k, v) {
    [pj, 'ALL'].forEach(function (p) {
      raw[ky] = raw[ky] || {}; raw[ky][p] = raw[ky][p] || {};
      raw[ky][p][k] = (raw[ky][p][k] || 0) + v;
    });
  }

  // Theo ngày: Ngày | File | Dự án | Kênh | Hiển thị | Click | Tương tác | Đã chi
  var sh = ss.getSheetByName('Theo ngày');
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues().forEach(function (r) {
      var ky = kyCua_(r[0]);
      if (!ky) return;
      var pj = duAn_(r[2]), kenh = String(r[3]).trim();
      cong(ky, pj, '_imp', so_(r[4])); cong(ky, pj, '_clk', so_(r[5]));
      if (kenh === 'Facebook Traffic') { cong(ky, pj, '_fbImp', so_(r[4])); cong(ky, pj, '_fbClk', so_(r[5])); cong(ky, pj, '_fbSpend', so_(r[7])); }
    });
  }

  // Hạng mục: Dự án(0) | ... | Hạng mục(4) | Đơn vị(5) | KPI kế hoạch(6) | KPI thực chạy(7) | ... | Tiền kế hoạch(9) | Đã chi(10) | ... | Bắt đầu(15)
  var hm = ss.getSheetByName('Hạng mục');
  if (hm && hm.getLastRow() > 1) {
    hm.getRange(2, 1, hm.getLastRow() - 1, 19).getValues().forEach(function (r) {
      var ky = kyCua_(r[15]);
      if (!ky) return;
      var pj = duAn_(r[0]), kenh = String(r[4]).trim(), thuc = so_(r[7]), keHoach = so_(r[9]), chi = so_(r[10]);
      if (keHoach) cong(ky, pj, '_budget', keHoach);
      if (chi) cong(ky, pj, '_spend', chi);
      if (!thuc || !chi) return;
      if (kenh === 'Google Search') { cong(ky, pj, '_ggClk', thuc); cong(ky, pj, '_ggSpend', chi); }
      if (kenh === 'Facebook Leadform') { cong(ky, pj, '_fbLead', thuc); cong(ky, pj, '_fbLeadSpend', chi); }
    });
  }

  var out = {};
  Object.keys(raw).forEach(function (ky) {
    out[ky] = {};
    Object.keys(raw[ky]).forEach(function (pj) {
      var o = raw[ky][pj], v = {};
      if (o._spend) v.ads_spend = Math.round(o._spend);
      if (o._budget) v.ads_budget = Math.round(o._budget);
      if (o._imp) v.ads_impressions = o._imp;
      if (o._clk) v.ads_clicks = o._clk;
      if (o._fbImp && o._fbClk) v.fb_ctr_traffic = Math.round(o._fbClk / o._fbImp * 10000) / 100;
      if (o._fbClk && o._fbSpend) v.fb_cpc = Math.round(o._fbSpend / o._fbClk);
      if (o._ggClk && o._ggSpend) v.gg_cpc = Math.round(o._ggSpend / o._ggClk);
      if (o._fbLead && o._fbLeadSpend) v.fb_cpl = Math.round(o._fbLeadSpend / o._fbLead);
      out[ky][pj] = v;
    });
  });
  return out;
}

// ---------- tiện ích ----------
function gui_(ky, pj, values) {
  var p = PropertiesService.getScriptProperties();
  var res = UrlFetchApp.fetch(p.getProperty('DASH_URL') + '/api/actuals', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + p.getProperty('INGEST_TOKEN') },
    payload: JSON.stringify({ period: ky, project: pj, values: values })
  });
  Logger.log(ky + ' ' + pj + ' → ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 200));
}

function thangCach_(d, n) {
  var x = new Date(d.getFullYear(), d.getMonth() + n, 1);
  return Utilities.formatDate(x, KPI_TZ, 'yyyy-MM');
}

// Nhận Date hoặc chuỗi dd/MM/yyyy, trả yyyy-MM
function kyCua_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, KPI_TZ, 'yyyy-MM');
  var m = String(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? m[3] + '-' + ('0' + m[2]).slice(-2) : null;
}

// Nhận số hoặc chuỗi kiểu Việt Nam "1.234.567" / "3,5"
function so_(v) {
  if (typeof v === 'number') return v;
  var s = String(v).trim();
  if (!s) return 0;
  var n = Number(s.replace(/\./g, '').replace(',', '.'));
  return isFinite(n) ? n : 0;
}
