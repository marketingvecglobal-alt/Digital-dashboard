# VEC KPI dashboard

Dashboard chỉ số nổi bật cho báo cáo digital của Phòng Marketing VEC. Chạy trên Cloudflare Workers, có mật khẩu, số thực tế cập nhật trực tiếp (nhập tay ở trang `/edit` hoặc để Apps Script tự đẩy).

## Cấu trúc

| File | Việc |
|---|---|
| `src/kpis.js` | Danh mục 21 chỉ số: định nghĩa, benchmark, nguồn. Sửa chỉ số ở đây. |
| `src/index.js` | Worker: kiểm mật khẩu, lưu số vào KV theo dự án, API, lịch đồng bộ. |
| `src/google.js` | Lấy số GA4 và Google Sheets bằng service account. |
| `src/meta.js` | Lấy số Meta Ads qua Marketing API. |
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

## Nguồn dữ liệu: dashboard tự lấy thẳng, mỗi giờ (phút 5)

| Nguồn | Chỉ số | Cách lấy |
|---|---|---|
| GA4 (property `GA4_PROPERTY_ID`, mặc định 513619092) | Người dùng, phiên tương tác, tỷ lệ tương tác, key events, tỷ lệ key event | GA4 Data API `runReport` bằng service account |
| File "VEC_MKT_Dashboard Quảng cáo" (`ADS_SHEET_ID`) | Đã chi, ngân sách, hiển thị, nhấp; CTR và CPC Facebook Traffic; CPC Google Search; CPL Facebook Leadform | Google Sheets API, đọc tab "Theo ngày" và "Hạng mục" |
| Meta Marketing API (`META_AD_ACCOUNTS`) | CTR, CPC chiến dịch traffic; CTR, tỷ lệ chuyển đổi, CPL chiến dịch lead | Insights API cấp campaign, theo tháng. Ghi đè số Facebook tính từ file DVQC |
| Nhập tay ở `/edit` | Email, đăng ký, tỷ lệ đến, CTR Google | – |

Số được tách theo dự án: ALL, VEC (gồm "Khác", CD1, FIREBEAT), VIIF, GEEC, VIEW, GHW. Với Meta, chiến dịch có chữ viif / geec / view / ghw trong tên thì vào dự án đó, còn lại vào VEC. GA4 riêng từng dự án: đặt `GA4_MAP`, ví dụ `{"GEEC":"513619092|globalenergyvietnam.com"}`.

Nút "Đồng bộ ngay" trên dashboard (hoặc `POST /sync?months=12`) lấy lại 12 tháng.

### Kết nối Google (một lần)
1. Google Cloud Console: tạo project, bật **Google Analytics Data API** và **Google Sheets API**.
2. IAM > Service accounts: tạo service account, tạo khoá dạng JSON và tải về.
3. GA4 > Quản trị > Quản lý quyền truy cập property: thêm email service account, vai trò **Người xem**.
4. Mở file "VEC_MKT_Dashboard Quảng cáo" > Chia sẻ: thêm email service account, quyền **Người xem**.
5. Cloudflare > Workers > vec-kpi-dashboard > Settings > Variables and Secrets > Add, loại **Secret**, tên `GOOGLE_SA_KEY`, dán toàn bộ nội dung file JSON.

### Kết nối Meta (một lần)
1. Business Manager > Người dùng hệ thống: tạo system user, gán các tài khoản quảng cáo (quyền xem hiệu quả), tạo token có quyền `ads_read`.
2. Cloudflare: thêm Secret `META_TOKEN`.
3. Ghi id các tài khoản quảng cáo vào `META_AD_ACCOUNTS` trong `wrangler.toml` (hoặc Variables ở Cloudflare).

Nếu quảng cáo chạy trên tài khoản của đơn vị DVQC, đơn vị đó phải chia sẻ tài khoản quảng cáo sang Business Manager của VEC thì mới đọc được.

`apps-script/DayKPI.gs` là cách cũ (Apps Script đẩy số), chỉ dùng khi không tạo được service account.

## Nguồn benchmark (kiểm 18/12/2026)

