# Prompt qa-T6 — Kiểm thử trên env thật

Executor: claude-code (soạn, kiểm diff, tổng hợp) + người-dùng (chạy trên Chrome, env thật) · Phụ thuộc: T1–T5 · Nguồn: `docs/plan.md` T6

## Claude làm trước
1. `node tests/match.test.js` → ghi output.
2. `node --check` cho `background.js`, `scantag.ui.js`, `scantag.report.js`, `scantag.match.js`.
3. `git diff --stat 4a3b002 -- ScantagExt/` → xác nhận chỉ các file trong `plan.md` bị sửa; các file "không đụng" không đổi.
4. Regex `[À-ỹđĐ]` trên `ScantagExt/` (trừ `lib/`) → không có kết quả.
5. Ghi phần trên vào `docs/qa-report.md`.

## Người dùng làm (Claude không đăng nhập hộ)
Chrome → `chrome://extensions` → Developer mode → Load unpacked `ScantagExt/` (gỡ bản v3.7 trước). Đăng nhập env thật. Mỗi mục ghi PASS / FAIL / BLOCKED / NOT RUN + ảnh hoặc file PNG làm bằng chứng:
| # | Bước | Kỳ vọng |
|---|---|---|
| Q1 | All shards → Scan | Đủ shard, State đúng; so số với trang `/admin` (cuộn hết trang: có phân trang không?) |
| Q2 | Specific: 2 tên đúng + 1 tên sai | 3 hàng, hàng sai `not found in env`, cột Tags đúng số chip |
| Q3 | Specific + Add check `Has all tags` một tag | ✓/✗ đúng, `X/N shards`, shard ✗ vẫn hiện |
| Q4 | All + check tag → `Refine within N ›` → check tag khác | Crumbs đúng, N shard có cột ✓/✗ |
| Q5 | Check `Does NOT have tag`, `State is` | Đúng; dropdown State có giá trị thật của env |
| Q6 | Đóng popup, mở lại | Còn nguyên Result, bậc, tick |
| Q7 | Save PNG (Downloads, rồi Pick folder) ở Q2, Q4 | File đúng tên, nội dung khớp popup, không chồng chữ |
| Q8 | Capture evidence (All và Specific), có `Pick shards…` | Ảnh đúng shard, tag trong check viền xanh, tag NOT viền đỏ |
| Q9 | Đăng xuất env rồi Scan | `Scan failed` + `Not logged in…` |
| Q10 | Tab Verify: Preview + Run verify với 1 ticket mẫu | Như v3.7 |
| Q11 | Env lớn nhất có: All + `show tags` → Save PNG | Ảnh lưu được (ghi số shard, kích thước ảnh) |
| Q12 | Không còn chữ tiếng Việt ở popup và PNG | — |

## Ghi kết quả
`docs/qa-report.md`: bảng Q1–Q12 + phần Claude; FAIL trong phạm vi → vòng sửa (tối đa 3), ngoài phạm vi → G3.
