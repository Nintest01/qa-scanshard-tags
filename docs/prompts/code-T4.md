# Prompt code-T4 — Popup tab "Scan shard"

Executor: claude-code · Skill: `vc-ui` · Phụ thuộc: T1, T2, T3 · Nguồn: `docs/plan.md` T4, `docs/ui-spec.md`

## 1. Bối cảnh và mục tiêu
Thay tab "Search tags" v3.7 bằng tab **Scan shard** theo demo C đã chốt (G1b). Tab **Verify shards** giữ nguyên hoàn toàn.

## 2. Tech stack
`ScantagExt/scantag.ui.js` (ES5, `window.ScanTag = (function(){...})()`, `render(mount)` gọi từ `scantag.boot.js`), `ScantagExt/popup.css`. Popup rộng 420px. Dùng `__STMatch` (T1), `__STReport.renderReportCanvas({ scan, view })` (T3), `STFiles` (có sẵn), `__STParse.parseEnv` (có sẵn).

## 3. Dữ liệu
- Đọc `chrome.storage.session`: `st_run` (tiến trình, như cũ), `st_scan` (T2), `st_view` (`view` theo T1 mục 3), `st_vmodel` (Verify, như cũ).
- Ghi `st_view` mỗi khi đổi bậc / check / tick. Mặc định `{ levels: [{checks: []}], onlyMatch: null, showTags: true }`; scan mới (không phải Rescan) → đặt lại mặc định.
- `chrome.storage.local.st_form`: giữ các khoá của Verify (`vticket`, `vmust`, `vevid`, `tab`, `link`, `env`); bỏ `tags`, `mode`; thêm `scopeType`, `names`.

## 5. Màn hình và hành động (nhãn đúng `ui-spec.md` §2–3, 100% tiếng Anh)
Dùng một khung chung cho cả 2 tab: banner tiến trình `#st-resume`, tabs, `Env link`, ô `Env label` **bỏ khỏi tab Scan** nhưng vẫn phải còn thẻ `#st-env` vì Verify dùng `$("#st-env")` (để ẩn khi ở tab Scan, hiện ở tab Verify), khung lưu thư mục, `#st-status`, `#st-log`, các phần tử `#st-fields-verify`, `#st-act-verify`, `#st-vpreview`, `#st-vresults`, `#st-vticket`, `#st-vmust`, `#st-vevid`, `#st-vprev`, `#st-vrun`, `#st-vclear` **giữ nguyên id và hành vi**.
- **Start:** `Scan scope` segmented `All shards` / `Specific shards`; Specific → textarea `Shard names (comma / newline)`; All → ghi chú `Reads /admin, then opens every shard (slower on large envs).`; nút `Scan` full width. Specific mà không có tên → `setStatus("Enter at least one shard name.", "err")`, focus.
- **Scan:** `resolveTarget()` như cũ → gửi `ST_SCAN {origin, env, scopeType, names}`; poll như cũ.
- **Scanning / Error:** banner `#st-resume` sẵn có (`renderRun`) — chuyển chuỗi sang `Scanning (background)… done/total · current` và `Scan failed` + lý do + `‹ Back`.
- **Result** (khi `st_run.phase === "scandone"` và có `st_scan`):
  - Dòng đầu: `<env> · all shards|specific shards · scan hh:mm` + link `Rescan` (gửi lại `ST_SCAN` cùng phạm vi, **giữ** `st_view`) · `Change scope` (về Start, giữ dữ liệu).
  - Crumbs: bậc 0 `All · N` hoặc `N specific shards`; bậc i `<label các check bậc i-1, nối ", "> · <số shard bậc i>`; bấm bậc cũ → cắt `levels` tới bậc đó, `onlyMatch = null`.
  - Mỗi check bậc hiện tại: `✓/✗ <label>   X/N shards   ×` (× xoá check).
  - `+ Add check (has tag / NOT has tag / State)` → khung 4 nút `Has all tags` · `Has any tag` · `Does NOT have tag` · `State is`; ô tag (`normTags`, Enter = Add) hoặc `<select>` State từ `states(scope bậc hiện tại)` dạng `open (10)`; `Add` · `Cancel`. Ô trống → không thêm, focus. Thêm xong `onlyMatch = null`.
  - Dòng `X/N shards match · showing K` (không check: `N shards`) + tick `matches only` (chỉ khi có check) + tick `show tags`.
  - Bảng (cuộn, cao tối đa ~280px, header dính): `Shard | State | Tags | <cột check> `; khi `show tags` hàng chip tag dưới mỗi shard; shard không khớp mờ 55%; `found:false` → hàng xám `not found in env`; rỗng → `No shard matches.` + `Remove a check (×) or untick "matches only".`
  - Chân: `Refine within N ›` (khi có check và N>0: thêm bậc mới rỗng) · `Save PNG` · `Capture evidence` (tắt khi không có shard `found` đang hiện).
  - **Save PNG:** `renderReportCanvas({ scan: scan, view: view })` → tên `reportFileName(env, allTags(levels), "all")` → lưu thư mục (`STFiles`) hoặc `ST_DOWNLOAD_REPORT` như code cũ.
  - **Capture evidence:** mở khung `Capture K shown shard(s) → <folder>` + `Start` + `Pick shards…` (danh sách checkbox, id theo **chỉ số**, mặc định tick hết); `Start` → logic quyền thư mục y như code cũ → `ST_CAPTURE_EVIDENCE {origin, env, shards: tên đã chọn, hl: focusTags(levels), saveMode, folderName, folder}`.
