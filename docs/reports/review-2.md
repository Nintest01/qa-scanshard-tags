# Review 2 — ScanTag v4.0 sau vòng sửa F1/F2/F3/F5/F8/F9

Người review: reviewer độc lập (chỉ đọc code, chỉ ghi file này). Ngày: 2026-12-09.
Phạm vi: `ScantagExt/scantag.ui.js`, `scantag.report.js`, `popup.css` (hiện tại) đối chiếu mô tả trong `docs/reports/review-1.md`; đọc thêm `background.js` (`setRun`, `snapshot`, `doScan`, router).

## Tóm tắt

Cả 6 lỗi được tuyên bố đã sửa (F1, F2, F3, F5, F8, F9) đều **đã sửa thật** trong code. Không có lỗi major mới. Có 3 phát hiện mới mức minor/nit (N1–N3), đều nhỏ và không chặn QA T6.

## Bảng trạng thái

| # | Trạng thái | Vị trí chính | Ghi chú |
|---|---|---|---|
| F1 | Đã sửa | `scantag.ui.js:166` | Scan luôn `parseEnv(hostname)`, bỏ qua `#st-env` |
| F2 | Đã sửa | `scantag.ui.js:157, 60, 238-251`; `background.js:27, 314-316, 560` | `await sendMessage` + cờ `pending` dựa trên `run.at` |
| F3 | Đã sửa | `scantag.ui.js:262, 329`; `scantag.report.js:138` | `could not read (<reason>)`; `HTTP 404` vẫn là `not found in env` |
| F5 | Đã sửa | `scantag.ui.js:169-171` | Xoá `st_scan` trước scan mới, scan lỗi không còn hiện kết quả cũ |
| F8 | Đã sửa (một phần nhỏ còn) | `scantag.ui.js:316, 345` | Add báo lỗi khi dropdown rỗng; State rỗng hiện `(empty)` ở dropdown. Label/head check vẫn là `State = ` |
| F9 | Đã sửa | `scantag.ui.js:49, 76, 111`; `popup.css:140` | Nút `‹ Back to result` |

F4, F6, F7 và các nit: không đánh giá (để QA trình duyệt thật như đã nêu).

## Chi tiết xác nhận

### F1 — đã sửa
`scantag.ui.js:166` `var env = __STParse.parseEnv(new URL(t.origin).hostname)` rồi truyền vào `sendScan` (`:172`). `resolveTarget` (`:135-147`) vẫn đọc `#st-env` nhưng giá trị `env` của nó không dùng ở tab Scan. Rescan dùng `scan.env` (`:177`) nên nhất quán. Tab Verify không đổi: `verifyui.js:36, 53` gọi `resolveTarget()` rồi `:55` ghi `#st-env`; ô `#st-env` vẫn hiện ở tab Verify (`:72`). Độ chắc chắn: xác nhận (đọc code).

### F2 — đã sửa
- `background.js:314-316` `doScan` gọi `setRun(...)` ngay dòng đầu (đồng bộ, trước `await` đầu tiên); `:27` `setRun` gán `at: Date.now()`; `:23` `blankRun` có `at: 0`; `:25` `snapshot` sao chép nguyên `at`; `:26` `persistRun` ghi `st_run`. Router `:560` gọi `doScan(msg)` rồi `sendResponse` đồng bộ, nên khi popup `await` xong `sendMessage` thì `RUN.at >= scanSentAt` (cùng đồng hồ máy). Trường `at` popup dựa vào có tồn tại và đúng ý.
- `scantag.ui.js:157` `await chrome.runtime.sendMessage`; `:156` đặt `scanSentAt` trước và `startPoll()`; `:238` `pending = !!scanSentAt && (!run || !run.at || run.at < scanSentAt)`; `:239` hết pending thì xoá `scanSentAt`; `:248` khoá nút Scan khi pending; `:250` `active` gồm `pending` nên không `stopPoll()` sớm.
- Kiểm tra đường lỗi: `sendMessage` ném lỗi → `:158` reset `scanSentAt` và mở lại nút. SW setRun `at` mới ở mọi phase kết thúc (`:407`, `:542`), nên `pending` không bị kẹt vĩnh viễn. `ST_CLEAR_RUN` cũng dùng `setRun` nên có `at` mới.
- Độ chắc chắn: xác nhận logic bằng đọc code; thứ tự IPC thực tế chưa chạy, nhưng cờ `pending` làm kết quả không còn phụ thuộc thứ tự đó.

