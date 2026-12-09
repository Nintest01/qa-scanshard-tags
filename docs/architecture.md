# Kiến trúc — ScanTag (đề xuất, chưa qua G1)

## Giữ nguyên
- Chrome extension MV3, JS thuần, không build, không dependency mới (chỉ `lib/html2canvas.min.js` có sẵn).
- Service worker `background.js` chạy scan và chụp ở nền; popup chỉ điều khiển và hiển thị; trạng thái chạy ở `chrome.storage.session`.
- Chụp: CDP (`chrome.debugger`), dự phòng html2canvas. Lưu: thư mục đã chọn (offscreen writer) hoặc Downloads.

## Quyết định đề xuất
1. **Scan một lần, lọc trong popup.** Scan luôn lấy toàn bộ shard (State + tag), không nhận tag. Cách xem, lọc State, Refine đều chạy trên dữ liệu đã lưu.
   - Loại: scan lại cho mỗi điều kiện (chậm, trùng việc).
2. **Một model kết quả chung** cho 3 cách xem: danh sách shard khớp + điều kiện đã áp. Xem 1/2 = mọi shard khớp. Lưu model đang xem (kể cả sau Refine) vào `chrome.storage.session` để mở lại popup không mất.
3. **Báo cáo PNG** vẫn vẽ bằng canvas (`scantag.report.js`), bố cục mới: tiêu đề + một dòng tóm tắt điều kiện, bảng Shard | State | (tag theo cách xem). Chỉ in shard khớp.

## Kiểm thử
Chưa có test. Đề xuất một file self-check Node cho phần thuần logic (`scantag.match.js`); phần UI/chụp kiểm thủ công trên env thật ở QA.
