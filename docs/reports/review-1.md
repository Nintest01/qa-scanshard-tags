# Review 1 — ScanTag v4.0 (T1–T5)

Người review: reviewer độc lập (chỉ đọc code, không sửa). Ngày: 2026-12-09.
Phạm vi: `git diff 4a3b002 -- ScantagExt/` (working tree v4.0) + `tests/match.test.js`, đối chiếu `docs/analysis.md`, `docs/architecture.md`, `docs/ui-spec.md`, `docs/plan.md`, `docs/prompts/code-T1.md` … `code-T5.md`.

## Tóm tắt

Code bám sát kế hoạch: đúng model dữ liệu (`st_scan` / `st_view`), đúng API `renderReportCanvas({scan, view})`, đúng tin nhắn `ST_SCAN {origin, env, scopeType, names}` và `ST_CAPTURE_EVIDENCE` với `hl {ok, bad}`. Không chạm file cấm. Mọi chuỗi chèn vào `innerHTML` đều qua `esc`. Test Node chạy qua. Không có chữ tiếng Việt.

Có **2 lỗi major** cần sửa trước QA T6: (F1) nhãn env cũ bị dùng lại âm thầm ở tab Scan; (F2) poll tiến trình có thể dừng ngay sau khi bấm Scan nên không hiện tiến trình theo lô. Còn lại là minor/nit.

| # | Mức độ | Vị trí | Tóm tắt |
|---|---|---|---|
| F1 | major | `scantag.ui.js:25, 137, 143, 161, 109-115` | Ô `Env label` bị ẩn ở tab Scan nhưng giá trị cũ vẫn được dùng → scan env B bị gắn nhãn env A |
| F2 | major (có thể) | `scantag.ui.js:153-154`, `239-240` | `ST_SCAN` không `await` → `refreshState` đọc `st_run` cũ → `stopPoll()` → banner tiến trình / khoá nút Scan không chạy |
| F3 | minor | `scantag.ui.js:316`, `scantag.report.js:137`, `background.js:348` | Shard đọc lỗi luôn hiện `not found in env`, mất `reason`; vẫn tính vào N |
| F4 | minor (có thể) | `scantag.ui.js:166-170, 109-115`; `background.js:560, 553` | Rescan / Clear được phép khi capture hoặc verify đang chạy → `setRun` ghi đè `RUN` |
| F5 | minor | `scantag.ui.js:229-235, 162-163` | Scan lỗi giữ `st_scan` cũ; mở lại popup hiện kết quả cũ với view đã bị đặt lại |
| F6 | minor | `scantag.report.js:174-182`, `scantag.ui.js:336-347` | Không chặn canvas quá cao; `toDataURL` có thể trả `data:,` mà status vẫn báo thành công |
| F7 | minor | `scantag.report.js:104-108` | Bảng PNG tràn khỏi canvas khi ≥9 check (show tags) hoặc ≥12 check |
| F8 | minor | `scantag.ui.js:331` | Check State khi scope không có shard `found`: bấm Add không làm gì, không báo |
| F9 | minor | `scantag.ui.js:383` | `Change scope` một chiều: về Start rồi không quay lại Result được nếu không scan / mở lại popup |
| F10 | nit | `scantag.ui.js:321` | Giá trị State chèn vào thuộc tính `class` (đã escape) có thể trùng class toàn cục, vd `hide` |
| F11 | nit | `scantag.ui.js:297, 244, 384` | Focus bị kéo về ô tag mỗi lần render; tick bất kỳ đóng khung Capture; bấm crumb hiện tại đặt lại `onlyMatch` |
| F12 | nit | `scantag.match.js:83-87`, `scantag.ui.js:339` | Tên file không phân biệt ALL / ANY / NOT / State (đúng spec, ghi nhận) |
| F13 | nit | `scantag.ui.js:248` vs `scantag.report.js:79` | Crumb nối check bằng `, `, PNG nối bằng ` and ` (đúng prompt từng task, nhưng lệch nhau) |
| F14 | nit | `scantag.report.js:60` | Hàm vẽ tên `pass` trùng tên khái niệm `M.pass` |
| F15 | minor | `tests/match.test.js` | Thiếu vài ca so với prompt T1 (xem mục Test) |

---

