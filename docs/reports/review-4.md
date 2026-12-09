# Review 4 — C3 version gate (v4.2)

Phạm vi review: `git diff HEAD` so với `docs/changes/C3-version-gate.md`. Chỉ đọc, không sửa code.

## Kết luận
Không có blocker/major. Diff khớp tài liệu, đúng phạm vi, CSS gate che đủ mọi phần của popup. Có 2 minor và 2 nit.

Kiểm tra đã chạy: `node tests/match.test.js` -> `ok`; `node --check ScantagExt/scantag.ui.js` -> OK. `git diff HEAD -- ScantagExt/background.js` rỗng (không đổi).

## Khớp tài liệu / phạm vi
- File đổi: `scantag.ui.js`, `popup.css`, `manifest.json` (4.1 -> 4.2), `README.md`, `.nin-skill/workflow-state.md`. Đúng phạm vi; `docs/changes/C3-version-gate.md` là file untracked đã duyệt.
- Mở popup: đọc `st_update` -> `renderUpdate()` chặn ngay nếu `latest > curVer`; sau đó luôn gọi `checkNow()` (`ST_CHECK_UPDATE`), không còn ngưỡng 6 giờ. Đúng mục 2.1-2.3.
- Card: `Update required`, `ScanTag vX is available. You have vY.`, `Download the new version to keep using ScanTag.`, nút `Download` / `Check again`; sau Download hiện 3 bước + `Reload`. Đúng doc.
- Không còn code Later/snooze trong `scantag.ui.js`, `popup.css`. Chỉ còn chữ "Later" trong `README.md` dòng 24 để nói về v4.1 (có chủ đích, theo mục 5 của doc). Field `snoozeVer/snoozeUntil` cũ có thể còn trong `st_update` của máy đang dùng 4.1, vô hại (không đọc nữa).
- Text toàn tiếng Anh.
- Escape: `esc(upd.latest)`, `esc(curVer)`, `esc(updMsg)` đều qua `esc` (escape `& < > "`). Version lấy từ remote đi qua `esc` nên không có đường XSS. `cmpVersion` chịu được chuỗi lạ (parseInt NaN -> 0).

## CSS gate
`.st-gated > :not(#st-update){display:none !important}` được gắn vào `mount` (`#app`). Markup trong `render()` cho thấy mọi phần (`#st-resume`, `.st-tabs`, `#st-linkfield`, `#st-envfield`, `#st-fields-search`, `#st-fields-verify`, `#st-savebox`, `#st-act-search`, `#st-backres`, `#st-act-verify`, `#st-vpreview`, `#st-results`, `#st-status`, `#st-log`, `#st-vresults`) đều là con trực tiếp của `mount`. Grep không thấy `appendChild/insertAdjacent/document.body/position:fixed` nào chèn phần tử ngoài `mount`. Vậy gate che đủ tab, form, kết quả, status, log, banner. Chỉ `.hdr` ("ScanTag v4.2", nằm ngoài `#app` trong `popup.html`) còn hiện, hợp lý. `!important` thắng cả style inline (`#st-resume` có `style="display:none"` thì vẫn ẩn).

## Findings

### F1 — minor — Check again không báo gì khi vẫn còn bản mới hơn / mất mạng
- Vị trí: `scantag.ui.js`, nhánh `act === "check"` và `checkNow()`.
- Bằng chứng: `updMsg = "Checking…"` rồi bị gán `""` ngay, `checkNow()` kết thúc chỉ gọi `renderUpdate()`; không có thông điệp khi kết quả vẫn "blocked" hoặc khi `u.error` có giá trị.
- Độ chắc chắn: cao (đọc code).
- Tác động và gợi ý: user bấm mà thấy card không đổi, không biết đã kiểm tra xong hay lỗi mạng. Gợi ý: sau `checkNow`, nếu còn blocked thì đặt `updMsg` kiểu `Still v4.3 on GitHub.` hoặc hiện `u.error`. Không ảnh hưởng đúng/sai của gate.