| Nguồn | Link | Kỳ dữ liệu | Ghi chú |
|---|---|---|---|
| WordStream by LocaliQ, Google Ads Benchmarks 2026 | https://www.wordstream.com/blog/google-ads-benchmarks-2026 | 01/04/2025–31/03/2026, 13.474 chiến dịch search tại Mỹ | Giá trị là trung vị. Trang ghi CTR ngành Travel 9,82% ở chữ nhưng 9,32% ở bảng (không dùng ngành này) |
| WordStream by LocaliQ, Facebook Ads Benchmarks 2026 (PDF) | https://www.wordstream.com/wp-content/uploads/2026/09/ws-guide-facebook-ads-benchmarks-2026.pdf | 01/04/2025–30/06/2026 | Cỡ mẫu ghi 1.892 ở phần phương pháp nhưng "almost 1,800" ở phần mở đầu. Search Engine Land đưa lại cùng số |
| Mailchimp, Email Marketing Benchmarks | https://mailchimp.com/resources/email-marketing-benchmarks/ | Dữ liệu tới 12/2023 | Số cũ, tỷ lệ mở bị ảnh hưởng bởi Apple MPP. Không có ngành Sự kiện |
| Google Analytics Help, Dimensions and metrics | https://support.google.com/analytics/answer/12195621 | – | Định nghĩa phiên tương tác, tỷ lệ tương tác, bounce rate |
| Google Analytics Help, About key events | https://support.google.com/analytics/answer/9267568 | – | Định nghĩa key event |

Chưa tìm được benchmark công khai đáng tin cho tỷ lệ đến thực tế (đăng ký so với check-in) của triển lãm, nên dashboard chỉ so chỉ số này với kỳ trước.

## MCP: cập nhật số qua Claude hoặc công cụ khác

Worker có MCP server (Streamable HTTP) tại `https://vec-kpi-dashboard.marketingvec-global.workers.dev/mcp`.
Xác thực bằng header `Authorization: Bearer <MCP_TOKEN>` (secret `MCP_TOKEN` trên Cloudflare, khác mật khẩu xem và INGEST_TOKEN).

Công cụ: `list_kpis`, `get_data`, `update_data`, `delete_data`, `update_targets`, `get_targets`, `sync_now`, `sync_status`.

## Mục tiêu theo dự án

Lưu trong KV `targets` = {"YYYY-MM": {"VIIF": {mã chỉ số: số}}}. Nhập ở cột Mục tiêu trang /edit (field `t_<mã>`), qua JSON `targets` của POST /api/actuals, hoặc MCP `update_targets`. % hoàn thành = thực tế / mục tiêu; chỉ số chi phí (better: down) = mục tiêu / thực tế. Số nhập qua MCP ghi nguồn `mcp`.