## Chi tiết phát hiện

### F1 — Nhãn env cũ bị dùng lại âm thầm ở tab Scan
- **Mức độ:** major (có thể coi là blocker nếu evidence gửi đi bị gắn nhầm env)
- **Vị trí:** `ScantagExt/scantag.ui.js:25` (ô `#st-envfield` mặc định `hide`), `:71` (chỉ hiện ở tab Verify), `:137` và `:143` (`resolveTarget` lấy `$("#st-env").value.trim() || parseEnv(...)`), `:161` (sau khi scan ghi `#st-env = t.env` và `saveForm()`), `:100` (khôi phục `env` từ `st_form`), `:109-115` (Clear mới không xoá `#st-env`). `scantag.verifyui.js:55` cũng ghi `#st-env`.
- **Bằng chứng:** Sau lần scan đầu ở env A, `#st-env` = `A` và được lưu vào `chrome.storage.local.st_form`. Lần sau người dùng dán link env B (hoặc để trống và đứng ở tab env B), `resolveTarget` trả `env: "A"` vì ô có giá trị. Ô này bị ẩn ở tab Scan nên người dùng không thấy. Bản v3.7 có cùng dòng ghi nhưng ô hiện ở cả hai tab, và Clear v3.7 xoá `link` + `env` (`git show 4a3b002:ScantagExt/scantag.ui.js` dòng 99).
- **Độ chắc chắn:** xác nhận được (đọc code).
- **Tác động:** `st_scan.env` sai → tiêu đề PNG `Shard Tag Report · A`, tên file `A_<tags>.png`, thư mục `Downloads/ScanTag/A`, file evidence `<shard>-A.png` — trong khi dữ liệu là của env B. QA có thể gửi evidence gắn nhầm env.
- **Gợi ý:** Ở tab Scan bỏ qua `#st-env`, luôn `parseEnv(host)` (vd thêm tham số cho `resolveTarget` hoặc xử lý ngay trong handler Scan — không đổi API truyền cho Verify). Hoặc xoá `#st-env` mỗi khi `#st-link` đổi. Cân nhắc cho Clear tab Scan xoá `link`/`env` như v3.7.

### F2 — Poll tiến trình có thể dừng ngay sau khi bấm Scan
- **Mức độ:** major (có thể)
- **Vị trí:** `ScantagExt/scantag.ui.js:153-154` (`chrome.runtime.sendMessage(ST_SCAN)` không `await`, rồi `startPoll(); refreshState();`), `:239-240` (`if (active) startPoll(); else stopPoll();`).
- **Bằng chứng:** `refreshState` đọc `st_run` ngay. Service worker chỉ ghi `st_run.phase = "scanning"` sau khi nhận tin nhắn (`background.js:321` → `persistRun`). Nếu lệnh `storage.session.get` của popup chạy trước lệnh `set` của SW (khả năng cao vì tin nhắn phải qua thêm một chặng), `run` là `undefined`/`idle`/`scandone` cũ → `active=false` → `stopPoll()` xoá interval trước tick đầu tiên. `doScan` không gọi `note()` nên không có `ST_PROGRESS` đẩy về; popup chỉ được cập nhật lại khi có `ST_SCAN_DONE`. So sánh: `startCapture` (`:365`) và Verify `doRun` (`scantag.verifyui.js:66`) đều `await sendMessage`. v3.7 có cùng mẫu nhưng scan v3.7 chỉ có 1 bước nên không lộ.
- **Độ chắc chắn:** có thể (thứ tự IPC chưa chạy thử; đường code đã xác nhận).
- **Tác động:** Tính năng mới "tiến trình theo lô 10" (plan T2, ui-spec màn Scanning `done/total`, thanh %) có thể không hiện khi popup đang mở; nút `Scan` không bị khoá (`:237`) → bấm Scan lần nữa khởi chạy `doScan` thứ hai song song trên cùng `RUN`.
- **Gợi ý:** `await chrome.runtime.sendMessage(...)` trong `sendScan` (handler gọi `doScan` → `setRun` đồng bộ trước `sendResponse`), và/hoặc giữ cờ `pendingScan` để không `stopPoll()` cho tới khi thấy phase `scanning`/`scandone`/`scanerror` mới. Kiểm lại ở T6.

