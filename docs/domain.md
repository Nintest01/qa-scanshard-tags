# Domain — ScanTag

- **Env:** một môi trường KM Admin, host `admin-remix-<env>.<region>.km.globalworldwide.com`. Nhãn env lấy từ phần đầu host (`parseEnv`).
- **Shard:** một mục trong danh sách `/admin` (link `/admin/shards/<name>`). Trang chi tiết có các dòng `Name`, `State`, `Shard Tags`.
- **State:** giá trị dòng `State` trên trang shard (người dùng gọi là "status"). Tập giá trị chưa biết trước; lấy từ kết quả scan.
- **Shard tag:** một chip `.MuiChip-label` trong dòng `Shard Tags`. So khớp **EXACT, phân biệt hoa thường**.
- **ALL / ANY:** shard có tất cả tag (AND) / có ít nhất một tag (OR).
- **Phạm vi:** tập shard đang xét — *tất cả* shard của env, hoặc *shard chỉ định* (danh sách tên người dùng gõ).
- **Kiểm tra:** một điều kiện (ALL / ANY / KHÔNG có tag / State là) chấm ✓/✗ cho từng shard trong phạm vi, kèm tóm tắt "X/N shard". Phạm vi chỉ định luôn hiện đủ shard; phạm vi tất cả mặc định chỉ hiện shard khớp.
- **Lọc tiếp (Refine):** lấy các shard đang khớp làm phạm vi mới rồi kiểm tra tiếp; nhiều bậc, quay lại được.
- **Số tag:** số chip trong dòng Shard Tags của shard.
- **Evidence:** ảnh chụp khối Name → Shard Tags trên trang shard, các tag liên quan được tô viền.
- **Verify:** so shard với danh sách tag trong ticket (bắt buộc / không được có / thừa) → PASS/FAIL. Giữ nguyên trong bản mới.