### F3 — đã sửa
`scantag.ui.js:262` `missText`: `reason` có và khác `HTTP 404` → `could not read (<reason>)`, ngược lại `not found in env`; dùng ở `:329`. PNG cùng điều kiện ở `scantag.report.js:138`. `background.js:433, 435` tạo `reason` là `HTTP <status>` / `fetch failed: …` và `doScan :348` giữ `reason`. Hai nơi nhất quán. Giới hạn đã biết: shard không đọc được vẫn tính vào N của `X/N shards` (review-1 đã nêu, không bắt buộc sửa).

### F5 — đã sửa
`scantag.ui.js:169-171`: `scan = null`, view mặc định, `await storage.session.remove("st_scan")`, rồi ghi `st_view`. Scan lỗi → không còn `st_scan` cũ → sau `‹ Back` (phase `idle`) mở lại popup hiện Start, không hiện kết quả cũ. Rescan cố ý không xoá `st_scan` và giữ `st_view` (`:174-178` không đụng `view`), đúng ý đồ; Rescan lỗi → sau Back `st_scan.at === shownScanAt` nên không bật lại Result tự động, người dùng dùng `Back to result` (`:49, 76`). Hợp lý.

### F8 — đã sửa
`:345` `if (!f.options.length) { setStatus("No shard in this scope was found, so there is no State to check.", "err"); return; }`; `:316` option rỗng hiện `(empty)`. Phần còn lại: giá trị State rỗng (nếu chọn `(empty)`) vẫn cho label `State = ` và cột tiêu đề trống (`scantag.match.js:64, 70`). Rất hiếm, nit.

### F9 — đã sửa
`:49` thêm `#st-backres` (class `hide`), `:76` hiện khi `!v && !res && scan` (tức ở Start, tab Scan, còn dữ liệu), `:111` click → `screen="result"`, `applyVis()`, `renderResult()`; `popup.css:140` kiểu. Scan mới và Clear đặt `scan = null` (`:114, 169`) nên nút ẩn đúng. Tab Verify ẩn nút (`v` true).

## Phát hiện mới

### N1 — Rescan / Clear vẫn có thể bấm trong lúc đang scan nhờ `Back to result`
- **Mức độ:** minor
- **Vị trí:** `scantag.ui.js:76` (`#st-backres` chỉ phụ thuộc `scan`), `:174-178` (`rescan` không kiểm pending/phase), `:248` (chỉ khoá `#st-scan`).
- **Bằng chứng:** Rescan đặt `scan` giữ nguyên, `screen="start"` (`:154`). Trong lúc quét, `Back to result` hiện, bấm → Result cũ với link `Rescan` bấm được → `sendScan` thứ hai, `doScan` thứ hai chạy chồng trên cùng `RUN` (cùng lớp lỗi F4, nhưng đường mới do F9 mở ra). Ngoài ra cũng có thể bấm `Rescan` trong khi `capturing`/`verifying` (F4 đã ghi nhận).
- **Độ chắc chắn:** xác nhận (đọc code), chưa chạy thật.
- **Tác động:** hai tab nền cùng quét, banner/tiến trình lẫn lộn, phase cuối có thể sai.
- **Gợi ý:** trong `rescan()` (và/hoặc `applyVis`) bỏ qua / ẩn khi `$("#st-scan").disabled` hoặc `run.active`; hoặc ẩn `#st-backres` khi pending. Một dòng `if ($("#st-scan").disabled) return;` là đủ cho phần scan.