### F3 — Shard đọc lỗi luôn hiện "not found in env", mất lý do
- **Mức độ:** minor
- **Vị trí:** `ScantagExt/background.js:348` (lưu `reason`), `ScantagExt/scantag.ui.js:316`, `ScantagExt/scantag.report.js:137`.
- **Bằng chứng:** `verifyFetchInTab` trả `found:false` với `reason` = `HTTP 500`, `fetch failed: …`; `doScan` giữ `reason`. Popup và PNG luôn in `not found in env`. Ở scope All, shard đó vừa có trên `/admin` nên chữ "not found" mâu thuẫn. Ngoài ra khi có check + `matches only` bật, dòng này bị ẩn nhưng vẫn tính vào N của `X/N shards`.
- **Độ chắc chắn:** xác nhận được.
- **Tác động:** QA không phân biệt được shard sai tên với lỗi mạng/HTTP; ở scope All có thể tưởng shard bị xoá.
- **Gợi ý:** Khi `reason` có giá trị khác rỗng thì hiện `not read: <reason>` (hoặc `not found in env (<reason>)`), cả popup và PNG.

### F4 — Rescan / Clear chạy chồng lên capture hoặc verify
- **Mức độ:** minor (có thể)
- **Vị trí:** `ScantagExt/scantag.ui.js:166-170` (Rescan không kiểm phase), `:109-115` (Clear gửi `ST_CLEAR_RUN`), `ScantagExt/background.js:560` (router `ST_SCAN` không chặn khi đang chạy), `:553` (`ST_CLEAR_RUN` luôn `setRun({phase:"idle"})`).
- **Bằng chứng:** Khi `Capture evidence` đang chạy, màn Result vẫn hiện link `Rescan`. Bấm → `doScan` → `setRun` thay `RUN`; `runEvidence` vẫn ghi `RUN.saved/done/phase` vào object mới, cuối cùng ghi `phase = "capturedone"` đè phase của scan. Clear tương tự với verify/capture đang chạy. Mẫu này có từ v3.7 nhưng link Rescan làm nó dễ xảy ra hơn.
- **Độ chắc chắn:** có thể (chưa chạy thật).
- **Tác động:** Banner tiến trình sai, kết quả scan có thể không hiện (phase cuối là `capturedone` vẫn hiện được nhờ `busy=false`, nhưng banner scan biến mất), hai tab nền chạy song song.
- **Gợi ý:** Popup tắt `Rescan`/`Scan`/`Clear` khi `run.active`; hoặc router trả `{started:false, busy:true}` khi `RUN.active`. Ngoài phạm vi T2 nếu sửa router — cần quyết định.

### F5 — Scan lỗi rồi mở lại popup hiện kết quả cũ với view đã đặt lại
- **Mức độ:** minor
- **Vị trí:** `ScantagExt/scantag.ui.js:162-163` (đặt lại `st_view` trước khi scan), `:229-235` (hiện `st_scan` khi không `busy`), `ScantagExt/background.js:353-354` (lỗi không xoá `st_scan` cũ).
- **Bằng chứng:** Scan mới (không phải Rescan) ghi `st_view` mặc định ngay. Nếu scan lỗi và người dùng bấm `‹ Back` (phase → `idle`), lần mở popup sau `shownScanAt=0` nên hiện `st_scan` cũ như Result, với các bậc/check đã mất.
- **Độ chắc chắn:** xác nhận được (đọc code).
- **Tác động:** Người dùng thấy kết quả của phạm vi/env cũ, dễ nhầm là kết quả mới.
- **Gợi ý:** Chỉ ghi `st_view` mặc định khi scan xong (vd SW xoá `st_view` khi lưu `st_scan` mới không phải rescan), hoặc xoá `st_scan` khi bắt đầu scan mới; hoặc khi phase là `scanerror`/vừa Back thì giữ Start.

