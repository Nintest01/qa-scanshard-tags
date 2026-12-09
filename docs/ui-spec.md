# UI spec — ScanTag v4 (tab Scan shard)

Tham chiếu demo: `docs/design/demo-c/index.html` (đã chốt 2026-12-09). Demo không phải code sản phẩm.

## 1. Hướng đã chọn
Demo C: **Scope · Check · Refine**. Ghép từ demo A (thanh bậc Refine, báo cáo dạng bảng) và demo B (scan một lần; chọn State từ giá trị có thật trong kết quả).
**Toàn bộ chữ trên giao diện và báo cáo PNG bằng tiếng Anh, không dùng tiếng Việt.** [ĐÃ XÁC NHẬN]
Tab **Verify shards** giữ nguyên v3.7, kể cả giao diện.

## 2. Màn hình (popup 420px)
| Màn hình | Thành phần | Trạng thái rỗng / lỗi |
|---|---|---|
| **Start** | Tabs `Scan shard` / `Verify shards` · `Env link (blank = current tab)` · `Scan scope`: segmented `All shards` / `Specific shards` · khi Specific: textarea `Shard names (comma / newline)` · nút `Scan` (full width) · dòng `Save to: … · Pick folder…` | Specific mà ô tên trống → không scan, focus ô |
| **Scanning** | Khung tiến trình `Scanning (background)…`, `done/total`, thanh %, ghi chú `You can close the popup; progress is kept.` | — |
| **Error** | Khung lỗi `Scan failed` + lý do (vd `Not logged in — sign in to the env, then scan again.`), nút `‹ Back` | — |
| **Result** | Dòng đầu `env · all shards / specific shards · scan hh:mm` + `Rescan` · `Change scope` · thanh bậc (crumbs) · danh sách check · `+ Add check (has tag / NOT has tag / State)` · dòng `X/N shards match · showing K` + tick `matches only`, `show tags` · bảng · chân: `Refine within N ›`, `Save PNG`, `Capture evidence` | Bảng rỗng: `No shard matches.` + gợi ý bỏ check / bỏ tick. Shard không tồn tại: dòng xám `not found in env` |
| **Add check** (khung trong Result) | 4 nút loại: `Has all tags` · `Has any tag` · `Does NOT have tag` · `State is` · ô tag (Enter = Add) hoặc dropdown State `open (10)` · `Add` · `Cancel` | Ô tag trống → không thêm, focus |
| **Capture** (khung trong Result) | `Capture K shown shard(s) → <folder>` · `Start` · `Pick shards…` | Nút bị tắt khi không có shard đang hiện |

## 3. Luồng
Start → Scan → Scanning → Result (hoặc Error → Back → Start).
Trong Result: Add check (lặp) · `Refine within N ›` thêm một bậc (N shard khớp thành scope mới) · bấm bậc cũ trên crumbs để quay lại (xoá các bậc sau) · `Change scope` → Start · `Rescan` giữ các bậc và check.
Đóng/mở popup: quay lại đúng Result, giữ bậc, check, tick.

### Quy tắc hiển thị
- Crumbs: bậc 0 `All · 14` hoặc `3 specific shards`; bậc sau `<check của bậc trước> · N`.
- Check: `✓/✗ <label>  X/N shards  ×`. Label: `has a and b`, `has a or b`, `NOT has a, b`, `State = open`.
- `matches only` mặc định **bật** chỉ ở bậc 0 của scope All; còn lại mặc định tắt.
- Bảng: cột `Shard` (mono, đậm) · `State` (badge) · `Tags` (số) · một cột ✓/✗ cho mỗi check (tiêu đề = tag, `¬tag` cho NOT, `a|b` cho ANY, giá trị State cho State) · khi `show tags`: hàng tag xuống dòng dưới tên shard. Shard không khớp mọi check: mờ 55%.
- Tag trong check (has) viền xanh; tag của check NOT còn trên shard viền đỏ.

## 4. Báo cáo PNG
Rộng 1000px, vẽ canvas scale 2 (như hiện tại).
1. Tiêu đề `Shard Tag Report · <env>`.
2. Dòng meta mono: `<date> · all shards (N) | N specific shards · EXACT · ScanTag`.
3. Nếu đang ở bậc ≥1: `Scope: shards that <check các bậc trước> (N)`.
4. `Checks:` mỗi check một dòng `• <label>: X/N shards`; nếu `matches only` bật: `Matching shards only (K).`
5. Bảng giống popup: `Shard | State | Tags | <cột check> | Shard Tags` (cột cuối chỉ khi `show tags`). Shard không tồn tại: một dòng xám `not found in env`.
6. Chân: `green = tag in a check · red = "must NOT have" tag still on the shard`.
Chỉ in đúng các shard đang hiện trên popup. Tên file giữ quy tắc v3.7: `<env>_<tag1>+<tag2>.png` (không có tag → `<env>_tags.png`).

## 5. Hệ thống thiết kế (giữ của v3.7)
- Màu: ink `#1c2230`, muted `#5b6577`, line `#dfe3ea`, accent `#2f4a7a`, ok `#0f8a4d` / nền `#e7f6ee`, bad `#c0392b` / nền `#fdece9`, warn `#b5451b` / nền `#fcefe8`, header bảng `#f0f2f5`, chip `#eef0f4`.
- State badge: `open` xanh, `closed` xám, `maintenance` cam; giá trị khác: xám.
- Chữ: system-ui 13–14px; tên shard, tag, số: `ui-monospace` 11–13px; nhãn phụ 12px.
- Khoảng cách: popup padding 12×14px; khoảng giữa khối 8–10px; bo góc 6px (chip 10–12px).
- Nút: primary nền accent chữ trắng; thường viền line; nhỏ 12px.

## 6. Dễ đọc
- Chữ nhỏ nhất 11px (chỉ tag/badge); chữ thường ≥12px.
- ✓/✗ luôn kèm màu **và** ký hiệu (không chỉ dựa vào màu).
- Mọi nút bấm được bằng bàn phím; Enter trong ô tag = Add.
- Tôn trọng `prefers-reduced-motion` (thanh tiến trình không chuyển động).

## 7. Không làm
- Không tiếng Việt trên UI/PNG. Không thư viện UI, không font tải từ mạng.
- Không đổi giao diện tab Verify. Không thêm màn hình cài đặt.
- Không animation ngoài thanh tiến trình.

## 8. Asset
Không có asset mới. Icon giữ `icons/icon128.png`.
