# Prompt code-T1 — Logic Scope / Check / Refine

Executor: claude-code · Skill: không · Phụ thuộc: không · Nguồn: `docs/plan.md` T1

## 1. Bối cảnh và mục tiêu
ScanTag là Chrome extension MV3 cho QA xem shard tag của env KM Admin. Bản v4 thay tab Search cũ bằng mô hình **Scope · Check · Refine** (`docs/analysis.md` bản 2, `docs/domain.md`). Task này viết phần logic thuần, dùng chung cho popup (T4) và báo cáo PNG (T3).

## 2. Tech stack
JavaScript ES5 thuần (giống file hiện tại: `var`, `function`, không arrow, không module bundler). File dùng được ở 3 nơi: popup (`<script>`), service worker (`importScripts`), Node (`require`). Giữ khuôn `(function (root) { ... root.__STMatch = api; if (typeof module !== "undefined" && module.exports) module.exports = api; })(globalThis)`.

## 3. Dữ liệu
```
shard  = { name: string, state: string, tags: string[], found: boolean, reason?: string }
scan   = { env, origin, scopeType: "all" | "picked", shards: shard[], at: number }
check  = { type: "all" | "any" | "not", tags: string[] }  |  { type: "state", values: string[] }
view   = { levels: [{ checks: check[] }, ...],  onlyMatch: null | boolean,  showTags: boolean }
```
`levels[0]` là bậc gốc; bậc hiện tại = `levels.length - 1`. `onlyMatch: null` = dùng mặc định.

## 4. Vai trò
Không áp dụng.

## 5–6. Hàm cần có (`__STMatch`)
Viết lại `scantag.match.js`: **xoá** `buildResult`, `refine`, `holds`, `part`, `joinTags`; **giữ nguyên** `normTags` và `reportFileName` (không đổi chữ ký, không đổi kết quả).
1. `pass(shard, check)` — `found:false` → luôn `false`. `all`: có mọi tag; `any`: có ≥1 tag; `not`: không có tag nào trong danh sách; `state`: `values` chứa `shard.state`. So khớp EXACT, phân biệt hoa thường.
2. `matchAll(shard, checks)` — `found` và pass mọi check. `checks` rỗng → `true` nếu `found`.
3. `scopeAt(shards, levels, i)` — bậc 0 = `shards` (kể cả `found:false`); bậc i = các shard của bậc i-1 mà `matchAll(…, levels[i-1].checks)`.
4. `defaultOnlyMatch(scopeType, i)` — `true` chỉ khi `scopeType === "all"` và `i === 0`.
5. `onlyMatch(scan, view)` — `view.onlyMatch` nếu khác `null`, không thì `defaultOnlyMatch(scan.scopeType, cur)`.
6. `visible(scan, view)` — shard của bậc hiện tại; nếu `onlyMatch` đúng **và** bậc hiện tại có check → chỉ giữ shard `matchAll`.
7. `countPass(list, check)` — số shard trong `list` pass check.
8. `label(check)` — `has a and b` · `has a or b` · `NOT has a, b` · `State = open / closed`.
9. `head(check)` — tiêu đề cột: `a+b` · `a|b` · `¬a` (nhiều tag: `¬a,b`) · `open/closed`.
10. `focusTags(levels)` — `{ ok: tag của mọi check all/any, bad: tag của mọi check not }`, không trùng.
11. `states(list)` — `[{ state, n }]` của shard `found`, theo thứ tự xuất hiện.
12. `allTags(levels)` — mọi tag của mọi check (theo thứ tự, không trùng), để gọi `reportFileName(env, allTags(levels), "all")`.

## 7. UI/UX
Không áp dụng (không chạm DOM).

## 8. Không làm
Không sửa file nào khác ngoài 2 file ở mục 10. Không thêm dependency. Không dùng cú pháp ES6+ trong `scantag.match.js`.

## 9. Tiêu chí hoàn thành và kiểm tra
Tạo `tests/match.test.js` (Node, chỉ dùng `assert`, không framework), dùng 14 shard giả của `docs/design/demo-c/index.html` (biến `DATA`, thêm `found:true`) và kiểm:
- T3: picked `kvk001, kvk006, kvk010, kvk099` → 4 shard; `kvk099` `found:false`; số tag 3/0/3.
- T4: picked `kvk001, kvk003, kvk010`, check `all [titans]` → `countPass` = 2; `visible` = 3 (picked không ẩn).
- T5: all, check `all [titans]` → `visible` = 9.
- T6: all, levels `[{all titans}], [{all bp-global}]` → `scopeAt(…,1)` = 9, `countPass` = 6, `visible` = 9.
- `not [slb-mapv4]` trên 9 shard titans → 5. `any [pre-titans, season-3]` → đúng số. `state [open]` → đúng số.
- `found:false` không pass check nào, kể cả `not`.
- `label`/`head` đúng chuỗi mục 5–6; `reportFileName("design4", ["titans","bp-global"], "all")` = `design4_titans+bp-global.png`; không tag → `design4_tags.png`.
Lệnh: `node tests/match.test.js` → in `ok`, mã thoát 0.

## 10. File
- Đọc: `ScantagExt/scantag.match.js`, `docs/analysis.md`, `docs/domain.md`, `docs/ui-spec.md` §3, `docs/design/demo-c/index.html` (chỉ lấy DATA).
- Sửa: `ScantagExt/scantag.match.js`. Tạo: `tests/match.test.js`.
- Không đụng: mọi file khác.
- Báo cáo: danh sách hàm, kết quả lệnh test (dán output), chỗ nào lệch prompt.
