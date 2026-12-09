# Kiến trúc — ScanTag (bản 2, chờ duyệt lại G1)

## Giữ nguyên
- Chrome extension MV3, JS thuần, không build, không dependency mới (chỉ `lib/html2canvas.min.js` có sẵn).
- Service worker `background.js` chạy scan và chụp ở nền; popup chỉ điều khiển và hiển thị; trạng thái chạy ở `chrome.storage.session`.
- Chụp: CDP (`chrome.debugger`), dự phòng html2canvas. Lưu: thư mục đã chọn (offscreen writer) hoặc Downloads.

## Quyết định đề xuất
1. **Scan một lần, lọc trong popup.** Scan lấy State + toàn bộ tag của mọi shard trong phạm vi, không nhận tag. Kiểm tra, lọc tiếp đều chạy trên dữ liệu đã lưu.
   - Loại: scan lại cho mỗi điều kiện (chậm, trùng việc).
2. **Một model kết quả chung:** danh sách shard của phạm vi + danh sách bậc lọc/kiểm tra. Không có kiểm tra = mọi shard khớp. Lưu model đang xem (kể cả các bậc lọc) vào `chrome.storage.session` để mở lại popup không mất.
3. **Phạm vi shard chỉ định dùng lại `verifyFetchInTab`** (`background.js`, hàm có sẵn của Verify) để chỉ mở trang các shard đã gõ. Không viết hàm đọc trang mới; scan "tất cả" giữ nguyên.
   - Loại: scan tất cả rồi lọc theo tên (chậm khi env lớn).
4. **Kiểm tra là cột ✓/✗, không phải bộ lọc ẩn:** model giữ danh sách shard của phạm vi + danh sách kiểm tra; việc ẩn shard không khớp chỉ là lựa chọn hiển thị.
5. **Báo cáo PNG** vẫn vẽ bằng canvas (`scantag.report.js`), bố cục mới: tiêu đề + một dòng thông tin + dòng điều kiện, bảng Shard | State | Số tag | cột ✓/✗ mỗi kiểm tra | (tùy chọn) toàn bộ tag, dòng tóm tắt X/N. Phạm vi tất cả chỉ in shard khớp; phạm vi chỉ định in đủ.

## Kiểm thử
Chưa có test. Đề xuất một file self-check Node cho phần thuần logic (`scantag.match.js`); phần UI/chụp kiểm thủ công trên env thật ở QA.
