# C2 — Icon mới + báo bản mới từ GitHub (v4.1)

Chu trình: 2 · Ngày: 2026-12-09 · Gộp luôn thay đổi C1 chưa commit (PNG rộng theo nội dung, State không phân biệt hoa thường).

## 1. Vấn đề
1. Icon (khiên xanh + tick) giống icon CalCheck → user nhầm extension.
2. Admin đẩy bản mới lên GitHub nhưng user không biết mình đang dùng bản cũ, không có chỗ tải bản mới.

## 2. Quyết định của người dùng
- Icon: Claude tự vẽ (canvas → PNG), xem trước rồi mới dùng.
- Nguồn phiên bản: `ScantagExt/manifest.json` trên nhánh `main` của `Nintest01/qa-scanshard-tags`. Tải về = zip của nhánh `main`.
- Cách báo: chữ `NEW` trên icon + banner trong popup có nút Download.

## 3. Cách làm
**Kiểm tra phiên bản (service worker, `background.js`)**
- `checkUpdate()`: `fetch("https://raw.githubusercontent.com/Nintest01/qa-scanshard-tags/main/ScantagExt/manifest.json", {cache:"no-store"})` → so `version` với `chrome.runtime.getManifest().version`.
- Chạy khi: cài/cập nhật extension (`onInstalled`), mở Chrome (`onStartup`), mỗi 6 giờ (`chrome.alarms`, quyền đã có), và khi popup yêu cầu (`ST_CHECK_UPDATE`).
- Lưu `chrome.storage.local.st_update = { current, latest, newer, checkedAt, error }`.
- Có bản mới → badge `NEW` trên icon; không có → xoá badge. Lỗi mạng → giữ nguyên, ghi `error`, không báo gì cho user.
- Không cần thêm quyền: raw.githubusercontent.com trả `Access-Control-Allow-Origin: *` (đã kiểm), tải file dùng quyền `downloads` có sẵn.
- So phiên bản: hàm `cmpVersion(a, b)` (so từng số, `4.10 > 4.9`) đặt trong `scantag.match.js` để test được bằng Node.

**Popup (`scantag.ui.js`, `popup.css`)**
- Tiêu đề hiện phiên bản: `ScanTag v4.1`.
- Mở popup: đọc `st_update`; quá 6 giờ thì gửi `ST_CHECK_UPDATE`.
- Có bản mới (và chưa bấm Later trong 24 giờ cho đúng bản đó): banner đầu popup
  `Update available: v4.2 (you have v4.1)` · `Download` · `Later`.
- `Download` → `chrome.downloads.download` file `ScanTag-main.zip` (zip nhánh main), rồi banner đổi thành hướng dẫn:
  `1. Unzip. 2. Replace your ScantagExt folder with the new one. 3. Click Reload.` + nút `Reload` (`chrome.runtime.reload()`).
- Mọi chữ tiếng Anh.

**Icon**
- Vẽ mới: kính lúp + nhãn tag, nền màu khác CalCheck (không dùng xanh dương khiên). Xuất `icons/icon16.png`, `icon32.png`, `icon48.png`, `icon128.png`; manifest khai báo `icons` và `action.default_icon`. Icon cũ xoá.

**Phát hành**
- `manifest.json` → `4.1`. Thêm `README.md`: cài đặt, cập nhật, và **quy tắc cho admin: mỗi lần push bản mới phải tăng `version` trong `ScantagExt/manifest.json`**, nếu không user sẽ không được báo.

## 4. File
- Sửa: `ScantagExt/background.js` (thêm phần update check, không đụng scan/capture/verify), `scantag.match.js` (thêm `cmpVersion`), `scantag.ui.js` (banner + tiêu đề), `popup.css`, `manifest.json`, `icons/*`, `tests/match.test.js`. Tạo: `README.md`.
- Không đụng: `scantag.verify*.js`, `scantag.vreport.js`, `scantag.filesave.js`, `scantag.parse.js`, `offscreen.*`, `lib/`, `popup.html`.

## 5. Test
- Node: `cmpVersion` (4.0<4.1, 4.9<4.10, 4.1=4.1.0, 4.1>4.0.9).
- Giả lập: banner hiện khi `latest > current`, Later ẩn, Download gửi đúng URL, không hiện khi bằng/thấp hơn hoặc lỗi mạng.
- Chrome thật (người dùng): load 4.1 → không báo (GitHub đang 4.0 → sau push là 4.1); đổi tạm `version` local xuống `4.0` + Reload → thấy `NEW` và banner; Download ra zip; regression Scan/Capture/Verify; icon mới hiện đúng ở thanh extension.

## 6. Rủi ro / giới hạn
- **User đang dùng v4.0 không có tính năng báo** → lần này phải tự tải v4.1 một lần. Từ v4.1 trở đi mới được báo.
- Extension unpacked không tự ghi đè được thư mục của nó: user vẫn phải giải nén + thay thư mục, rồi bấm Reload.
- GitHub cache file ~5 phút: push xong có thể vài phút sau user mới được báo.
- Repo phải còn public; chuyển private thì việc kiểm tra im lặng thất bại (không báo).
- Admin quên tăng `version` → không ai được báo.