### F6 — Không chặn canvas PNG quá lớn
- **Mức độ:** minor (rủi ro đã ghi trong plan, nhưng code không báo lỗi)
- **Vị trí:** `ScantagExt/scantag.report.js:174-182`, `ScantagExt/scantag.ui.js:336-347`.
- **Bằng chứng:** Chiều cao = `h * 2`; mỗi hàng ≥32px logic (show tags thì cao hơn). Giới hạn chiều cao canvas Chrome ~32767px → khoảng ~500 hàng là vượt. Khi vượt, `toDataURL` trả `"data:,"`; nhánh Downloads vẫn `setStatus("Report download started…", "ok")`. `savePng` không có `try/catch` quanh `renderReportCanvas`/`ensurePermission`.
- **Độ chắc chắn:** có thể (giới hạn cụ thể chưa đo, plan để T6).
- **Tác động:** Env lớn + `show tags` → lưu PNG hỏng/không lưu mà vẫn báo thành công.
- **Gợi ý:** Kiểm `canvas.height > 32000` hoặc `dataUrl.length < 100` → `setStatus("Report too tall — untick \"show tags\" or refine first.", "err")`; bọc `try/catch`.

### F7 — Bảng PNG tràn khi có nhiều check
- **Mức độ:** minor
- **Vị trí:** `ScantagExt/scantag.report.js:104-108`.
- **Bằng chứng:** Tính lại công thức cột (bề rộng khả dụng 944px): show tags bật → `tableW` = 980 (9 check), 1036 (10), 1092 (11)…; tắt → 948 (12), 1004 (13). Canvas rộng 1000, lề trái 56 → phần phải bảng bị cắt. Nguyên nhân: `cAll = Math.max(200, …)` và `cCheck` tối thiểu 56 không co theo.
- **Độ chắc chắn:** xác nhận được (tính bằng Node theo đúng công thức).
- **Tác động:** Ít gặp (cần ≥9 check ở một bậc), nhưng tiêu chí T3 "không chồng chữ" chỉ được kiểm với 4 check.
- **Gợi ý:** Khi `fixed + n*56 + 200 > 944` thì giảm `cAll`/`cCheck` theo tỷ lệ hoặc nới `W` theo số cột.

### F8 — Check State khi scope không có shard tìm thấy
- **Mức độ:** minor
- **Vị trí:** `ScantagExt/scantag.ui.js:303` (dropdown từ `M.states(scope)`), `:331`.
- **Bằng chứng:** Nếu mọi shard trong scope `found:false` (vd scope Specific gõ sai hết), `<select>` rỗng; `Add` thoát ngay, không `setStatus`, không focus. Nếu State là chuỗi rỗng, check thành `State = ` (label trống, cột tiêu đề trống).
- **Độ chắc chắn:** xác nhận được.
- **Tác động:** Người dùng bấm Add không thấy gì xảy ra.
- **Gợi ý:** Khi không có option: hiện chữ `No State values in this scope.` thay cho dropdown / tắt nút Add. Dùng `(empty)` cho label/head khi State rỗng.

### F9 — "Change scope" không quay lại Result được
- **Mức độ:** minor (UX)
- **Vị trí:** `ScantagExt/scantag.ui.js:383`, `:230`.
- **Bằng chứng:** `Change scope` đặt `screen="start"`. Không có nút quay lại; `refreshState` chỉ hiện Result khi `st_scan.at !== shownScanAt`, nên phải scan lại hoặc đóng/mở popup. Prompt T4 ghi "(về Start, giữ dữ liệu)" — dữ liệu còn trong storage nhưng không truy cập được trong phiên popup.
- **Độ chắc chắn:** xác nhận được.
- **Gợi ý:** Ở Start khi có `scan`, thêm nút `‹ Back to result` (hoặc cho `Clear`/`Cancel`).

### F10 — State chèn vào thuộc tính `class`
- **Mức độ:** nit
- **Vị trí:** `ScantagExt/scantag.ui.js:321` (`class="st-st ' + esc(s.state) + '"`).
- **Bằng chứng:** Đã escape nên không có XSS. Nhưng State là dữ liệu ngoài; giá trị như `hide` khớp `.hide{display:none !important}` → badge biến mất; State có khoảng trắng tạo nhiều class.
- **Độ chắc chắn:** xác nhận được (khả năng xảy ra thấp).
- **Gợi ý:** Map sang class cố định: `open` / `maintenance` / còn lại không thêm class.

