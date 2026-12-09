# Domain — ScanTag

- **Env:** một môi trường KM Admin, host `admin-remix-<env>.<region>.km.globalworldwide.com`. Nhãn env lấy từ phần đầu host (`parseEnv`).
- **Shard:** một mục trong danh sách `/admin` (link `/admin/shards/<name>`). Trang chi tiết có các dòng `Name`, `State`, `Shard Tags`.
- **State:** giá trị dòng `State` trên trang shard (người dùng gọi là "status"). Tập giá trị chưa biết trước; lấy từ kết quả scan.
- **Shard tag:** một chip `.MuiChip-label` trong dòng `Shard Tags`. So khớp **EXACT, phân biệt hoa thường**.
- **ALL / ANY:** shard có tất cả tag (AND) / có ít nhất một tag (OR).
- **Refine (lọc lần 2):** áp điều kiện mới lên danh sách shard đang khớp; điều kiện cộng dồn bằng AND giữa các lần lọc.
- **Evidence:** ảnh chụp khối Name → Shard Tags trên trang shard, các tag liên quan được tô viền.
- **Verify:** so shard với danh sách tag trong ticket (bắt buộc / không được có / thừa) → PASS/FAIL. Số phận trong bản mới: chưa quyết định.
