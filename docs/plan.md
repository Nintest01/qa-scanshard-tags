# Kế hoạch — ScanTag v4 (đã duyệt G2, có D1)

Căn cứ: `analysis.md` (bản 2), `domain.md`, `architecture.md`, `ui-spec.md` — đã duyệt G1/G1b, hash khớp ngày 2026-12-09.
Code gốc: `ScantagExt/` v3.7, commit `4a3b002`.

## 1. Tóm tắt và giai đoạn
- **Một bản duy nhất (v4.0):** tab Scan shard mới theo demo C — Scope (All / Specific) · Check ✓/✗ · Refine nhiều bậc · bảng có cột Tags · báo cáo PNG mới · chụp evidence · giữ trạng thái khi đóng/mở popup · UI 100% tiếng Anh.
- **Giữ nguyên:** tab Verify, logic chụp CDP/html2canvas, lưu thư mục/Downloads, offscreen writer.
- **Sửa thêm (D1, người dùng chọn):** scope All đọc trang bằng đường của Specific, bỏ `scanInTab`, sửa 3 lỗi có sẵn của nó.
- **Để sau:** không.

## 2. Tính năng → task (theo màn hình trong `ui-spec.md`)
| Màn hình / phần | Task |
|---|---|
| Logic Scope / Check / Refine (dùng chung popup + báo cáo) | T1 |
| Start → Scanning → Error (phía service worker) | T2 |
| Báo cáo PNG | T3 |
| Start, Result, Add check, Capture (popup) | T4 |
| Phiên bản, mô tả extension | T5 |
| Kiểm thử trên env thật | T6 |

Thứ tự: **T1 → (T2, T3 song song) → T4 → T5 → T6**. Không cần Task 0 (khung app đã có).

## 3. Bảng task
Executor tất cả: `claude-code`, trừ T6 có phần `người-dùng`. Không đụng (mọi task): `scantag.verify.js`, `scantag.verifyui.js`, `scantag.vreport.js`, `scantag.parse.js`, `scantag.filesave.js`, `offscreen.js`, `offscreen.html`, `lib/`, `icons/`, và các hàm Verify/chụp/lưu trong `background.js` (`runVerify`, `verifyFetchInTab`, `listShardsInTab`, `listShards`, `captureShard`, `debuggerShotBlock`, `html2canvasShot`, `saveImage`, `dbg*`).

### T1 — Logic model (thuần, không DOM)
- **Sửa:** `ScantagExt/scantag.match.js` (viết lại phần buildResult/refine; giữ `normTags`, `reportFileName`). **Tạo:** `tests/match.test.js`.
- **Đọc:** `scantag.match.js`, `analysis.md`, `domain.md`, `ui-spec.md` §3.
- **Skill:** không.
- **Nội dung:** check `{type: all|any|not, tags[]}` / `{type: state, values[]}`; `pass(shard, check)` (shard `found:false` không bao giờ pass); `matchAll`; `scopeAt(scan, levels, i)`; `visible(scan, levels, onlyMatch)`; `defaultOnlyMatch(scopeType, level)` (true chỉ khi All + bậc 0); `label(check)` (`has a and b`, `has a or b`, `NOT has a, b`, `State = open`); `head(check)` (`a+b`, `a|b`, `¬a`, `open`); `summary` X/N; `focusTags(levels)` → `{ok, bad}`; `reportFileName` giữ quy tắc cũ, ghép mọi tag của mọi check.
- **Tiêu chí:** chạy được trong popup và service worker (`importScripts`) như hiện tại; `node tests/match.test.js` in `ok` và thoát mã 0.
- **Test:** Node `assert`, dữ liệu 14 shard giả của demo C, tái hiện đúng kết quả T3 (4 shard, 1 không tag, 1 not found), T4 (2/3), T5 (9/14), T6 (6/9), NOT, State, ANY, file name.
- **Phụ thuộc:** không.

### T2 — Scan theo phạm vi (service worker)
- **Sửa:** `ScantagExt/background.js` — chỉ `doScan`, xoá `scanInTab` (D1), router `ST_SCAN`/`ST_CLEAR_RUN`, `runEvidence` (tham số highlight). Gọi (không sửa) `listShardsInTab`, `verifyFetchInTab`.
- **Đọc:** `background.js`, `analysis.md` (Phát hiện từ code).
- **Skill:** không.
- **Nội dung:**
  - `ST_SCAN` nhận `scopeType: "all" | "picked"` và `names[]` (khi picked).
  - picked → mở 1 tab nền như hiện tại, gọi `verifyFetchInTab(names)` có sẵn; shard không tồn tại giữ dạng `{name, found:false, reason}`; `login:true` → lỗi `Not logged in — sign in to the env, then scan again.`
  - all (D1) → `listShardsInTab` lấy tên, rồi `verifyFetchInTab` theo từng lô 10 tên để cập nhật tiến trình; xoá `scanInTab`. Một shard lỗi chỉ thành dòng `found:false`, không hỏng cả lần scan.
  - Lưu `chrome.storage.session.st_scan = {env, origin, scopeType, shards, at}` (thay `st_model`). Không dựng model lọc ở đây.
  - `runEvidence` nhận `hl = {ok:[], bad:[]}` và truyền thẳng vào `captureShard` (hàm `hlSelect` đã hỗ trợ object).
  - Tiến trình `RUN.done/total` cập nhật sau mỗi lô 10 shard (cả All và Specific).
  - Mọi chuỗi lỗi/ghi chú mới bằng tiếng Anh.