### F11 — Một số tương tác nhỏ
- **Mức độ:** nit
- **Vị trí:** `ScantagExt/scantag.ui.js:297` (mọi lần `renderResult` khi đang Add đều focus ô tag — kể cả khi bấm tick `show tags`); `:244` (`saveView` đóng khung Capture và xoá lựa chọn shard khi bấm tick bất kỳ); `:387` (đổi loại check xoá chữ đã gõ); `:384` (bấm crumb của bậc hiện tại vẫn đặt `onlyMatch=null`, mất lựa chọn tick).
- **Độ chắc chắn:** xác nhận được.
- **Gợi ý:** Chỉ focus khi vừa mở khung Add/đổi loại; giữ giá trị ô khi đổi loại; bỏ qua click crumb `i === lv`.

### F12 — Tên file báo cáo không phân biệt loại check
- **Mức độ:** nit (đúng spec)
- **Vị trí:** `ScantagExt/scantag.match.js:83-87` (`allTags`), `ScantagExt/scantag.ui.js:339`.
- **Bằng chứng:** `has a and b`, `has a or b`, `has a` + `NOT has b` đều ra `env_a+b.png`; check State không xuất hiện trong tên. Đây là điều plan/prompt T1 yêu cầu ("ghép mọi tag của mọi check"). Không ghi đè file nhờ `uniquify` / `writeFile` thêm ` (n)`.
- **Độ chắc chắn:** xác nhận được.
- **Gợi ý:** Nếu muốn phân biệt, cần quyết định ở plan (vd tiền tố `not-` cho tag NOT).

### F13 — Cách nối check giữa crumbs và PNG khác nhau
- **Mức độ:** nit
- **Vị trí:** `ScantagExt/scantag.ui.js:248` (`", "`), `ScantagExt/scantag.report.js:79` (`" and "`).
- **Bằng chứng:** Prompt T4 yêu cầu `", "` cho crumbs, prompt T3 yêu cầu `" and "` cho dòng Scope. Code đúng từng prompt nhưng hai nơi hiển thị lệch nhau.
- **Gợi ý:** Thống nhất ở ui-spec nếu muốn.

### F14 — Tên hàm `pass` trong report.js
- **Mức độ:** nit (dễ bảo trì)
- **Vị trí:** `ScantagExt/scantag.report.js:60`.
- **Bằng chứng:** `pass(ctx, data, draw)` là lượt đo/vẽ, trong khi `M.pass(shard, check)` là hàm kiểm tra, dùng ngay trong thân hàm (`:145`).
- **Gợi ý:** Đổi tên `layout(ctx, data, draw)`.

### F15 — Độ phủ test
- **Mức độ:** minor
- **Vị trí:** `tests/match.test.js`.
- **Bằng chứng:** Test phủ T3, T4, T5, T6, NOT, ANY, State, `states`, `found:false`, `label`, `head`, `focusTags`, `reportFileName`, `defaultOnlyMatch`. Thiếu so với prompt T1 / tiêu chí:
  - `head` của NOT nhiều tag (`¬a,b`) — prompt mục 9 nêu rõ, test chỉ kiểm `¬a`.
  - Không có ca `found:false` trong scope bậc ≥1 (picked + Refine phải loại shard không tìm thấy).
  - `visible` với scope picked và `onlyMatch: true` tường minh; `onlyMatch(scan, view)` với `view.onlyMatch=false` ở bậc 0 All có (qua T5), nhưng không có `onlyMatch=true` ở picked.
  - T7 (lọc theo State / NOT như một bậc Refine) chỉ kiểm qua `countPass`, không qua `scopeAt`/`visible`.
  - Phần UI (`scantag.ui.js`), báo cáo (`scantag.report.js`) và `doScan` không có test tự động — đúng như plan (để T6 thủ công).
- **Gợi ý:** Thêm 3–4 assert cho các ca trên; rẻ và chặn lỗi hồi quy logic.

---

## Đối chiếu tiêu chí hoàn thành từng task

### T1 — `scantag.match.js` + test
- Đủ hàm prompt mục 5–6: `pass`, `matchAll`, `scopeAt`, `defaultOnlyMatch`, `onlyMatch`, `visible`, `countPass`, `label`, `head`, `focusTags`, `states`, `allTags`; thêm `cur` (phụ trợ, được UI/report dùng). Đã xoá `buildResult`, `refine`, `holds`, `part`, `joinTags`.
- `normTags` và `reportFileName` giữ nguyên từng ký tự (so bằng `diff` với `4a3b002`).
- ES5, khuôn `(function (root) {...})(globalThis)` + `module.exports`. `background.js:15` vẫn `importScripts("scantag.match.js", …)`.
- `node tests/match.test.js` → `ok`, mã thoát 0. **Đạt.** (Thiếu vài ca test: F15.)

