// Danh mục chỉ số nổi bật (highlight KPI) cho báo cáo digital của VEC.
// Mỗi benchmark đều có nguồn, kỳ dữ liệu và ngày kiểm. Sửa ở đây rồi deploy lại.
// Chỉ số không có benchmark tin cậy thì để benchmark: null, KHÔNG điền số ước lượng.
//
// unit: "pct" (phần trăm, nhập 3.5 nghĩa là 3,5%), "count" (số đếm), "vnd" (tiền VND), "sec" (giây)
// better: "up" (càng cao càng tốt) | "down" (càng thấp càng tốt) | null (không chấm)
// benchmark.compare = true chỉ khi cùng đơn vị với số thực tế (tỷ lệ %). Chi phí của benchmark tính bằng USD
// ở thị trường Mỹ nên chỉ hiển thị để tham khảo, không chấm đạt/chưa đạt.

export const CHECKED_ON = "18/12/2026";

// Nguồn của số thực tế từng kỳ. Chỉ ghi nguồn đã đọc được; kỳ chưa có nguồn thì để trống.
export const SOURCES = {
  "2026-12": "file Google Sheets DVQC_VEC T12/2026 (tiền VND: tab Báo cáo nghiệm thu, cột Thực chạy, chưa gồm phí và VAT; hiển thị, nhấp, lead: tab Data FB | Raw và Data Tiktok | Raw, số cập nhật lúc 14:00 ngày 19/12/2026; mục tiêu: cột Kế hoạch). CD1 và FIREBEAT tính vào VEC. Email VIIF: chiến dịch Mailgun viif-2027-edm3 (gửi thành công 15.488/17.777 theo ảnh danh sách chiến dịch; người mở, người nhấp, hủy theo CSV xuất 19/12/2026). Email GEEC: 2 lượt gửi Mailgun ngày 15/12 và 16/12/2026, cộng từ 2 CSV xuất 19/12/2026 (gửi thành công 1.821 + 1.787; người mở, người nhấp cộng theo ngày)",
  "2026-10": "file Google Sheets DVQC_VEC T12/2026, tab Data FB | Raw, chiến dịch DVQC_VEC GEEC 2027_CPC. Tiền chi chỉ có bằng USD nên chưa nạp",
};

const WS_GOOGLE = {
  source: "WordStream by LocaliQ, Google Ads Benchmarks 2026",
  url: "https://www.wordstream.com/blog/google-ads-benchmarks-2026",
  period: "01/04/2025–31/03/2026, 13.474 chiến dịch search tại Mỹ (giá trị là trung vị)",
};
const WS_META = {
  source: "WordStream by LocaliQ, Facebook Ads Benchmarks 2026",
  url: "https://www.wordstream.com/wp-content/uploads/2026/09/ws-guide-facebook-ads-benchmarks-2026.pdf",
  period: "01/04/2025–30/06/2026, chiến dịch quảng cáo mạng xã hội tại Mỹ",
};
const MAILCHIMP = {
  source: "Mailchimp, Email Marketing Benchmarks",
  url: "https://mailchimp.com/resources/email-marketing-benchmarks/",
  period: "Dữ liệu tới 12/2023 (Mailchimp chưa cập nhật số mới)",
};
const GA4_DOC = "https://support.google.com/analytics/answer/12195621?hl=en";
const GA4_KEY = "https://support.google.com/analytics/answer/9267568";
const GA4_CH = "https://support.google.com/analytics/answer/9756891";
const META_V25 = "https://developers.facebook.com/blog/post/2026/02/18/introducing-graph-api-v25-and-marketing-api-v25";
const META_INS = "https://developers.facebook.com/docs/graph-api/reference/v26.0/insights";

// Dự án. ALL là tổng mọi dự án. Chiến dịch không thuộc 4 sự kiện (CD1, FIREBEAT) tính vào VEC.
// Màu chỉ để phân biệt trên dashboard, lấy từ bảng màu VEC (GHW dùng navy của GHW 2027).
export const PROJECTS = [
  { id: "ALL", name: "Tất cả dự án", short: "Tất cả", desc: "Tổng hợp mọi dự án", color: "#1b2333", accent: "#4FA3F7" },
  { id: "VEC", name: "VEC (thương hiệu, cho thuê)", short: "VEC", desc: "Thương hiệu và cho thuê", color: "#0072CE", accent: "#4FA3F7" },
  { id: "VIIF", name: "VIIF · Triển lãm Công nghiệp", short: "VIIF", desc: "Triển lãm Công nghiệp", color: "#E4002B", accent: "#FF5A70" },
  { id: "GEEC", name: "GEEC · Năng lượng", short: "GEEC", desc: "Năng lượng", color: "#78BE20", accent: "#8FD435" },
  { id: "VIEW", name: "VIEW · Giáo dục", short: "VIEW", desc: "Giáo dục", color: "#FFA300", accent: "#FFB733" },
  { id: "GHW", name: "GHW · Y tế", short: "GHW", desc: "Y tế", color: "#25387B", accent: "#0CDBD0" },
];

