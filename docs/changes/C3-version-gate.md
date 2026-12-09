# C3 — Kiểm tra phiên bản trước khi dùng (bắt buộc cập nhật), v4.2

Chu trình: 3 · Ngày: 2026-12-09 · Thay cho phần "banner + Later" của C2.

## 1. Yêu cầu
Mở tool thì kiểm tra phiên bản local so với GitHub trước. Local thấp hơn → phải tải bản mới về mới dùng được tool.

## 2. Cách làm (đề xuất)
**Mỗi lần mở popup**
1. Đọc kết quả lần kiểm tra trước (`st_update`). Nếu đã biết GitHub mới hơn → hiện ngay màn hình chặn.
2. Luôn gửi `ST_CHECK_UPDATE` để kiểm tra lại với GitHub (không chờ 6 giờ như C2). Kết quả về mà mới hơn → chuyển sang màn hình chặn.
3. Không chờ kiểm tra xong mới mở tool: kiểm tra thường xong dưới 1 giây; bắt user chờ mỗi lần mở popup thì phiền hơn rủi ro bấm Scan trong 1 giây đó.

**Màn hình chặn** (thay toàn bộ nội dung popup, tab Scan / Verify ẩn hết)
- `Update required` · `ScanTag v4.3 is available. You have v4.2.` · `Download the new version to keep using ScanTag.`
- Nút `Download` (zip nhánh main) → đổi sang hướng dẫn `1. Unzip it. 2. Copy its ScantagExt folder over your current ScantagExt folder. 3. Click Reload.` + nút `Reload`.
- Nút `Check again` (kiểm tra lại, ví dụ admin vừa rút bản).
- Bỏ nút `Later` của C2.

**Không chặn khi không kiểm tra được** (mất mạng, GitHub lỗi, repo chuyển private): tool dùng bình thường, vì chặn lúc đó sẽ làm cả team không làm việc được. Nếu lần kiểm tra trước đã biết có bản mới thì vẫn chặn.

**Giữ nguyên:** service worker kiểm tra khi mở Chrome + mỗi 6 giờ, chữ `NEW` trên icon, Scan / Capture / Verify đang chạy nền không bị dừng (chỉ chặn giao diện).

## 3. File
- Sửa: `ScantagExt/scantag.ui.js` (thay khối banner bằng màn hình chặn), `popup.css`, `manifest.json` (4.2), `README.md` (mục Update).
- Không đụng: `background.js` (đã có `ST_CHECK_UPDATE`), các file Verify, parse, filesave, report, match.

## 4. Test
- Giả lập: GitHub mới hơn → chỉ thấy màn hình chặn, không bấm được Scan/Verify; bằng nhau → dùng bình thường; kiểm tra lỗi + chưa từng biết bản mới → dùng bình thường; cache cũ nói mới hơn → chặn ngay khi mở; Download / Reload / Check again.
- Chrome thật (người dùng): sửa tạm `version` local thấp hơn → popup bị chặn; trả lại → dùng được; tắt mạng → vẫn dùng được.

## 5. Rủi ro / giới hạn
- User có thể tự sửa `version` trong thư mục để lách — đây là nhắc nhở, không phải khoá bảo mật.
- GitHub giữ bản cũ của file khoảng 5 phút: vừa push xong có thể vài phút sau mới bị chặn.
- **User đang dùng 4.1 chỉ thấy banner có nút Later** (cách của C2) khi 4.2 ra; từ 4.2 trở đi mới bị chặn bắt buộc.
- Admin push nhầm version cao hơn thật → mọi user bị chặn tới khi tải bản đó; sửa bằng cách push bản đúng với version còn cao hơn nữa.