### N2 — Bấm Scan hai lần nhanh có thể gửi hai scan
- **Mức độ:** nit
- **Vị trí:** `scantag.ui.js:161-173` (nút chỉ bị khoá trong `sendScan :156`, sau `await resolveTarget`, `await remove`, `await set`, `await get`).
- **Bằng chứng:** có 4 lần `await` giữa lúc click và lúc `disabled = true`; click đúp trong khoảng đó chạy handler hai lần.
- **Độ chắc chắn:** có thể (cửa sổ vài ms đến vài chục ms).
- **Gợi ý:** `$("#st-scan").disabled = true` ngay đầu handler, mở lại ở các nhánh `return` lỗi (`:163, 165`).

### N3 — Dòng gợi ý đường dẫn lưu ở màn Start dùng `#st-env` cũ
- **Mức độ:** nit
- **Vị trí:** `scantag.ui.js:66, 124` (`dlFolder()` không đối số dùng `$("#st-env").value`), so với `:126` và `:361, 383` dùng `dlFolder(scan.env)`.
- **Bằng chứng:** sau F1, thư mục thực tế luôn theo `scan.env`, nhưng dòng `Save to: Downloads/ScanTag/<…> (default)` ở Start vẫn có thể hiện nhãn env cũ từ Verify (hoặc `env` khi trống).
- **Độ chắc chắn:** xác nhận (đọc code); chỉ ảnh hưởng hiển thị.
- **Gợi ý:** khi có `scan` dùng `scan.env`, hoặc ở tab Scan bỏ phần env khỏi dòng gợi ý.

## Kiểm tra các điểm được yêu cầu soi
- Logic `scanSentAt` / `run.at`: đúng như phần F2; không có race gây kẹt (xem trên). Dùng cùng `Date.now()` ở popup và SW (cùng máy) nên không lệch đồng hồ.
- Xoá `st_scan` trước scan mới: đúng; `await` đủ thứ tự (`remove` → `set st_view` → `sendScan` đọc `st_scan` = undefined → `shownScanAt = 0`).
- `#st-backres`: ẩn ở tab Verify, ở Result, và khi `scan = null`; hiện ở Start sau `Change scope` và sau Rescan lỗi/đang chạy (xem N1).
- Rescan giữ `st_view`: đúng (`rescan` không đụng `view`, `sendScan` không reset); khi scan xong `refreshState :241-244` nạp `st_view` hiện có.
- Tab Verify: id và API `STVerifyUI.init/onState` không đổi (`:421-424, 249`); `resolveTarget` vẫn đọc `#st-env` cho Verify (`:140, 146`); `verifyui.js:55` vẫn ghi `#st-env`. Không thấy hồi quy qua đọc code.

## Lệnh đã chạy
```
node tests/match.test.js                 -> "ok"
node --check ScantagExt/scantag.ui.js     -> ok
node --check ScantagExt/scantag.report.js -> ok
node --check ScantagExt/background.js     -> ok
```

## Chưa kiểm tra
- Chạy thật trong Chrome (popup + service worker + `chrome.storage.session`): toàn bộ kết luận về F2/N1/N2 là suy luận từ code.
- Hiển thị thực tế của `#st-backres` (khoảng cách, CSS `display:block`) và dòng `could not read (…)` trong popup 420px / PNG (có bị cắt `…`).
- Trường hợp SPA trả 200 mà không có hàng `Shard Tags` (nhánh `found:false` không có `reason` → vẫn là `not found in env`).
- F4, F6, F7 và các nit F10–F15: để QA trình duyệt thật; không đánh giá lại ở vòng này.
- Verify tab chạy thật (Preview / Run verify) sau thay đổi `scantag.ui.js`.