Thêm vào Claude (theo https://claude.com/docs/connectors/custom/remote-mcp):
Settings > Connectors > Add custom connector > dán URL trên > chọn API key (hoặc Request headers) > gửi trong header `Authorization` dạng `Bearer <MCP_TOKEN>`.

Đổi khoá: `npx wrangler secret put MCP_TOKEN`, rồi sửa lại trong connector.


## Logo, favicon và SEO

- Logo và icon cắt từ logo gốc VEC (bản màu nền sáng, bỏ dòng tagline, đúng bản "biểu tượng + VEC" trong Brand Guideline trang 10). Không vẽ lại, không đổi màu, giữ tỷ lệ.
- Tệp ở `public/`, Worker trả công khai qua `src/static.js` (không cần mật khẩu, không có số liệu): favicon.ico, favicon-32.png, apple-touch-icon.png, icon-192/512.png, logo-vec.png, og.png (ảnh xem trước khi gửi link), site.webmanifest, robots.txt.
- Dashboard là trang nội bộ: mọi trang có `noindex,nofollow`, trang khi chưa nhập mật khẩu cũng gửi `X-Robots-Tag: noindex`. Trang này có thẻ Open Graph để gửi link qua Zalo, Messenger, Slack vẫn hiện tên, mô tả và ảnh.

## Trả phí + Tự nhiên (trang /mix)

Gộp số quảng cáo và số tự nhiên của cùng kỳ, cùng dự án:

- **Lượt xem:** trả phí = `ads_impressions` (lượt hiển thị quảng cáo mọi kênh); tự nhiên = `og_fb_views` (Fanpage không qua quảng cáo) + `og_tt_views` (TikTok). Không cộng `og_fb_paid_views` vào trả phí để tránh đếm hai lần.
- **Phiên website:** tách theo nhóm kênh mặc định GA4 (`sessionDefaultChannelGroup`): trả phí = Paid Search/Social/Video/Shopping/Other, Display, Cross-network; tự nhiên = Organic Search/Social/Video/Shopping; còn lại là Khác. Định nghĩa kênh: https://support.google.com/analytics/answer/9756891

### Kết nối số tự nhiên

1. **GA4 (phiên theo kênh):** không cần thêm gì ngoài `GOOGLE_SA_KEY` (service account có quyền Người xem trên property GA4). Lần đồng bộ sau sẽ có `ga_sessions`, `ga_sess_paid`, `ga_sess_organic`.
2. **Fanpage Facebook:**
   - Trong Meta Business Suite, cấp cho system user (hoặc người tạo token) quyền xem số liệu trên Fanpage.
   - Tạo token có quyền `read_insights` và `pages_read_engagement`, lưu bằng `npx wrangler secret put META_PAGE_TOKEN` (hoặc dùng chung `META_TOKEN` nếu token đó đã có các quyền này).
   - Đặt biến `META_PAGES` trong wrangler.toml, dạng `pageId:VEC,pageId:GEEC` (id số của Fanpage, gắn với dự án), rồi deploy.
   - Chỉ số dùng (Graph API v25+): `page_media_view` tách `is_from_ads`, `page_post_engagements`, `page_daily_follows_unique`. Meta đã bỏ impressions từ 15/11/2025 và bỏ các chỉ số reach cũ tháng 6/2026: https://developers.facebook.com/blog/post/2026/02/18/introducing-graph-api-v25-and-marketing-api-v25
3. **TikTok:** chưa có kết nối tự động. Lấy lượt xem tự nhiên trong TikTok Studio, nhập ở trang Cập nhật số hoặc qua MCP (`og_tt_views`).
4. **Bất kỳ nguồn nào khác:** nhập qua MCP (`update_data`), trang Cập nhật số, hoặc POST /api/actuals với INGEST_TOKEN.

## Email (Mailgun)

Worker lấy số email từ Mailgun Analytics API (`POST /v1/analytics/metrics`) mỗi giờ cùng các nguồn khác, không cần webhook.

1. Trong Mailgun: tạo API key (Settings > API Security). Lưu bằng `npx wrangler secret put MAILGUN_API_KEY`.
2. Trong wrangler.toml: `MAILGUN_DOMAINS = "tênmiền:VEC,tênmiền:GEEC"` để tách theo dự án (để trống thì lấy tổng vào "Tất cả"); `MAILGUN_REGION = "eu"` nếu tài khoản ở vùng EU. Deploy lại.
3. Bấm Đồng bộ trên dashboard. Tỷ lệ mở, nhấp, hủy tính từ số đếm: `unique_opened_count`, `unique_clicked_count`, `unsubscribed_count` chia `delivered_count`.

Tài liệu: https://documentation.mailgun.com/docs/mailgun/api-reference/send/mailgun/metrics/post-v1-analytics-metrics và https://documentation.mailgun.com/docs/mailgun/user-manual/reporting/metric-definitions

Vì sao không dùng webhook: webhook chỉ đếm sự kiện từ lúc nối trở đi, cần một địa chỉ công khai nhận dữ liệu và dễ đếm trùng khi Mailgun gửi lại. API thống kê lấy được cả các tháng trước và khớp số trong giao diện Mailgun.

## Đánh giá chiến dịch và quảng cáo (trang /campaigns, /ads)

Menu trái là tab dọc: Tổng quan, Trả phí + Tự nhiên, Chiến dịch, Quảng cáo, Cập nhật số. Dự án chọn ở thanh trên.

- **Chiến dịch**: mỗi hạng mục trong Báo cáo nghiệm thu (CD1 Traffic, Leadform, Reach, TikTok, FIREBEAT, GEEC, VIIF) một dòng: chi, kết quả so với số lượng kế hoạch, đơn giá so với đơn giá kế hoạch, CTR so với benchmark, phân bố gợi ý của các quảng cáo, gợi ý cho cả chiến dịch.
- **Quảng cáo**: tab dọc theo chiến dịch, lọc theo gợi ý. Mỗi quảng cáo (theo nhóm quảng cáo, tách tệp Lookalike) có gợi ý Tiếp tục, Theo dõi thêm, Sửa nội dung, Chỉnh giá thầu và ngân sách, Đổi tệp đối tượng, Dừng hoặc Đã ngừng chạy, kèm lý do.
- Quy tắc và nguồn: nút "Cách gợi ý" trên trang, mã ở `RULES` trong `src/review.js`. Ngưỡng ghi "quy ước nội bộ" chỉnh được.

Nạp số: chép tab Data FB | Raw vào `data/<kỳ>-fb.tsv`, TikTok vào `data/<kỳ>-tiktok.tsv`, số nghiệm thu và đơn giá kế hoạch vào `data/<kỳ>-lines.json`, rồi
`python3 tools/build_ads.py data/dvqc-2026-12` (script dừng nếu số nhấp, lead, CPM lệch với nghiệm thu hoặc tỷ giá lệch giữa các hạng mục). Đưa kết quả lên bằng công cụ MCP `update_ads` hoặc `wrangler kv key put ads`.
Tiền VND = chi USD × tỷ giá suy ra từ Báo cáo nghiệm thu (T12/2026: 27.000, khớp mọi hạng mục).