### T2 — `background.js`
- Diff chỉ chạm: dòng chú thích phiên bản (T5), xoá `scanInTab`, thêm hằng `NOT_LOGGED_IN`, viết lại `doScan`, `runEvidence` truyền `msg.hl`, `ST_CLEAR_RUN` xoá `["st_scan","st_view"]`. Router `ST_SCAN` không đổi và chuyển nguyên `msg` cho `doScan`. Không chạm `verifyFetchInTab`, `listShardsInTab`, `listShards`, `runVerify`, `captureShard`, `dbg*`, `saveImage`.
- `grep "scanInTab|st_model|buildResult"` trên `ScantagExt/*.js` → không còn.
- Lưu `st_scan = {env, origin, scopeType, shards, at}`, bỏ trường `login`, chuẩn hoá `state/tags/found/reason`. Lô 10 tên, cập nhật `RUN.done/current` sau mỗi lô. Phát hiện đăng xuất ở 3 chỗ (URL tab `/admin`, `listShardsInTab.login`, `g.login` trong lô). Chuỗi lỗi tiếng Anh. **Đạt** (phần thật sự chạy cần T6; lưu ý F2, F4 phía popup/router).
- Lệch nhỏ (chấp nhận được): thêm lỗi `No shard names given.` cho picked rỗng và `Could not read the shard pages.` khi `executeScript` không trả kết quả — không có trong prompt nhưng hợp lý.

### T3 — `scantag.report.js`
- API `__STReport.renderReportCanvas({scan, view})`, rộng 1000, `SCALE = 2`, lề 56, đo rồi vẽ (2 lượt).
- Có: tiêu đề, dòng meta, dòng `Scope:` (bậc ≥1, cắt `…`), `Checks:` + `• label: X/N shards`, `Matching shards only (K).`, bảng `Shard | State | Tags | <head> | Shard Tags`, chip xuống dòng có viền xanh/đỏ, `—` khi không tag, hàng `not found in env` nền `#fafafa`, tiêu đề cột cắt `…`, `No shard matches.`, chú thích chân. Không còn khối meta 3 cột / collisions / ma trận cũ. Không tiếng Việt. **Đạt** (F6, F7 là giới hạn biên).

### T4 — `scantag.ui.js` + `popup.css`
- Màn Start / Scanning / Error / Result, khung Add check, khung Capture có `Pick shards…` với checkbox theo **chỉ số** (`data-i`), không dùng tên shard trong selector (`#st-cv` cố định).
- `st_view` ghi mỗi lần đổi bậc/check/tick; mặc định `{levels:[{checks:[]}], onlyMatch:null, showTags:true}`; scan mới đặt lại, Rescan giữ. `st_form` có `scopeType`, `names`, bỏ `tags`, `mode`, giữ khoá Verify.
- `STVerifyUI.init` nhận đủ `$, setStatus, log, resolveTarget, dlFolder, saveForm, startPoll, refreshState, getDirHandle, STFiles`. Mọi id Verify dùng (`#st-vticket`, `#st-vmust`, `#st-vevid`, `#st-vprev`, `#st-vrun`, `#st-vclear`, `#st-vpreview`, `#st-vresults`, `#st-link`, `#st-env`) còn nguyên. Class Verify trong CSS không đổi; class bị xoá (`.st-summary`, `.st-report`, `.st-evidence`, `.st-back`, `.st-refine`…) không còn file nào dùng.
- `grep "st_model|queriedTags|buildResult|__STMatch.refine"` → không còn. `node --check` qua.
- Lệch có chủ ý (chấp nhận): Result hiện cả khi phase không phải `scandone` (vd đang `capturing`, `idle`) — hợp lý hơn prompt. **Đạt có điều kiện**: F1 (major) và F2 (major, có thể) cần sửa.

