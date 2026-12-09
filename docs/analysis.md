# Phân tích — làm mới bước công dụng của ScanTag (bản 2, chờ duyệt lại G1)

Nguồn code: `ScantagExt/` (giải nén từ `Scantag-v3.7.zip`, 2026-12-09). Mọi nhận định về hành vi rút ra từ **đọc code, chưa chạy thử**.
Bản 2 (2026-12-09): thêm "shard chỉ định", "kiểm tra tag không ẩn shard", cột "Số tag" theo yêu cầu bổ sung của người dùng.

## Mục tiêu
Popup cho QA trả lời nhanh các câu hỏi về shard tag của một env KM Admin, xuất báo cáo PNG gọn. Phần scan và chụp evidence giữ nguyên; tab Verify giữ nguyên.

## Tình huống dùng [ĐÃ XÁC NHẬN, lời người dùng]
| # | Câu hỏi của QA | Cách làm trong tool |
|---|---|---|
| T1 | Tất cả shard đang có, State là gì | Phạm vi **Tất cả** → cột State |
| T2 | Tất cả shard kèm toàn bộ tag | Phạm vi **Tất cả** → cột Tag |
| T3 | Shard `xxx` (một hoặc nhiều) có **bao nhiêu** tag, là tag gì | Phạm vi **Shard chỉ định** `xxx, yyy` → cột Số tag + Tag |
| T4 | Tag `bbbb` có nằm trong shard/các shard đó không | Phạm vi chỉ định → **Kiểm tra** "Có `bbbb`" → mỗi shard ✓/✗, tóm tắt "`bbbb`: 2/3 shard có" |
| T5 | Tag `cccc` đang nằm ở shard nào | Phạm vi Tất cả → Kiểm tra "Có `cccc`" → chỉ hiện shard có `cccc` |
| T6 | Trong các shard có `cccc`, shard nào có thêm `pppp` | Từ kết quả T5 → **Lọc tiếp trong N shard này** → Kiểm tra "Có `pppp`" → N shard, mỗi shard ✓/✗ `pppp` |
| T7 | Lọc theo State, theo "KHÔNG có tag" | Cũng là một loại Kiểm tra (xem dưới) |

Ví dụ T4 (dữ liệu giả):
```
Phạm vi: kvk017, kvk018, kvk019 · Kiểm tra: có bbbb
kvk017  open    4 tag   ✓ bbbb
kvk018  open    2 tag   ✗ bbbb
kvk019  closed  5 tag   ✓ bbbb        → bbbb: 2/3 shard có
```
Ví dụ T6:
```
Tất cả 120 › có cccc · 12 › Kiểm tra: có pppp
12 shard, cột pppp: ✓ ở 5 shard, ✗ ở 7 shard     → pppp: 5/12 shard có
```

## Mô hình chức năng
1. **Phạm vi** = tập shard đang xét:
   - **Tất cả shard** của env (đọc danh sách `/admin` như hiện tại).
   - **Shard chỉ định**: người dùng gõ tên, cách nhau dấu phẩy hoặc xuống dòng. Chỉ mở trang các shard đó (nhanh hơn scan tất cả). Shard không tồn tại hiện dòng "không tìm thấy".
2. **Kiểm tra** = một điều kiện, hiện thành **một cột ✓/✗** cho mỗi shard trong phạm vi và một dòng tóm tắt "X/N shard". Loại:
   - Có **tất cả** các tag (ALL) · Có **một trong** các tag (ANY) · **KHÔNG** có tag · **State** là … (giá trị lấy từ kết quả scan).
   - So khớp EXACT, phân biệt hoa thường (như hiện tại).
3. **Hiện shard nào:**
   - Phạm vi chỉ định: luôn hiện **đủ** các shard đã gõ (để thấy rõ ✓ và ✗).
   - Phạm vi tất cả: mặc định **chỉ hiện shard khớp** (danh sách dài); có công tắc để hiện cả shard không khớp.
4. **Lọc tiếp** = lấy các shard đang khớp làm phạm vi mới rồi kiểm tra tiếp; cộng dồn được nhiều bậc, có nút quay lại bậc trước. (Tương đương "lọc lần 2" đã duyệt ở bản 1.)
5. **Cột hiển thị:** Shard · State · Số tag · các cột ✓/✗ của kiểm tra · (tùy chọn) toàn bộ tag.

## Phạm vi công việc
1. Hai loại phạm vi: tất cả / chỉ định.
2. Bốn loại kiểm tra: ALL, ANY, KHÔNG có, State.
3. Lọc tiếp nhiều bậc, quay lại được.
4. Cột Số tag; bật/tắt cột toàn bộ tag.
5. Báo cáo PNG gọn: tiêu đề + 1 dòng thông tin + dòng điều kiện + bảng như mục "Cột hiển thị"; có dòng tóm tắt X/N cho mỗi kiểm tra; phạm vi tất cả chỉ in shard khớp. Tên file giữ quy tắc hiện tại. [ĐÃ XÁC NHẬN]
6. Popup gọn (chỉ phần Scan).
7. Chụp evidence cho shard đang hiện; tô tag trong điều kiện như hiện tại.
8. Đóng/mở popup vẫn giữ kết quả và các bậc lọc.

