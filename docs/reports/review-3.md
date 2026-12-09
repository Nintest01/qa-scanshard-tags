# Review 3 — C2 (icon + update check, v4.1) và C1 (canvas PNG rộng theo nội dung)

Phạm vi: `git diff HEAD` + `README.md`, `icons/icon16|32|48.png` so với `docs/changes/C2-icon-update-check.md`.
Kết quả chạy: `node tests/match.test.js` -> `ok`; `node --check` mọi `ScantagExt/*.js` -> không lỗi. Icon: 16/32/48/128 đều là PNG RGBA đúng kích thước.

## Kết luận
Không có blocker/major. C2 khớp tài liệu; scope sạch. 3 minor + vài nit.

## Đối chiếu C2
- background.js: `checkUpdate`, `onInstalled`/`onStartup`, alarm `st-update` 360 phút, `ST_CHECK_UPDATE`, `st_update`, badge `NEW`/xoá badge: khớp. Lỗi mạng bị `try/catch`, chỉ ghi `error`.
- `cmpVersion` trong scantag.match.js + 5 test (4.0<4.1, 4.10>4.9, 4.1=4.1.0, 4.1>4.0.9, ""<4.0): khớp.
- Popup: tiêu đề `ScanTag v4.1`, banner Download/Later (24h, theo đúng version)/Reload, kiểm tra lại sau 6h: khớp.
- manifest 4.1, `icons` + `action.default_icon` đủ 16/32/48/128: khớp. README có quy tắc admin: khớp.
- Không thêm quyền: đúng (`alarms`, `downloads`, `storage` đã có; fetch raw GitHub cần ACAO `*`, chưa kiểm lại trong review này).
- Scope: `git diff HEAD --stat` chỉ gồm file trong danh sách "Sửa" + `.nin-skill/workflow-state.md` (file quy trình, chấp nhận). Không đụng verify*, vreport, filesave, parse, offscreen, lib, popup.html.
- Chữ hiển thị: toàn tiếng Anh (banner, README, nút).

## Findings

### F1 — minor — `scantag.ui.js` (khối "update banner", nhánh `act === "dl"`)
- Bằng chứng: `chrome.downloads.download({...}); updDownloaded = true; renderUpdate();` không có callback/kiểm tra `chrome.runtime.lastError`.
- Độ chắc chắn: cao (đọc code).
- Tác động: nếu tải lỗi (bị chặn, mất mạng) banner vẫn báo "Downloaded ScanTag-main.zip" -> user tin đã có file. Gợi ý: `.then(function(){updDownloaded=true;renderUpdate();}).catch(function(e){setStatus(...,"err")})`.

### F2 — minor — `scantag.ui.js` (`updDownloaded` chỉ nằm trong biến popup)
- Bằng chứng: `updDownloaded` không lưu vào storage.
- Độ chắc chắn: cao.
- Tác động: user bấm Download rồi đóng popup (khi đi giải nén) -> mở lại thấy banner "Update available ... Download" thay vì hướng dẫn + nút Reload; nút Reload chỉ có trong chrome://extensions (README có nhắc). Gợi ý: lưu `upd.downloadedVer` vào `st_update`.

### F3 — minor — `background.js` `checkUpdate`
- Bằng chứng: `u.latest = String((await r.json()).version || "")`; nếu JSON hợp lệ nhưng thiếu `version`, `latest` bị ghi đè thành `""` -> `newer=false` -> xoá badge (mất trạng thái đã biết). Ngoài ra `chrome.storage.local.get/set` throw (hiếm) sẽ không gọi `sendResponse` (popup `.catch` nuốt được, không hiện lỗi cho user).
- Độ chắc chắn: trung bình (hiếm xảy ra).
- Gợi ý: chỉ gán `latest` khi `version` là chuỗi không rỗng; còn lại `throw`.

### F4 — nit — race đọc-sửa-ghi `st_update`
- Vị trí: popup nút Later ghi nguyên object `upd` (bản chụp lúc mở popup) trong khi `checkUpdate` có thể ghi cùng lúc.
- Tác động: tệ nhất mất 1 lần cập nhật `checkedAt`/`latest`, tự hồi phục ở lần check sau. Không cần sửa.

### F5 — nit — `cmpVersion`
- Chuỗi như `4.1-beta` hoặc `4.1rc` được `parseInt` thành 4.1 (bằng `4.1`). Manifest Chrome chỉ cho số và dấu chấm nên không ảnh hưởng thực tế. Không cần sửa.

### F6 — nit — README/ghi chú
- Badge `NEW` không bị ẩn khi Later (đúng tài liệu: Later chỉ ẩn banner). Xác nhận đây là chủ ý; nếu muốn tắt cả badge thì cần thêm logic.

## Các điểm đã kiểm tra, không có lỗi
- Listener cũ `chrome.alarms.onAlarm` (background.js:37, "wake only") vẫn chạy; listener `st-update` thêm song song, không xung đột; `keepAlive` chỉ tạo/xoá `st-keepalive`.
- `checkUpdate` không throw ra user: fetch/parse nằm trong `try/catch`; gọi từ `onInstalled`/`onStartup` chỉ có thể thành unhandled rejection trong SW (không hiện UI).
- Badge xoá khi up-to-date: `setBadgeText({text:""})` mỗi lần check. Stale `st_update` sau nâng cấp local: `u.current`/`newer` được tính lại với `cur` hiện tại; popup cũng tự tính lại từ `curVer`; `onInstalled(update)` chạy check ngay. Khi offline lúc khởi động, `newer` tính lại từ `latest` cũ nên badge được dựng lại đúng.
- Snooze: so `snoozeVer === latest` -> bản mới hơn nữa hiện lại banner. Đúng.
- Escape: `esc(upd.latest)` và `esc(curVer)` trước khi vào innerHTML (đủ cho nội dung text node). Lớp `.hide`, `.st-sm`, `.st-primary` đều tồn tại. `esc` không escape `'` nhưng không dùng trong thuộc tính ở đây.
- State không phân biệt hoa thường: report (`stateColors` lowercase) + popup (`.st-st` class lowercase) đúng; nhãn hiển thị giữ nguyên chữ gốc.
- C1 canvas: pass đo (canvas tạm, `maxX=0` reset trước) -> `w = clamp(ceil(maxX)+L, 480, 1000)` -> pass vẽ với `lineRight = w - L` nên đường kẻ footer co theo. `txt()` cập nhật `maxX` sau khi `font()` đã set nên `measureText` đúng font; xử lý center/right đúng; `maxX` cũng gồm `L + tableW`. Tiêu đề quá dài vượt 1000 vẫn bị cắt như trước (không hồi quy). Khi bật `showTags` bảng luôn ~888px nên canvas vẫn 1000; chỉ thu hẹp khi không có tag. `if (draw)` bị thay bằng block `{}` trống nghĩa (cosmetic, nit: có thể bỏ block thừa để diff gọn).

## Chưa kiểm tra
- Chạy thật trong Chrome (NEW badge, banner, Download ra zip, Reload, icon hiển thị ở thanh extension) và regression Scan/Capture/Verify: thuộc phần test của người dùng trong doc.
- Header `Access-Control-Allow-Origin: *` của raw.githubusercontent.com và việc repo `Nintest01/qa-scanshard-tags` đang public / có `main` với manifest đúng (không gọi mạng).
- Giao diện icon (đẹp, khác CalCheck): chỉ kiểm định dạng/kích thước file, không xem hình.
- Render ảnh PNG thật của report (chỉ đọc code).
