# Prompt code-T3 — Báo cáo PNG mới

Executor: claude-code · Skill: `vc-ui` (checklist review) · Phụ thuộc: T1 · Nguồn: `docs/plan.md` T3, `docs/ui-spec.md` §4–5

## 1. Bối cảnh và mục tiêu
Báo cáo PNG v3.7 quá to và in cả shard không khớp. v4 in đúng bảng đang hiện trên popup, gọn, 100% tiếng Anh.

## 2. Tech stack
`ScantagExt/scantag.report.js`, canvas 2D trong popup, JS ES5. Dùng `globalThis.__STMatch` (T1) — popup nạp `scantag.match.js` trước file này.

## 3. Dữ liệu
Giữ tên và chữ ký một tham số như plan: `__STReport.renderReportCanvas(data)` → `HTMLCanvasElement`, với `data = { scan, view }` (`scan`, `view` theo `docs/prompts/code-T1.md` mục 3).

## 5. Bố cục (rộng logic 1000px, `SCALE = 2`, lề 56px như hiện tại)
1. Tiêu đề `Shard Tag Report · <env>` — đậm 22px.
2. Meta mono 12.5px màu muted: `<YYYY-MM-DD> · all shards (N) | N specific shards · EXACT · ScanTag`.
3. Nếu bậc hiện tại ≥1: `Scope: shards that <label các check của mọi bậc trước, nối " and "> (<số shard bậc hiện tại>)` — chữ label mono đậm màu accent.
4. Nếu bậc hiện tại có check: dòng `Checks:` rồi mỗi check `• <label>: X/N shards` (N = số shard bậc hiện tại). Nếu `onlyMatch`: `Matching shards only (K).`
5. Bảng — đúng danh sách `visible(scan, view)`:
   - Cột: `Shard` (mono đậm) · `State` (badge màu theo `ui-spec.md` §5) · `Tags` (số, căn giữa) · mỗi check một cột (tiêu đề `head(check)`, ô `✓` xanh / `✗` đỏ) · `Shard Tags` khi `view.showTags`.
   - Ô `Shard Tags`: chip mono 12px, tự xuống dòng trong ô; chiều cao hàng theo số dòng chip. Tag trong `focusTags().ok` viền xanh nền xanh nhạt; trong `.bad` viền đỏ nền đỏ nhạt; còn lại nền xám `#eef0f4`.
   - Không có tag: `—` muted. Shard `found:false`: hàng nền `#fafafa`, tên + `not found in env` muted, các ô còn lại trống.
   - Tiêu đề cột check dài hơn độ rộng cột: cắt và thêm `…`.
   - Bảng rỗng: dòng `No shard matches.` muted.
6. Chân: kẻ ngang, mono 10.5px muted `green = tag in a check · red = "must NOT have" tag still on the shard`.
Đo trước (pass `draw=false`) rồi vẽ (pass `draw=true`) như cách file hiện tại làm.

## 7. UI/UX
- Màu, font: `ui-spec.md` §5. Chữ nhỏ nhất 11px. ✓/✗ luôn là ký tự, không chỉ màu.
- **Không**: tiếng Việt, khối meta 3 cột cũ, khối "collisions"/"Note — EXACT match", ma trận in mọi shard.

## 8. Không làm
Không đổi file khác. Không đổi cách lưu/đặt tên file (popup lo). Không thêm font tải từ mạng.

## 9. Tiêu chí và kiểm tra
- `node --check ScantagExt/scantag.report.js` qua.
- Không còn ký tự tiếng Việt trong file (kiểm bằng regex `[À-ỹđĐ]`).
- Ở T6: lưu PNG cho T3, T4, T5, T6 trong `analysis.md`; xem ảnh: nội dung khớp popup, không chồng chữ với shard 5+ tag và 4 cột check.

## 10. File
- Đọc: `ScantagExt/scantag.report.js`, `docs/ui-spec.md` §4–5, `docs/design/demo-c/index.html` (tham chiếu bố cục, không chép code).
- Sửa: `ScantagExt/scantag.report.js`.
- Không đụng: mọi file khác (kể cả `scantag.vreport.js`).
- Báo cáo: mô tả bố cục đã vẽ, output lệnh kiểm.
