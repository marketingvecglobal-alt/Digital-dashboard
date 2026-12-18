# VEC KPI dashboard

Dashboard chỉ số nổi bật cho báo cáo digital của Phòng Marketing VEC. Chạy trên Cloudflare Workers, có mật khẩu, số thực tế cập nhật trực tiếp (nhập tay ở trang `/edit` hoặc để Apps Script tự đẩy).

## Cấu trúc

| File | Việc |
|---|---|
| `src/kpis.js` | Danh mục 21 chỉ số: định nghĩa, benchmark, nguồn. Sửa chỉ số ở đây. |
| `src/index.js` | Worker: kiểm mật khẩu, lưu số vào KV, API. |
| `src/ui.js` | Giao diện: sidebar, thẻ KPI, vòng tròn tình trạng, cột so benchmark, xu hướng, bảng chi tiết, trang nhập số. |
| `apps-script/DayKPI.gs` | Apps Script cài trong file "VEC_MKT_Dashboard Quảng cáo": lấy GA4 (property 513619092), Facebook Traffic từ tab Theo ngày, Google Search và Facebook Leadform từ tab Hạng mục, đẩy lên dashboard mỗi giờ. |
| `wrangler.toml` | Cấu hình Worker và KV `KPI_DATA`. |

## Địa chỉ

https://vec-kpi-dashboard.marketingvec-global.workers.dev (deploy lần đầu 18/12/2026, tài khoản Cloudflare của Phòng Marketing VEC).

## Bảo mật

- Xem dashboard: Basic Auth, tên đăng nhập gõ gì cũng được, mật khẩu là secret `DASH_PASSWORD`.
- Máy đẩy số: `POST /api/actuals` với header `Authorization: Bearer <INGEST_TOKEN>`. Token này chỉ ghi được số, không xem được dashboard.
- Hai secret đặt bằng `npx wrangler secret put`, không nằm trong mã nguồn.

## Triển khai

```bash
npm install
npx wrangler login            # hoặc đặt CLOUDFLARE_API_TOKEN (quyền Workers Scripts: Edit, Workers KV Storage: Edit)
npx wrangler secret put DASH_PASSWORD
npx wrangler secret put INGEST_TOKEN
npx wrangler deploy
```

Chạy thử trên máy: tạo file `.dev.vars` có `DASH_PASSWORD=...` và `INGEST_TOKEN=...`, rồi `npm run dev`.

## API

```
GET  /api/actuals   (mật khẩu)  toàn bộ số các kỳ, JSON
GET  /api/kpis      (mật khẩu)  danh mục chỉ số và benchmark
POST /api/actuals   (mật khẩu hoặc Bearer token)
     {"period":"2026-11","values":{"gg_ctr":7.2,"fb_cpl":180000}}
```

Phần trăm gửi dạng số phần trăm (7,2 nghĩa là 7,2%). Tiền gửi VND. Chỉ số không gửi thì giữ số cũ của kỳ đó.

## Nguồn dữ liệu nối vào dashboard

| Nguồn | Chỉ số | Cách nối | Tự động? | Cần chuẩn bị |
|---|---|---|---|---|
| GA4 | Người dùng, phiên tương tác, tỷ lệ tương tác, key events, tỷ lệ key event | Apps Script, dịch vụ nâng cao Analytics Data ([tài liệu](https://developers.google.com/apps-script/advanced/analyticsdata)) | Có, theo trigger | Quyền xem property GA4, mã property. Đã có mẫu `DayKPI.gs` |
| File DVQC qua file tổng quảng cáo | CTR, CPC, CPL Google và Meta | Apps Script dashboard quảng cáo hiện có đọc file DVQC, thêm vài dòng đẩy số sang `/api/actuals` | Có | Thống nhất cột số trong mẫu DVQC |
| Meta Ads trực tiếp | Lượt hiển thị, nhấp, chi phí theo tài khoản, chiến dịch, nhóm, quảng cáo | Insights API, cần quyền `ads_read` và access token ([tài liệu](https://developers.facebook.com/docs/marketing-api/insights)) | Có | App Meta, system user token. Chỉ cần nếu không dùng số DVQC |
| Google Ads trực tiếp | CTR, CPC, chuyển đổi | Google Ads API, cần developer token; mức Explorer được 2.880 thao tác mỗi ngày trên tài khoản thật ([tài liệu](https://developers.google.com/google-ads/api/docs/access-levels)) | Có | Đăng ký developer token. Chỉ cần nếu không dùng số DVQC |
| Monday (form đăng ký) | Lượt đăng ký, tỷ lệ lead có UTM, tỷ lệ đến | Monday API hoặc xuất bảng | Có thể | Form tag UTM đã bật (xem UTM builder) |
| Nền tảng gửi EDM | Tỷ lệ mở, nhấp, hủy | Xuất báo cáo, nhập tay ở `/edit` | Không | Biết nền tảng EDM đang dùng |

Không nên dùng "Publish to the web" của Google Sheets để cấp số cho dashboard: file công khai cho bất kỳ ai có link, Google cũng cảnh báo cẩn thận với dữ liệu nhạy cảm ([tài liệu](https://support.google.com/docs/answer/183965)).

## Nguồn benchmark (kiểm 18/12/2026)

| Nguồn | Link | Kỳ dữ liệu | Ghi chú |
|---|---|---|---|
| WordStream by LocaliQ, Google Ads Benchmarks 2026 | https://www.wordstream.com/blog/google-ads-benchmarks-2026 | 01/04/2025–31/03/2026, 13.474 chiến dịch search tại Mỹ | Giá trị là trung vị. Trang ghi CTR ngành Travel 9,82% ở chữ nhưng 9,32% ở bảng (không dùng ngành này) |
| WordStream by LocaliQ, Facebook Ads Benchmarks 2026 (PDF) | https://www.wordstream.com/wp-content/uploads/2026/09/ws-guide-facebook-ads-benchmarks-2026.pdf | 01/04/2025–30/06/2026 | Cỡ mẫu ghi 1.892 ở phần phương pháp nhưng "almost 1,800" ở phần mở đầu. Search Engine Land đưa lại cùng số |
| Mailchimp, Email Marketing Benchmarks | https://mailchimp.com/resources/email-marketing-benchmarks/ | Dữ liệu tới 12/2023 | Số cũ, tỷ lệ mở bị ảnh hưởng bởi Apple MPP. Không có ngành Sự kiện |
| Google Analytics Help, Dimensions and metrics | https://support.google.com/analytics/answer/12195621 | – | Định nghĩa phiên tương tác, tỷ lệ tương tác, bounce rate |
| Google Analytics Help, About key events | https://support.google.com/analytics/answer/9267568 | – | Định nghĩa key event |

Chưa tìm được benchmark công khai đáng tin cho tỷ lệ đến thực tế (đăng ký so với check-in) của triển lãm, nên dashboard chỉ so chỉ số này với kỳ trước.