- `Clear` của tab Scan: xoá `st_scan`/`st_view` qua `ST_CLEAR_RUN {scope:"search"}`, về Start.

## 7. UI/UX
- Màu/chữ/khoảng cách: `ui-spec.md` §5; thêm class mới vào `popup.css`, **không sửa** các class Verify (`.st-v*`, `.st-badge`, `.st-tabs`, `.st-tab`).
- Mọi tên shard/tag/State chèn vào HTML phải qua hàm `esc` (hoặc `textContent`). Không dùng tên shard trong selector.
- Bàn phím: mọi nút là `<button>`; Enter trong ô tag = Add.
- **Không**: tiếng Việt, animation ngoài thanh tiến trình, thư viện UI, màn hình cài đặt, đổi giao diện Verify.

## 8. Không làm
Không sửa `scantag.verifyui.js`, `scantag.verify.js`, `scantag.vreport.js`, `scantag.filesave.js`, `scantag.parse.js`, `background.js` (T2 lo), `scantag.report.js` (T3 lo), `scantag.match.js` (T1 lo). Không đổi API truyền vào `STVerifyUI.init({...})` (giữ đủ `$, setStatus, log, resolveTarget, dlFolder, saveForm, startPoll, refreshState, getDirHandle, STFiles`).

## 9. Tiêu chí và kiểm tra
- `node --check ScantagExt/scantag.ui.js` qua; không còn ký tự tiếng Việt (`[À-ỹđĐ]`) trong `scantag.ui.js`, `popup.css`.
- `grep -n "st_model\|queriedTags\|buildResult\|__STMatch.refine" ScantagExt/scantag.ui.js` → không còn.
- Ở T6: T1–T7 làm được; đóng/mở popup giữ Result + bậc + tick; Verify Preview / Run verify chạy như v3.7; tên shard có dấu chấm tick/chụp được.

## 10. File
- Đọc: `ScantagExt/scantag.ui.js`, `ScantagExt/scantag.verifyui.js` (chỉ để giữ API), `ScantagExt/popup.css`, `ScantagExt/popup.html`, `docs/ui-spec.md`, `docs/design/demo-c/index.html` (tham chiếu).
- Sửa: `ScantagExt/scantag.ui.js`, `ScantagExt/popup.css`; `ScantagExt/popup.html` chỉ nếu cần đổi thứ tự/thẻ script (giải thích lý do).
- Không đụng: mọi file khác.
- Báo cáo: danh sách màn hình đã làm, output lệnh kiểm, chỗ lệch `ui-spec.md` (nếu có).