### F2 — minor — Race ghi `st_update` giữa popup và service worker
- Vị trí: handler `dl` (`chrome.storage.local.set({ st_update: upd })`) và `checkNow()` (`upd = u`); `background.js` `checkUpdate` đọc-sửa-ghi `st_update`.
- Bằng chứng: `checkUpdate` đọc `st_update` rồi `await fetch` rồi ghi lại cả object. Nếu user bấm Download xong (popup ghi `downloadedVer`) trong lúc `fetch` của lần check mở popup còn chạy, SW ghi đè mất `downloadedVer`; `checkNow` cũng gán `upd = u` (không có `downloadedVer`).
- Độ chắc chắn: trung bình (cần Download trong < 1 giây sau khi mở popup; không chạy thực tế).
- Tác động và gợi ý: card quay về "Download" thay vì hiện 3 bước/Reload; user bấm Download lần nữa (file `uniquify`). Gate vẫn đúng. Chấp nhận được; nếu muốn, giữ `downloadedVer` trong biến cục bộ của popup thay vì lấy từ `u`. Không sửa `background.js` theo ràng buộc của C3.

### F3 — nit — Màn hình "đã tải" không có Check again
- Vị trí: `renderUpdate()`, nhánh `downloaded`.
- Bằng chứng: chỉ có `Reload` và `Download again`.
- Độ chắc chắn: cao. Doc mục 2 chỉ ghi `Check again` cho màn hình chính nên có thể đúng ý.
- Tác động: admin rút bản sau khi user đã bấm Download thì phải đóng/mở popup để kiểm tra lại. Không đáng kể.

### F4 — nit — Hành vi khi kiểm tra lỗi nhưng đã biết bản mới (đúng doc, ghi lại để chốt)
- Vị trí: `background.js` `checkUpdate` giữ `u.latest` cũ khi lỗi; `renderUpdate` chặn theo `latest`.
- Bằng chứng: offline + `st_update.latest > curVer` thì vẫn chặn, Check again cũng vẫn chặn (kèm F1 là im lặng).
- Độ chắc chắn: cao. Khớp mục 2 ("lần kiểm tra trước đã biết có bản mới thì vẫn chặn").
- Tác động: nếu admin rút bản và GitHub lỗi/private đồng thời thì user kẹt tới khi check thành công; khả năng thấp.

## Các tình huống đã soi (không lỗi)
- Fail-open: `st_update` chưa có hoặc chưa có `latest` -> `blocked=false`, tool dùng được; `sendMessage` lỗi bị `.catch(function(){})`.
- st_update cũ sau khi user cài bản mới: sau Reload `curVer` = `latest` nên `cmpVersion` = 0, không chặn; popup mở lại gọi `checkNow` làm mới và `checkUpdate` xoá badge `NEW`. Copy file mà chưa Reload thì popup vẫn chạy bản cũ nên vẫn chặn (đúng).
- Download thất bại: `updMsg = "Download failed: …"` hiện trong card (escape), nút Download vẫn còn; click kế tiếp xoá `updMsg`.
- Reload: `chrome.runtime.reload()` như cũ.
- Hết hạn 6 giờ: không còn dùng, nhưng alarm/badge của SW giữ nguyên.

## Chưa kiểm tra
- Chưa chạy trong Chrome thật (sửa tạm `version`, tắt mạng, Download/Reload thật); doc mục 4 giao phần này cho người dùng.
- Chưa dựng test giả lập 6 kịch bản của mục 4 (không có test UI trong repo); mới đánh giá bằng đọc code.
- Chưa kiểm tra rendering thực tế của card (bố cục `.usteps`, `.umsg` trong popup 420px).
- Chưa xác minh `.nin-skill/workflow-state.md` ngoài việc nó nằm trong diff (file trạng thái, ngoài phạm vi code).
