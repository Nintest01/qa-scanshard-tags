# Deploy 3 — ScanTag v4.2 (chu trình 3, C3)

Ngày: 2026-12-09 · Duyệt G4: "push"

| Mục | Nội dung |
|---|---|
| Môi trường đích | GitHub public `Nintest01/qa-scanshard-tags`, nhánh `main` |
| Bản phát hành | commit `8337f17` (manifest 4.2) |
| Smoke test | `git ls-remote origin main` = 8337f17 ✔ · manifest raw trên GitHub = 4.2 ✔ · `checkUpdate()` thật: local 4.2 → không báo, local 4.1 → NEW ✔ |
| Rollback | `git revert 8337f17` rồi push với version cao hơn (vd 4.3) để user không bị chặn ngược |
| Ghi chú | User 4.1 thấy banner có Later; user 4.0 không được báo; từ 4.2 trở đi bị chặn tới khi cập nhật |
