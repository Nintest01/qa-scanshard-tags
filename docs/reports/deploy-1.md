# Deploy 1 — ScanTag v4.0

Ngày: 2026-12-09 · Duyệt G4: "tạo git và up vô git" (v4.0, commit + push GitHub)

| Mục | Nội dung |
|---|---|
| Môi trường đích | GitHub, repo **public** `Nintest01/qa-scanshard-tags`, nhánh `main` (người dùng chọn Public, đã được báo code có hostname nội bộ) |
| Bản phát hành | commit `20101a4` (ScantagExt sha256 cây file a96f2768…) |
| Lệnh | `git commit` · `gh repo create qa-scanshard-tags --public --source . --remote origin --push` |
| Secrets | Không có trong repo (đã grep gho_/password/token/secret: chỉ trùng tên biến) |
| Migration | Không áp dụng |
| Rollback | Dùng bản v3.7: `git checkout 4a3b002 -- ScantagExt` hoặc `Scantag-v3.7.zip`; gỡ repo: chuyển Private / xoá trên GitHub (người dùng tự làm) |
| Smoke test | `git ls-remote origin main` = 20101a4 ✔ · repo PUBLIC, default branch main ✔ · `manifest.json` trên GitHub version 4.0 ✔ |
| Cài đặt | Người dùng tải repo → `chrome://extensions` → Load unpacked `ScantagExt/` |

Còn mở: F7, N3, nit F10–F14 (xem docs/reports/review-1.md, review-2.md).