- **Tiêu chí:** popup gửi picked 3 tên (1 sai) → `st_scan.shards` có 3 phần tử, phần tử sai có `found:false`; scan All ra đủ shard của `/admin`, tên có ký tự đặc biệt vẫn đọc được, bị đăng xuất giữa chừng báo lỗi rõ; `scanInTab` không còn; Verify vẫn chạy (không đổi hàm của nó).
- **Test:** thủ công trong T6; đọc lại diff để chắc không đụng hàm Verify/chụp.
- **Phụ thuộc:** không (song song T1).

### T3 — Báo cáo PNG mới
- **Sửa:** `ScantagExt/scantag.report.js` (viết lại `run`, giữ API `renderReportCanvas(data)`).
- **Đọc:** `scantag.report.js`, `ui-spec.md` §4–5, `docs/design/demo-c/index.html` (chỉ tham chiếu bố cục).
- **Skill:** `vc-ui` (checklist review giao diện).
- **Nội dung:** đúng `ui-spec.md` §4: tiêu đề, dòng meta, dòng Scope (bậc ≥1), `Checks:` + X/N, `Matching shards only (K).`, bảng `Shard | State | Tags | <check cols> | Shard Tags` (tag xuống dòng, chip viền xanh/đỏ), dòng `not found in env`, chân chú thích. Canvas rộng 1000, scale 2. Tag/tên dài phải xuống dòng hoặc cắt có `…`, không chồng chữ.
- **Tiêu chí:** PNG trùng nội dung với bảng trên popup; không chồng chữ với 5+ tag và 4 cột check; không có tiếng Việt.
- **Test:** thủ công trong T6 (lưu PNG ở T3/T4/T5/T6) + xem ảnh.
- **Phụ thuộc:** T1.

### T4 — Popup tab Scan shard
- **Sửa:** `ScantagExt/scantag.ui.js` (viết lại phần Search), `ScantagExt/popup.css` (thêm style; giữ style Verify), `ScantagExt/popup.html` chỉ khi cần thêm/bớt thẻ script.
- **Đọc:** `scantag.ui.js`, `scantag.verifyui.js` (chỉ để giữ đúng API `STVerifyUI.init`), `popup.css`, `ui-spec.md`, demo C.
- **Skill:** `vc-ui`.
- **Nội dung:**
  - Màn hình Start / Scanning / Error / Result, khung Add check, khung Capture (`Start`, `Pick shards…` danh sách tick) — đúng nhãn tiếng Anh trong `ui-spec.md`.
  - Trạng thái xem `{levels, onlyMatch, showTags}` lưu `chrome.storage.session.st_view`; mở lại popup vẽ lại đúng.
  - Form (`link`, `scopeType`, `names`, tab đang mở) lưu `chrome.storage.local.st_form` như hiện tại.
  - `Rescan` giữ levels; `Change scope` về Start; `Save PNG` dùng T3 + lưu thư mục/Downloads như hiện tại; `Capture evidence` gửi `hl` từ `focusTags`.
  - Mọi tên shard/tag chèn vào HTML phải escape; checkbox evidence dùng chỉ số, không dùng tên shard trong selector.
  - Giữ nguyên: tabs, `STVerifyUI.init(...)` cùng các hàm truyền vào, chọn thư mục, banner tiến trình chung.
- **Tiêu chí:** làm được T1–T7 trên popup; Verify vẫn chạy; không có chữ tiếng Việt; tên shard có dấu chấm vẫn tick được.
- **Test:** thủ công trong T6.
- **Phụ thuộc:** T1, T2, T3.

### T5 — Phiên bản
- **Sửa:** `ScantagExt/manifest.json` (`version` `4.0`, `description` theo tính năng mới, tiếng Anh); dòng chú thích phiên bản đầu `scantag.ui.js`, `background.js`.
- **Tiêu chí:** load unpacked không lỗi manifest.
- **Phụ thuộc:** T4.

### T6 — QA trên env thật
- **Executor:** `claude-code` soạn checklist + kiểm diff; `người-dùng` load unpacked `ScantagExt/` và chạy trên env thật (Claude không đăng nhập thay).
- **Checklist:** T1–T7 trong `analysis.md`; shard sai tên; chưa đăng nhập; đóng/mở popup giữ trạng thái; Save PNG (folder + Downloads); Capture evidence (All + Specific); Verify chạy như v3.7; `/admin` có phân trang không; env lớn + `show tags` có vượt giới hạn chiều cao canvas không.
- **Ghi:** `docs/qa-report.md` với PASS/FAIL/BLOCKED/NOT RUN + bằng chứng.
- **Phụ thuộc:** T1–T5.

## 4. Danh mục asset
Không có asset mới (icon giữ `icons/icon128.png`, `ui-spec.md` §8).

## 5. Rủi ro và điểm cần quyết định
- **D1 — ĐÃ CHỌN (2026-12-09): làm.** Scope All dùng `listShardsInTab` + `verifyFetchInTab` (lô 10), bỏ `scanInTab`, sửa 3 lỗi có sẵn (encode URL, lỗi từng shard, bị đăng xuất). Thuộc T2.
- Canvas quá cao với env lớn — đo ở T6; nếu vượt, đề xuất chia nhiều ảnh (G3).
- `/admin` phân trang — đo ở T6; nếu có, scope All thiếu shard (G3).
- Không có test tự động cho UI; chỉ T1 có test Node.