### T5 — Phiên bản
- `manifest.json`: `version` `4.0`, `description` 130 ký tự (≤132), tiếng Anh; các khoá khác không đổi. Dòng đầu `scantag.ui.js` và `background.js` ghi `v4.0`. JSON hợp lệ. **Đạt.**

## Kiến trúc và phạm vi
- `st_scan` / `st_view` / `st_vmodel` / `st_run` trong `chrome.storage.session`, `st_form` trong `local`: đúng `architecture.md` mục 2 và prompt.
- "Scan một lần, lọc trong popup": thêm check / Refine / quay lại không gọi mạng (chỉ `renderResult` + `storage.session.set`). Đúng.
- Scope Specific + All dùng `verifyFetchInTab` (D1). Đúng.
- File cấm sửa: `git diff --stat 4a3b002` cho `scantag.verify.js`, `scantag.verifyui.js`, `scantag.vreport.js`, `scantag.filesave.js`, `scantag.parse.js`, `offscreen.*`, `lib/`, `icons/`, `popup.html`, `scantag.boot.js` → rỗng. Không có file mới trong `ScantagExt/`.

## Bảo mật
- Mọi chuỗi shard/tag/State/env/folder/lỗi chèn vào `innerHTML` (`scantag.ui.js` dòng 185, 188, 194, 198-200, 206, 212-215, 255, 267, 270, 273, 289-291, 303, 313, 316, 321) đều qua `esc` (escape `& < > "`; mọi thuộc tính dùng nháy kép). Số (`done`, `total`, `tags.length`, đếm) là số. `setStatus`/`log` dùng `textContent`. Báo cáo vẽ canvas, không HTML.
- Không dùng tên shard trong CSS selector. Lỗi cũ `#st-ev-<tên>` đã hết.
- Ghi chú duy nhất: F10 (State làm tên class).

## Tiếng Anh
Quét bằng Node với regex `[À-ỹđĐ]` (macOS `grep` không hỗ trợ `-P`) trên `scantag.ui.js`, `popup.css`, `scantag.report.js`, `scantag.match.js`, `background.js`, `manifest.json`, `tests/match.test.js` → **không có kết quả**. Ký tự không phải ASCII chỉ là `✓ ✗ … · • ‹ › → ✅ ¬ —`.

## Lệnh đã chạy
```
node --check ScantagExt/scantag.match.js   -> ok
node --check ScantagExt/background.js      -> ok
node --check ScantagExt/scantag.report.js  -> ok
node --check ScantagExt/scantag.ui.js      -> ok
node --check tests/match.test.js           -> ok
node tests/match.test.js                   -> "ok", exit 0
grep scanInTab|st_model|buildResult|queriedTags|__STMatch.refine ScantagExt/*.js -> không có
manifest: version 4.0, description 130 ký tự
```
Ngoài ra chạy thử Node các ca biên của `scantag.match.js` (picked + bậc 1 loại shard `found:false`; `states` với State rỗng; `allTags` gộp tag NOT) và tính lại công thức độ rộng cột của báo cáo (F7).

## Những gì KHÔNG kiểm được
- Chạy thật trong Chrome (load unpacked, popup, service worker, `chrome.storage`, `chrome.scripting`): chưa chạy. Mọi nhận định runtime (F2, F4, F6) là suy luận từ code.
- Thứ tự IPC giữa `runtime.sendMessage` và `storage.session.get/set` (quyết định F2 có xảy ra hay không).
- Env thật: đăng nhập / bị đăng xuất giữa chừng, `/admin` có phân trang hay không, SPA trả gì cho shard không tồn tại (HTTP 404 hay 200 không có hàng `Shard Tags`).
- Giới hạn chiều cao canvas thực tế với env lớn + `show tags`; hình ảnh PNG thật (chồng chữ, font `ui-monospace`, ký tự `✓ ✗ ¬` hiển thị đúng).
- Tô viền CDP / html2canvas với `hl = {ok, bad}` (đường `hlVerifyExpr` vốn của Verify, chưa thấy ảnh thật).
- Tab Verify chạy như v3.7: chỉ kiểm bằng đọc code (id, API `init`, CSS), chưa chạy Preview / Run verify.
- Hiển thị popup 420px (tràn ngang bảng khi tên shard dài, sticky header), khả năng dùng bàn phím, `prefers-reduced-motion`.
