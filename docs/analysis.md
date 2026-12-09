# Phân tích — làm mới bước công dụng của ScanTag (bản nháp, chưa qua G1)

Nguồn code: `ScantagExt/` (giải nén từ `Scantag-v3.7.zip`, 2026-12-09). Mọi nhận định về hành vi rút ra từ **đọc code, chưa chạy thử**.

## Mục tiêu
Popup cho QA chọn một trong ba cách xem kết quả scan shard của một env KM Admin, lọc thêm lần 2 trên kết quả đó, xuất báo cáo PNG gọn hơn bản hiện tại. Phần scan và chụp evidence giữ nguyên.

## Phạm vi
1. **Xem 1 — Shard + State:** liệt kê mọi shard và giá trị dòng `State` trên trang shard. [ĐÃ XÁC NHẬN: "status" = State]
2. **Xem 2 — Shard + toàn bộ tag:** mỗi shard kèm toàn bộ Shard Tags.
3. **Xem 3 — Lọc theo tag:** chỉ xuất shard thỏa điều kiện tag (ALL/ANY, so khớp EXACT như hiện tại).
4. **Lọc theo State:** lọc danh sách theo State. [ĐÃ XÁC NHẬN] Danh sách giá trị lấy từ chính kết quả scan, không cố định trước.
5. **Lọc lần 2 (Refine):** áp điều kiện mới lên kết quả đang xem, cộng dồn. Loại điều kiện: xem "Câu hỏi mở".
6. **Output gọn:** báo cáo PNG và popup đều gọn lại; tên file giữ nguyên quy tắc hiện tại. [ĐÃ XÁC NHẬN: hiện "khá bự"]
7. Chụp evidence dùng được ở cả ba cách xem.

## Ngoài phạm vi
- Thay đổi logic scan (đọc `/admin` rồi từng `/admin/shards/<name>`) và logic chụp CDP / html2canvas / lưu file.
- Các lỗi có sẵn ở mục "Rủi ro", trừ khi người dùng chọn đưa vào.
- Tab Verify: **chưa quyết định** (xem "Câu hỏi mở").

## Luồng chính đề xuất
1. Nhập env link (hoặc dùng tab hiện tại) → bấm **Scan** (không cần nhập tag).
2. Scan chạy nền một lần, lưu State + toàn bộ tag của mọi shard.
3. Chọn cách xem 1/2/3 (đổi cách xem không scan lại). Có thể lọc theo State.
4. Tùy chọn: lọc lần 2, lần 3… trên kết quả đang xem; có nút quay lại.
5. Lưu PNG báo cáo; chọn shard để chụp evidence.

## Tiêu chí chấp nhận (nháp)
- Scan không nhập tag vẫn chạy và ra đủ shard với State.
- Xem 2 hiện đủ tag của từng shard, tag dài/nhiều tự xuống dòng, không chồng chữ.
- Xem 3 và kết quả Refine: PNG chỉ chứa shard khớp.
- Đổi cách xem / điều kiện không gọi lại mạng.
- Đóng mở popup vẫn giữ kết quả đang xem (kể cả kết quả đã Refine).
- Chụp evidence chạy được ở cả 3 cách xem.

## Phát hiện từ code
- Dữ liệu cho xem 1 và 2 đã có: `doScan` lưu `allShards` (State + tag) — `background.js:345`.
- Scan không tag đang bị chặn (`scantag.ui.js:137`); bỏ chặn thì `scantag.match.js:34` cho 0 shard khớp, làm mất nút evidence (`ui.js:242`) và Refine (`ui.js:281`). Xem 1/2 phải coi mọi shard là "khớp".
- PNG hiện kẻ mỗi tag một cột (`scantag.report.js:101`), không chứa được danh sách tag đầy đủ → cần bố cục Shard | State | tag xuống dòng.
- Ma trận PNG đang in **mọi** shard, kể cả không khớp.
- Kết quả Refine chỉ nằm trong bộ nhớ popup; mở lại popup chỉ thấy kết quả gốc.

## Rủi ro
- [CHƯA BIẾT] `/admin` có liệt kê đủ mọi shard hay phân trang. Nếu phân trang, "scan tất cả" bị thiếu. Kiểm ở QA.
- [SUY LUẬN] Env nhiều shard + xem 2 có thể vượt giới hạn chiều cao canvas (vẽ ở scale 2). Kiểm ở QA.
- Lỗi có sẵn (ngoài phạm vi trừ khi chọn): id `#st-ev-<tên>` hỏng với tên có dấu chấm; tên shard chèn vào HTML không escape; `scanInTab` (`background.js:322`) không encode URL, không bắt lỗi từng shard, không kiểm tra bị đăng xuất.
- Không có test tự động trong zip.

## Câu hỏi mở
1. Tab Verify: giữ nguyên, bỏ, hay để sau?
2. Lọc lần 2 gồm loại điều kiện nào: (A) tag ALL/ANY như hiện tại, (B) thêm "KHÔNG có tag", (C) thêm State?
3. `git init` cho thư mục dự án: có / không?

## Phương án đã cân nhắc
- **Scan lại cho mỗi điều kiện** (như hiện tại phải nhập tag trước): loại, vì chậm và dữ liệu đã đủ sau một lần scan.
- **Scan một lần, lọc trong popup:** chọn.