## Ngoài phạm vi
- Logic scan "tất cả" (đọc `/admin` rồi từng `/admin/shards/<name>`) và logic chụp CDP / html2canvas / lưu file: không đổi.
- Tab Verify: **giữ nguyên, không sửa** [ĐÃ XÁC NHẬN]. Verify khác T4: Verify đòi bộ tag **khớp đúng** ticket (tag thừa = FAIL); T4 chỉ hỏi "có tag này không". Phần dùng chung (env link, chọn thư mục, chụp, banner tiến trình) phải giữ hành vi để Verify vẫn chạy. Làm gọn popup chỉ áp cho phần Scan [GIẢ ĐỊNH].
- Các lỗi có sẵn ở mục "Rủi ro", trừ khi người dùng chọn đưa vào.

## Luồng chính
1. Nhập env link (hoặc dùng tab hiện tại) → chọn phạm vi (tất cả / gõ tên shard) → **Scan**.
2. Scan chạy nền, lưu State + toàn bộ tag của các shard trong phạm vi.
3. Xem bảng; thêm Kiểm tra; Lọc tiếp; quay lại bậc trước. Không gọi lại mạng.
4. Lưu PNG; chụp evidence.

## Tiêu chí chấp nhận (nháp)
- T1–T7 làm được, đúng như bảng tình huống, trên env thật.
- Phạm vi chỉ định: chỉ mở trang các shard đã gõ; shard sai tên hiện "không tìm thấy", không làm hỏng cả lần scan.
- Phạm vi chỉ định + kiểm tra: shard không khớp vẫn hiện, đánh ✗.
- Thêm kiểm tra / lọc tiếp / quay lại không gọi lại mạng.
- Tag dài hoặc nhiều tự xuống dòng, không chồng chữ (popup và PNG).
- Đóng mở popup vẫn giữ kết quả và các bậc lọc.
- Chụp evidence chạy với cả hai loại phạm vi.

## Phát hiện từ code
- Dữ liệu cho mọi tình huống đã có sau scan: `doScan` lưu `allShards` (State + tag) — `background.js:345`.
- Phạm vi chỉ định dùng lại được hàm có sẵn `verifyFetchInTab` (`background.js:419`) của Verify: mở từng shard theo tên, đã có encode URL, bắt lỗi từng shard, nhận biết bị đăng xuất, trả `found:false` khi không có shard.
- Ma trận ✓/– theo từng tag và cột MATCH ở `scantag.report.js` + "Refined within N shards" ở `scantag.match.js:71` gần đúng với T6; cần thêm cột Số tag, tóm tắt X/N, và bố cục tag xuống dòng.
- Scan không tag đang bị chặn (`scantag.ui.js:137`); nút evidence (`ui.js:242`) và Refine (`ui.js:281`) chỉ hiện khi có shard khớp → phải coi "không có kiểm tra" = mọi shard khớp.
- Kết quả Refine chỉ nằm trong bộ nhớ popup; mở lại popup chỉ thấy kết quả gốc.

## Rủi ro
- [CHƯA BIẾT] `/admin` có liệt kê đủ mọi shard hay phân trang. Nếu phân trang, phạm vi "tất cả" bị thiếu. Kiểm ở QA.
- [SUY LUẬN] Env nhiều shard + bật cột toàn bộ tag có thể vượt giới hạn chiều cao canvas (vẽ ở scale 2). Kiểm ở QA.
- Lỗi có sẵn (ngoài phạm vi trừ khi chọn): id `#st-ev-<tên>` hỏng với tên có dấu chấm; tên shard chèn vào HTML không escape; `scanInTab` (`background.js:322`) không encode URL, không bắt lỗi từng shard, không kiểm tra bị đăng xuất.
- Không có test tự động trong zip.

## Câu hỏi mở
Không còn. `/admin` có phân trang không sẽ kiểm ở QA.

## Phương án đã cân nhắc
- **Scan lại cho mỗi điều kiện:** loại, chậm và dữ liệu đã đủ sau một lần scan.
- **Phạm vi chỉ định = scan tất cả rồi lọc theo tên:** loại, chậm khi env lớn; dùng lại `verifyFetchInTab` thì nhanh mà không viết thêm phần đọc trang.
- **Kiểm tra luôn ẩn shard không khớp:** loại, vì T4 cần thấy rõ shard nào ✗.
- **Dùng Verify cho T4:** loại, Verify coi tag thừa là FAIL.
- **Chọn:** Phạm vi + Kiểm tra (✓/✗) + Lọc tiếp, scan một lần.