export const GROUPS = [
  { id: "ads", name: "Tổng quảng cáo" },
  { id: "web", name: "Website (GA4)" },
  { id: "google", name: "Google Ads (Search)" },
  { id: "meta", name: "Meta Ads (Facebook, Instagram)" },
  { id: "organic", name: "Tự nhiên (Fanpage, TikTok)" },
  { id: "email", name: "Email (EDM)" },
  { id: "event", name: "Đăng ký và khách tham quan" },
];

export const KPIS = [
  // ---------- Tổng quảng cáo ----------
  { id: "ads_spend", group: "ads", name: "Đã chi quảng cáo (VND)", unit: "vnd", better: null, highlight: true,
    def: "Tiền chạy quảng cáo thực chi theo báo cáo nghiệm thu của DVQC, chưa gồm phí dịch vụ và VAT.", benchmark: null },
  { id: "ads_budget", group: "ads", name: "Ngân sách kế hoạch (VND)", unit: "vnd", better: null,
    def: "Tiền kế hoạch theo kế hoạch quảng cáo của DVQC, chưa gồm phí dịch vụ và VAT.", benchmark: null },
  { id: "ads_impressions", group: "ads", name: "Lượt hiển thị", unit: "count", better: "up",
    def: "Tổng lượt hiển thị từ số theo ngày của DVQC (Facebook và TikTok).", benchmark: null },
  { id: "ads_clicks", group: "ads", name: "Lượt nhấp", unit: "count", better: "up",
    def: "Tổng lượt nhấp liên kết từ số theo ngày của DVQC (Facebook; TikTok không có cột nhấp).", benchmark: null },

  // ---------- Website ----------
  { id: "ga_users", group: "web", name: "Người dùng hoạt động", unit: "count", better: "up", highlight: true,
    def: "Số người dùng có tương tác với website trong kỳ (Active users trong GA4).", docUrl: GA4_DOC, benchmark: null },
  { id: "ga_engaged_sessions", group: "web", name: "Phiên tương tác", unit: "count", better: "up",
    def: "Phiên kéo dài hơn 10 giây, hoặc có key event, hoặc có từ 2 lượt xem trang trở lên (định nghĩa của Google).", docUrl: GA4_DOC, benchmark: null },
  { id: "ga_engagement_rate", group: "web", name: "Tỷ lệ tương tác", unit: "pct", better: "up", highlight: true,
    def: "Phiên tương tác chia tổng số phiên. Bounce rate trong GA4 = 100% trừ tỷ lệ này.", docUrl: GA4_DOC, benchmark: null },
  { id: "ga_key_events", group: "web", name: "Key events (đăng ký, gửi form)", unit: "count", better: "up", highlight: true,
    def: "Sự kiện được đánh dấu là hành động quan trọng với doanh nghiệp. Với VEC nên đánh dấu: gửi form đăng ký tham quan, đăng ký gian hàng, bấm liên hệ.", docUrl: GA4_KEY, benchmark: null },
  { id: "ga_key_event_rate", group: "web", name: "Tỷ lệ key event theo phiên", unit: "pct", better: "up",
    def: "Số phiên có ít nhất một key event chia tổng số phiên (Session key event rate).", docUrl: GA4_DOC, benchmark: null },

  { id: "ga_sessions", group: "web", name: "Tổng phiên", unit: "count", better: "up",
    def: "Tổng số phiên trên website trong kỳ (Sessions trong GA4).", docUrl: GA4_CH, benchmark: null },
  { id: "ga_sess_paid", group: "web", name: "Phiên từ kênh trả phí", unit: "count", better: null,
    def: "Phiên có nhóm kênh mặc định GA4 là Paid Search, Paid Social, Paid Video, Paid Shopping, Paid Other, Display hoặc Cross-network.", docUrl: GA4_CH, benchmark: null },
  { id: "ga_sess_organic", group: "web", name: "Phiên từ kênh tự nhiên", unit: "count", better: "up",
    def: "Phiên có nhóm kênh mặc định GA4 là Organic Search, Organic Social, Organic Video hoặc Organic Shopping. Direct, Referral, Email… không tính vào đây.", docUrl: GA4_CH, benchmark: null },

  // ---------- Google Ads ----------
  { id: "gg_ctr", group: "google", name: "CTR quảng cáo tìm kiếm", unit: "pct", better: "up", highlight: true,
    def: "Lượt nhấp chia lượt hiển thị.",
    benchmark: { value: 6.64, compare: true, label: "Trung bình mọi ngành 6,64%; Business Services 6,10%; Arts & Entertainment 12,75%", ...WS_GOOGLE } },
  { id: "gg_cvr", group: "google", name: "Tỷ lệ chuyển đổi", unit: "pct", better: "up",
    def: "Chuyển đổi (đăng ký, gửi form) chia lượt nhấp.",
    benchmark: { value: 8.18, compare: true, label: "Trung bình mọi ngành 8,18%; Business Services 4,85%; Arts & Entertainment 5,91%", ...WS_GOOGLE } },
  { id: "gg_cpc", group: "google", name: "CPC (VND)", unit: "vnd", better: "down",
    def: "Chi phí chia lượt nhấp.",
    benchmark: { value: 5.42, compare: false, label: "Tham khảo thị trường Mỹ: 5,42 USD (mọi ngành); 1,63 USD (Arts & Entertainment)", ...WS_GOOGLE } },
  { id: "gg_cpl", group: "google", name: "Chi phí mỗi lead Google (VND)", unit: "vnd", better: "down", highlight: true,
    def: "Chi phí chia số chuyển đổi.",
    benchmark: { value: 66.69, compare: false, label: "Tham khảo thị trường Mỹ: 66,69 USD (mọi ngành); 26,84 USD (Arts & Entertainment)", ...WS_GOOGLE } },

  // ---------- Meta ----------
  { id: "fb_ctr_traffic", group: "meta", name: "CTR chiến dịch traffic", unit: "pct", better: "up", highlight: true,
    def: "Lượt nhấp liên kết chia lượt hiển thị, chiến dịch mục tiêu lưu lượng truy cập.",
    benchmark: { value: 1.93, compare: true, label: "Trung bình mọi ngành 1,93%; Arts & Entertainment 2,71%", ...WS_META } },
  { id: "fb_ctr_lead", group: "meta", name: "CTR chiến dịch lead", unit: "pct", better: "up",
    def: "Lượt nhấp chia lượt hiển thị, chiến dịch mục tiêu khách hàng tiềm năng.",
    benchmark: { value: 2.70, compare: true, label: "Trung bình mọi ngành 2,70%", ...WS_META } },
  { id: "fb_cvr_lead", group: "meta", name: "Tỷ lệ chuyển đổi chiến dịch lead", unit: "pct", better: "up",
    def: "Lead chia lượt nhấp.",
    benchmark: { value: 8.54, compare: true, label: "Trung bình mọi ngành 8,54%; Arts & Entertainment 15,31%", ...WS_META } },
  { id: "fb_cpc", group: "meta", name: "CPC chiến dịch traffic (VND)", unit: "vnd", better: "down",
    def: "Chi phí chia lượt nhấp liên kết.",
    benchmark: { value: 0.60, compare: false, label: "Tham khảo thị trường Mỹ: 0,60 USD (mọi ngành); 0,34 USD (Arts & Entertainment)", ...WS_META } },
  { id: "fb_cpl", group: "meta", name: "Chi phí mỗi lead Meta (VND)", unit: "vnd", better: "down", highlight: true,
    def: "Chi phí chia số lead.",
    benchmark: { value: 27.39, compare: false, label: "Tham khảo thị trường Mỹ: 27,39 USD (mọi ngành); 14,59 USD (Arts & Entertainment)", ...WS_META } },

  // ---------- Tự nhiên ----------
  { id: "og_fb_views", group: "organic", name: "Lượt xem tự nhiên Fanpage", unit: "count", better: "up",
    def: "Số lần nội dung Fanpage được xem không qua quảng cáo (Meta: page_media_view, tách is_from_ads). Từ 15/11/2025 Meta thay impressions bằng views.", docUrl: META_V25, benchmark: null },
  { id: "og_fb_paid_views", group: "organic", name: "Lượt xem Fanpage qua quảng cáo", unit: "count", better: null,
    def: "Số lần nội dung Fanpage được xem qua quảng cáo (page_media_view, phần is_from_ads). Dùng để thấy tỷ lệ trả phí và tự nhiên ngay trong Fanpage.", docUrl: META_V25, benchmark: null },
  { id: "og_fb_engagements", group: "organic", name: "Tương tác bài đăng Fanpage", unit: "count", better: "up",
    def: "Cảm xúc, bình luận, chia sẻ và các tương tác khác với bài đăng (page_post_engagements). Meta không tách phần đến từ quảng cáo.", docUrl: META_INS, benchmark: null },
  { id: "og_fb_follows", group: "organic", name: "Lượt theo dõi mới Fanpage", unit: "count", better: "up",
    def: "Số người mới theo dõi Fanpage trong kỳ (page_daily_follows_unique, Meta ghi là số ước tính).", docUrl: META_INS, benchmark: null },
  { id: "og_tt_views", group: "organic", name: "Lượt xem tự nhiên TikTok", unit: "count", better: "up",
    def: "Lượt xem video trên kênh TikTok không qua quảng cáo. Hiện nhập tay hoặc qua MCP (lấy trong TikTok Studio).", benchmark: null },

  // ---------- Email ----------
  { id: "em_delivered", group: "email", name: "Email gửi thành công", unit: "count", better: null,
    def: "Số email đến được hộp thư người nhận (Mailgun: Delivered count). Là mẫu số của tỷ lệ mở, nhấp, hủy.", benchmark: null },
  { id: "em_opens_unique", group: "email", name: "Người mở email", unit: "count", better: "up",
    def: "Số lượt mở không trùng (Mailgun: Unique opened count, cộng theo ngày).", benchmark: null },
  { id: "em_clicks_unique", group: "email", name: "Người nhấp email", unit: "count", better: "up",
    def: "Số lượt nhấp không trùng (Mailgun: Unique clicked count, cộng theo ngày).", benchmark: null },
  { id: "em_open", group: "email", name: "Tỷ lệ mở", unit: "pct", better: "up",
    def: "Người mở (không trùng) chia email gửi thành công. Mailgun: unique_opened_count / delivered_count. Bị thổi phồng bởi Apple Mail Privacy Protection, nên xem kèm tỷ lệ nhấp.",
    benchmark: { value: 35.63, compare: true, label: "Mọi ngành 35,63%; Business + Finance 31,35%", ...MAILCHIMP } },
  { id: "em_click", group: "email", name: "Tỷ lệ nhấp", unit: "pct", better: "up", highlight: true,
    def: "Người nhấp (không trùng) chia email gửi thành công. Mailgun: unique_clicked_count / delivered_count.",
    benchmark: { value: 2.62, compare: true, label: "Mọi ngành 2,62%; Business + Finance 2,78%", ...MAILCHIMP } },
  { id: "em_unsub", group: "email", name: "Tỷ lệ hủy đăng ký", unit: "pct", better: "down",
    def: "Người hủy nhận tin chia email gửi thành công. Mailgun: unsubscribed_count / delivered_count.",
    benchmark: { value: 0.22, compare: true, label: "Mọi ngành 0,22%; Business + Finance 0,15%", ...MAILCHIMP } },

  // ---------- Sự kiện ----------
  { id: "ev_registrations", group: "event", name: "Lượt đăng ký tham quan trước", unit: "count", better: "up", highlight: true,
    def: "Tổng phiếu đăng ký về Monday trong kỳ (mọi nguồn).", benchmark: null },
  { id: "ev_leads_tracked", group: "event", name: "Tỷ lệ lead có nguồn UTM", unit: "pct", better: "up",
    def: "Phiếu có đủ utm_source và utm_medium chia tổng phiếu. Thấp nghĩa là link chưa gắn UTM hoặc form chưa bật tag.", benchmark: null },
  { id: "ev_showup", group: "event", name: "Tỷ lệ đến thực tế", unit: "pct", better: "up", highlight: true,
    def: "Khách đã đăng ký và check-in tại sự kiện chia tổng đăng ký. Chưa tìm được benchmark công khai đáng tin nên chỉ so với kỳ trước.", benchmark: null },
  { id: "ev_cost_per_reg", group: "event", name: "Chi phí mỗi đăng ký (VND)", unit: "vnd", better: "down",
    def: "Tổng chi quảng cáo chia tổng đăng ký trong kỳ.", benchmark: null },
];
