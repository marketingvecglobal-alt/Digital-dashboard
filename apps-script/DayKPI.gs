/**
 * ĐẨY SỐ GA4 VÀO DASHBOARD VEC KPI (mẫu, chưa chạy trên tài khoản thật).
 * Dán vào Apps Script của file Google Sheets tổng quảng cáo, bật dịch vụ nâng cao "Google Analytics Data API".
 * Project Settings > Script properties: GA4_PROPERTY_ID, DASH_URL (vd https://vec-kpi-dashboard.<subdomain>.workers.dev), INGEST_TOKEN.
 * Hàm dayThangTruoc: lấy số tháng trước và đẩy lên. Đặt trigger chạy ngày 1 hằng tháng, hoặc chạy hằng ngày để xem số tháng hiện tại.
 */
function dayThangTruoc() {
  var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1);
  dayKy_(d.getFullYear(), d.getMonth() + 1);
}

function dayThangNay() {
  var d = new Date();
  dayKy_(d.getFullYear(), d.getMonth() + 1);
}

function dayKy_(nam, thang) {
  var p = PropertiesService.getScriptProperties();
  var mm = ('0' + thang).slice(-2);
  var cuoi = new Date(nam, thang, 0).getDate();
  var homNay = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd');
  var den = nam + '-' + mm + '-' + ('0' + cuoi).slice(-2);
  if (den > homNay) den = homNay;

  var r = AnalyticsData.Properties.runReport({
    dateRanges: [{ startDate: nam + '-' + mm + '-01', endDate: den }],
    metrics: [{ name: 'activeUsers' }, { name: 'engagedSessions' }, { name: 'engagementRate' },
              { name: 'keyEvents' }, { name: 'sessionKeyEventRate' }]
  }, 'properties/' + p.getProperty('GA4_PROPERTY_ID'));

  var v = (r.rows && r.rows[0]) ? r.rows[0].metricValues.map(function (x) { return Number(x.value); }) : [];
  var values = {};
  if (v.length) {
    values.ga_users = v[0];
    values.ga_engaged_sessions = v[1];
    values.ga_engagement_rate = v[2] * 100;   // GA4 trả tỷ lệ dạng 0–1
    values.ga_key_events = v[3];
    values.ga_key_event_rate = v[4] * 100;
  }
  // Thêm số Google Ads, Meta, email, Monday ở đây, ví dụ đọc từ tab "Hạng mục" của file tổng:
  // values.gg_ctr = ...; values.fb_cpl = ...;

  var res = UrlFetchApp.fetch(p.getProperty('DASH_URL') + '/api/actuals', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + p.getProperty('INGEST_TOKEN') },
    payload: JSON.stringify({ period: nam + '-' + mm, values: values })
  });
  Logger.log(res.getResponseCode() + ' ' + res.getContentText());
}
