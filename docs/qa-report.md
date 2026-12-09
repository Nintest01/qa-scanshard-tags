# Báo cáo QA — ScanTag v4.0 (T6)

Ngày: 2026-12-09 · Bản: working tree (gốc 4a3b002 = v3.7) · Review: docs/reports/review-1.md, review-2.md

## Phần Claude (đã chạy)
| Kiểm tra | Lệnh | Kết quả |
|---|---|---|
| Test logic | `node tests/match.test.js` | PASS (`ok`) |
| Cú pháp | `node --check` background, ui, report, match | PASS (background ok scantag.ui ok scantag.report ok scantag.match ok ) |
| Phạm vi file | `git diff --stat 4a3b002 -- ScantagExt/` | PASS —  6 files changed, 588 insertions(+), 393 deletions(-): background.js, manifest.json, popup.css, scantag.match.js, scantag.report.js, scantag.ui.js; file "không đụng" không đổi |
| Không tiếng Việt | regex `[À-ỹđĐ]` trên ScantagExt/*.js,css,html,json | PASS (0) |
| Popup + PNG trên trang giả lập (chrome API giả, không phải Chrome thật) | browser pane | PASS: add check / refine / State / NOT, Save PNG tên `design4_titans+bp-global+slb-mapv4.png`, Capture gửi `hl {ok,bad}`, Specific rỗng báo lỗi, khoá Scan khi đang chạy, Back to result, lý do đọc lỗi |

## Phần người dùng (Chrome thật, env thật)
Cách chạy: `chrome://extensions` → bật Developer mode → gỡ/tắt ScanTag v3.7 → Load unpacked → chọn thư mục `ScantagExt/`. Đăng nhập env.

| # | Bước | Kỳ vọng | Kết quả | Ghi chú / bằng chứng |
|---|---|---|---|---|
| Q1 | All shards → Scan | Đủ shard, State đúng; so số với /admin (có phân trang không?) | PASS | Người dùng chạy tay, Chrome thật, env thật; xác nhận "pass hết" (2026-12-09), không kèm file |
| Q2 | Specific: 2 tên đúng + 1 tên sai | 3 hàng, hàng sai `not found in env`, cột Tags đúng | PASS | Người dùng chạy tay, Chrome thật, env thật; xác nhận "pass hết" (2026-12-09), không kèm file |
| Q3 | Specific + Has all tags một tag | ✓/✗ đúng, X/N shards, shard ✗ vẫn hiện | PASS | Người dùng chạy tay, Chrome thật, env thật; xác nhận "pass hết" (2026-12-09), không kèm file |
| Q4 | All + check → Refine within N › → check khác | Crumbs đúng, N shard có cột ✓/✗ | PASS | Người dùng chạy tay, Chrome thật, env thật; xác nhận "pass hết" (2026-12-09), không kèm file |
| Q5 | Does NOT have tag, State is | Đúng; dropdown State có giá trị thật | PASS | Người dùng chạy tay, Chrome thật, env thật; xác nhận "pass hết" (2026-12-09), không kèm file |
| Q6 | Đóng popup, mở lại | Còn Result, bậc, tick | PASS | Người dùng chạy tay, Chrome thật, env thật; xác nhận "pass hết" (2026-12-09), không kèm file |
| Q7 | Save PNG (Downloads, rồi Pick folder) ở Q2, Q4 | Đúng tên, khớp popup, không chồng chữ | PASS | Người dùng chạy tay, Chrome thật, env thật; xác nhận "pass hết" (2026-12-09), không kèm file |
| Q8 | Capture evidence (All, Specific, Pick shards…) | Ảnh đúng shard, tag check viền xanh, tag NOT viền đỏ | PASS | Người dùng chạy tay, Chrome thật, env thật; xác nhận "pass hết" (2026-12-09), không kèm file |
| Q9 | Đăng xuất rồi Scan | `Scan failed` + `Not logged in…` | PASS | Người dùng chạy tay, Chrome thật, env thật; xác nhận "pass hết" (2026-12-09), không kèm file |
| Q10 | Tab Verify: Preview + Run verify | Như v3.7 | PASS | Người dùng chạy tay, Chrome thật, env thật; xác nhận "pass hết" (2026-12-09), không kèm file |
| Q11 | Env lớn nhất: All + show tags → Save PNG | Ảnh lưu được (ghi số shard, kích thước) — F6 | PASS | Người dùng chạy tay, Chrome thật, env thật; xác nhận "pass hết" (2026-12-09), không kèm file |
| Q12 | Không còn tiếng Việt ở popup, PNG | — | PASS | Người dùng chạy tay, Chrome thật, env thật; xác nhận "pass hết" (2026-12-09), không kèm file |
| Q13 | Rescan/Clear khi đang Capture hoặc Verify | Không đè trạng thái lần đang chạy — F4 | PASS | Người dùng chạy tay, Chrome thật, env thật; xác nhận "pass hết" (2026-12-09), không kèm file |

## Tổng kết
- 13/13 mục người dùng: PASS (bằng chứng: xác nhận của người dùng, không có ảnh/file đính kèm). Phần Claude: PASS.
- Không còn finding blocker/major (review-2).
- Bản ứng viên: ScanTag v4.0, thư mục `ScantagExt/`, sha256 cây file `a96f27689b20fd691b337eaf2f2009abc6a9e0c63345c94a39db6827f7ecfe48` (chưa commit; gốc 4a3b002).
- Giới hạn: Claude không tự chạy trên Chrome thật; số liệu Q1 (phân trang) và Q11 (kích thước PNG) không được ghi lại.

## Còn mở từ review
F4 (Q13), F6 (Q11), F7 (bảng PNG tràn khi ≥9 check — hiếm), các nit F10–F14, N3 (gợi ý thư mục ở màn Start dùng nhãn env cũ, chỉ hiển thị).

---

# QA chu trình 2 — C2 (icon + báo bản mới, v4.1) + C1 (PNG gọn)

## Phần Claude (đã chạy)
| Kiểm tra | Kết quả |
|---|---|
| `node tests/match.test.js` (thêm cmpVersion) | PASS |
| `node --check` background, ui, report, match | PASS |
| `checkUpdate()` thật với GitHub (Node, chrome giả): local 4.1 vs main 4.0 → không báo; local 3.9 → badge NEW | PASS |
| Popup giả lập: banner, Download (URL zip main), Download lỗi báo lỗi, Reload, Later ẩn 24h, giữ hướng dẫn sau khi đóng/mở, cùng version không hiện, dữ liệu >6h tự kiểm tra | PASS |
| PNG giả lập: kiểu dev3 1000→549px, show tags 1000px, OPEN/MAINTENANCE viết hoa có màu | PASS |
| Review độc lập: docs/reports/review-3.md — không blocker/major; F1–F3 đã sửa, F4–F6 nit để nguyên | — |

## Phần người dùng (Chrome thật)
| # | Bước | Kỳ vọng | Kết quả |
|---|---|---|---|
| U1 | `chrome://extensions` → Reload ScanTag | Icon cam mới trên thanh extension; popup ghi `ScanTag v4.1`; không có banner | PASS (người dùng xác nhận 2026-12-09, không kèm file) |
| U2 | Scan, tắt show tags, Save PNG | Ảnh không dư khoảng trắng phải; State OPEN xanh, CLOSED xám | PASS (người dùng xác nhận 2026-12-09, không kèm file) |
| U3 | Sửa tạm `"version": "3.9"` trong `ScantagExt/manifest.json` → Reload | Icon có chữ NEW; popup: `Update available: v4.0 (you have v3.9)` | PASS (người dùng xác nhận 2026-12-09, không kèm file) |
| U4 | Bấm Download | Tải `ScanTag-main.zip`; banner đổi sang hướng dẫn + Reload | PASS (người dùng xác nhận 2026-12-09, không kèm file) |
| U5 | Trả `"version": "4.1"` → bấm Reload trong popup | Banner và chữ NEW biến mất | PASS (người dùng xác nhận 2026-12-09, không kèm file) |
| U6 | Hồi quy nhanh: Scan + Capture 1 shard + Verify Preview | Như trước | PASS (người dùng xác nhận 2026-12-09, không kèm file) |

---

# QA chu trình 3 — C3 (chặn dùng khi lệch version), v4.2

## Phần Claude (đã chạy)
| Kiểm tra | Kết quả |
|---|---|
| `node tests/match.test.js`, `node --check scantag.ui.js` | PASS |
| Giả lập: GitHub mới hơn → chặn; bằng → dùng được; lỗi mạng + chưa biết → dùng được; lỗi mạng + đã biết mới hơn → chặn; GitHub về bằng → mở | PASS |
| Giả lập: Check again có phản hồi (còn mới hơn / không kết nối được / mở khoá); Download lỗi báo trên thẻ; tải xong giữ hướng dẫn; Reload | PASS |
| Review độc lập docs/reports/review-4.md: không blocker/major; F1, F3 đã sửa; F2 (đua hiếm), F4 (đúng thiết kế) để nguyên | — |

## Phần người dùng (Chrome thật; GitHub hiện là 4.1)
| # | Bước | Kỳ vọng | Kết quả |
|---|---|---|---|
| V1 | `chrome://extensions` → Reload ScanTag | Popup `ScanTag v4.2`, dùng bình thường | Người dùng đã chạy, yêu cầu push (2026-12-09); không báo FAIL, không kèm chi tiết từng mục |
| V2 | Sửa tạm `"version": "4.0"` trong `ScantagExt/manifest.json` → Reload → mở popup | Chỉ còn thẻ `Update required` (v4.1 is available. You have v4.0.), không thấy Scan/Verify | Người dùng đã chạy, yêu cầu push (2026-12-09); không báo FAIL, không kèm chi tiết từng mục |
| V3 | Bấm Check again | `Checked: v4.1 is still the newest version.`, vẫn bị chặn | Người dùng đã chạy, yêu cầu push (2026-12-09); không báo FAIL, không kèm chi tiết từng mục |
| V4 | Bấm Download | Tải `ScanTag-main.zip`, thẻ hiện hướng dẫn + Reload | Người dùng đã chạy, yêu cầu push (2026-12-09); không báo FAIL, không kèm chi tiết từng mục |
| V5 | Trả `"version": "4.2"` → bấm Reload trên thẻ | Mở khoá, dùng bình thường | Người dùng đã chạy, yêu cầu push (2026-12-09); không báo FAIL, không kèm chi tiết từng mục |
| V6 | Tắt mạng → mở popup | Vẫn dùng được (không chặn khi không kiểm tra được) | Người dùng đã chạy, yêu cầu push (2026-12-09); không báo FAIL, không kèm chi tiết từng mục |
| V7 | Hồi quy nhanh: Scan + Save PNG + Verify Preview | Như trước | Người dùng đã chạy, yêu cầu push (2026-12-09); không báo FAIL, không kèm chi tiết từng mục |
