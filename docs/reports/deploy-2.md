# Deploy 2 — ScanTag v4.1 (chu trình 2, C2 + C1)

Ngày: 2026-12-09 · Duyệt G4: "PASS, push 4.1"

| Mục | Nội dung |
|---|---|
| Môi trường đích | GitHub public `Nintest01/qa-scanshard-tags`, nhánh `main` |
| Bản phát hành | commit `95980b0` (manifest 4.1) |
| Lệnh | `git commit` · `git push` |
| Smoke test | `git ls-remote origin main` = 95980b0 ✔ · manifest trên GitHub (API và raw) = 4.1 ✔ · `checkUpdate()` thật: local 4.1 → không báo, local 4.0 → NEW ✔ |
| Rollback | `git revert 95980b0` rồi push (user đang dùng 4.1 không bị báo ngược vì chỉ báo khi số lớn hơn) |
| Ghi chú | User v4.0 phải tự cài 4.1 một lần; từ 4.1 trở đi admin tăng version khi push là user được báo |
