---
project: "qa-scanshard-tags (ScanTag)"
project_type: "khác"     # Chrome extension MV3 (công cụ QA nội bộ)
phase: maintain
status: completed
gate: null
blocked_reason: null
cycle: 3
change_ref: null
fix_rounds: 0
release_ref: null

phases:
  prepare: completed
  analyze: approved
  design: approved
  plan: completed
  code: completed
  review: completed
  qa: approved
  deploy: completed
  maintain: not_started

approvals:
  - {gate: G1, date: 2026-12-09, cycle: 1, artifact: docs/analysis.md, sha256: 23b127e6300708803d915646ccdd2046f4c96a20711d15a98509cf27b721dcfe, scope: "yêu cầu, phạm vi, ngoài phạm vi, giả định", status: superseded}
  - {gate: G1, date: 2026-12-09, cycle: 1, artifact: docs/domain.md, sha256: 656bf43ea7907c157e946d47357b6a859afabe7483330c4252d64355b4155ba7, scope: "thuật ngữ và quy tắc", status: superseded}
  - {gate: G1, date: 2026-12-09, cycle: 1, artifact: docs/architecture.md, sha256: 085e948b8f42a6c7ace568e9ae06d7bc28a2d0d43f158342b4d9fc3e558b428b, scope: "kiến trúc: scan 1 lần lọc trong popup, MV3 JS thuần, canvas", status: superseded}
  - {gate: G1, date: 2026-12-09, cycle: 1, artifact: docs/analysis.md, sha256: a2c92c0462e57cae07ed29099b789dedb33eacb9ad394963d4a7e17dfc07ff86, scope: "bản 2: T1–T7, phạm vi tất cả/chỉ định, kiểm tra ✓/✗, lọc tiếp, ngoài phạm vi", status: valid}
  - {gate: G1, date: 2026-12-09, cycle: 1, artifact: docs/domain.md, sha256: 4f6d4cf121c6d08e299e1fbbff56b366e5370b317b112733e392638d5aee5406, scope: "bản 2: thuật ngữ phạm vi/kiểm tra/lọc tiếp/số tag", status: valid}
  - {gate: G1, date: 2026-12-09, cycle: 1, artifact: docs/architecture.md, sha256: 1071de611fc3c4e2578cf2aa3e57e513c81ddb25d5e35e21b6fbeb4a8dd96a3b, scope: "bản 2: scan 1 lần, model chung, dùng lại verifyFetchInTab, kiểm tra là cột", status: valid}
  - {gate: G1b, date: 2026-12-09, cycle: 1, artifact: docs/ui-spec.md, sha256: 34ef021613f891e744bb4dba9bf66c2a936be6351818e8536f8c626be09b0968, scope: "demo C, 100% tiếng Anh, màn hình/luồng/hệ thống thiết kế/dễ đọc; Verify giữ nguyên", status: valid}
  - {gate: G2, date: 2026-12-09, cycle: 1, artifact: docs/plan.md, sha256: e82ecc07d3e44b767ad3c166bc4bb73b160ee18ad921892bb1f2587aa8dc498c, scope: "T1–T6, file đọc/sửa/không đụng, tiêu chí, không asset, D1 = làm", status: valid}
  - {gate: G2b, date: 2026-12-09, cycle: 1, artifact: docs/prompts/, sha256: 5befc23d9548963e636f9fe10bbd45cb644140d017c4ba3c9f78b719e5853559, scope: "code-T1..T5, qa-T6 khớp plan e82ecc07", status: valid}
  - {gate: G4, date: 2026-12-09, cycle: 1, artifact: docs/qa-report.md, sha256: 0080c921306e2e52b08cd31900ea2ae2dbed6cd12df34accf8525626c10d9005, scope: "ScanTag v4.0 (ScantagExt sha a96f27689b20fd69…) — commit + push lên GitHub", status: valid}
  - {gate: G5, date: 2026-12-09, cycle: 1, artifact: docs/reports/deploy-1.md, scope: "Hoàn tất chu trình ScanTag v4.0 (commit 20101a4, GitHub public main)", status: valid}
  - {gate: G2, date: 2026-12-09, cycle: 2, artifact: docs/changes/C2-icon-update-check.md, sha256: 559a6743606159d4fce9bad588e75e6b496ace996ae069f40d7cfd3b31e6d614, scope: "C2 icon mới + báo bản mới (v4.1), gộp C1", status: valid}
  - {gate: G4, date: 2026-12-09, cycle: 2, artifact: docs/qa-report.md, sha256: 58b6fadb1a9f50d50324028b4aab1ef79085068c09d62374daffb97f593ba7bb, scope: "ScanTag v4.1 — commit + push GitHub main (public)", status: valid}
  - {gate: G5, date: 2026-12-09, cycle: 2, artifact: docs/reports/deploy-2.md, scope: "Hoàn tất chu trình 2: ScanTag v4.1 (commit 95980b0)", status: valid}
  - {gate: G2, date: 2026-12-09, cycle: 3, artifact: docs/changes/C3-version-gate.md, sha256: 6a58618da9ac52d26be4c6ad804495bdf4467f6c5d955a64e28f5150687cc9b2, scope: "C3 chặn dùng khi lệch version (v4.2)", status: valid}
  - {gate: G4, date: 2026-12-09, cycle: 3, artifact: docs/qa-report.md, sha256: 4113e3868b384cf65fa1e4c4f283637a2760964053f46095fc8877ab9eda52d2, scope: "ScanTag v4.2 — push GitHub main (người dùng: push)", status: valid}
  - {gate: G5, date: 2026-12-10, cycle: 3, artifact: docs/reports/deploy-3.md, scope: "Hoàn tất chu trình 3: ScanTag v4.2 (commit 8337f17)", status: valid}

prompts_from_plan_sha256: e82ecc07d3e44b767ad3c166bc4bb73b160ee18ad921892bb1f2587aa8dc498c
decisions:
  - {date: 2026-12-09, text: "Giữ nguyên phần scan và chụp evidence; làm mới bước công dụng (3 cách xem + lọc lần 2 + output gọn)", by: user}
  - {date: 2026-12-09, text: "'status' = dòng State trên trang shard; cần lọc theo State", by: user}
  - {date: 2026-12-09, text: "Làm gọn cả báo cáo PNG và popup; giữ quy tắc tên file", by: user}
  - {date: 2026-12-09, text: "Đồng ý dựng khung dự án; giải nén zip vào ScantagExt/, giữ zip làm bản gốc", by: user}
  - {date: 2026-12-09, text: "Đề xuất: scan một lần, lọc trong popup", by: claude-assumption}
  - {date: 2026-12-09, text: "Lọc lần 2 gồm: tag ALL/ANY, KHÔNG có tag, theo State", by: user}
  - {date: 2026-12-09, text: "git init + commit bản gốc v3.7 (4a3b002)", by: user}
  - {date: 2026-12-09, text: "Tab Verify giữ nguyên, không sửa", by: user}
  - {date: 2026-12-09, text: "G1 duyệt; người dùng yêu cầu xem demo giao diện popup và báo cáo PNG trước khi làm", by: user}
  - {date: 2026-12-09, text: "Design: bỏ lượt hỏi giao diện vì người dùng muốn xem demo ngay; mặc định giữ màu/font hiện tại, popup 420px, không thư viện UI", by: claude-assumption}
  - {date: 2026-12-09, text: "Yêu cầu bổ sung: shard chỉ định, đếm số tag, kiểm tra tag có trong shard (không ẩn shard ✗), tìm shard có tag rồi kiểm tra thêm tag khác → analysis bản 2, G1 needs_review", by: user}
  - {date: 2026-12-09, text: "G1 bản 2 duyệt", by: user}
  - {date: 2026-12-09, text: "Chốt demo C; toàn bộ UI và báo cáo PNG bằng tiếng Anh, không tiếng Việt", by: user}
  - {date: 2026-12-09, text: "G1b duyệt", by: user}
  - {date: 2026-12-09, text: "G2 duyệt; D1 = làm (scope All dùng listShardsInTab + verifyFetchInTab, bỏ scanInTab)", by: user}
  - {date: 2026-12-09, text: "G2b duyệt", by: user}
  - {date: 2026-12-09, text: "G4 duyệt: tạo git và đẩy lên GitHub (v4.0)", by: user}
  - {date: 2026-12-09, text: "G5 duyệt: hoàn tất v4.0", by: user}
  - {date: 2026-12-09, text: "C2 QA U1–U6 PASS, G4: push 4.1", by: user}
  - {date: 2026-12-09, text: "G5 chu trình 2 duyệt: v4.1 hoàn tất", by: user}
  - {date: 2026-12-09, text: "C3: người dùng chạy QA V1–V7 rồi yêu cầu push 4.2", by: user}
  - {date: 2026-12-10, text: "G5 chu trình 3 duyệt: v4.2 hoàn tất", by: user}
open_questions: []
artifacts:
  - {path: docs/analysis.md, phase: analyze}
  - {path: docs/domain.md, phase: analyze}
  - {path: docs/architecture.md, phase: analyze}
  - {path: docs/design/demo-a/index.html, phase: design}
  - {path: docs/design/demo-b/index.html, phase: design}
  - {path: docs/design/demo-c/index.html, phase: design}
  - {path: docs/ui-spec.md, phase: design}
  - {path: docs/plan.md, phase: plan}
  - {path: docs/prompts/, phase: plan}
  - {path: docs/reports/review-1.md, phase: review}
  - {path: docs/reports/review-2.md, phase: review}
  - {path: docs/qa-report.md, phase: qa}
  - {path: docs/reports/deploy-1.md, phase: deploy}
context_files: [docs/analysis.md, docs/domain.md, docs/architecture.md, docs/ui-spec.md, docs/plan.md]
current_task: null
next_task: "Maintain: chờ thay đổi mới (tồn đọng F7, N3, F2 review-4, nit)"
last_verification: {date: 2026-12-09, command: "demo C trong Browser pane: chạy T3–T6, thêm kiểm tra State, scan có tiến trình", result: "đúng như analysis bản 2; chưa xem trong Chrome của người dùng"}
updated: 2026-12-09
---

## Tóm tắt cho người đọc

- **Giai đoạn / trạng thái hiện tại:** Maintain, v4.2 hoàn tất.
- **Đang chờ:** không.
- **Hành động tiếp theo:** /vc kèm yêu cầu thay đổi mới (tồn đọng: F7, N3, nit).

## Nhật ký bàn giao

### 2026-12-10 — G5 chu trình 3
1. Giai đoạn vừa làm: G5, đóng chu trình 3 (v4.2).
2. Đầu vào và phiên bản artifact: deploy-3.md, commit 8337f17.
3. Việc đã làm: ghi duyệt G5, change_ref về null.
4. File đã tạo/sửa: state.
5. Lệnh đã chạy và kết quả thực tế: git commit/push.
6. Quyết định/giả định mới: không.
7. Blockers, rủi ro, việc chưa làm: F7, N3, F2 (review-4), nit.
8. Trạng thái workflow sau khi kết thúc: maintain, completed.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: /vc kèm yêu cầu mới.

### 2026-12-09 — Deploy chu trình 3 (v4.2)
1. Giai đoạn vừa làm: QA (người dùng chạy, yêu cầu push) → G4 → Deploy.
2. Đầu vào và phiên bản artifact: commit 8337f17.
3. Việc đã làm: commit + push v4.2; deploy-3.md.
4. File đã tạo/sửa: docs/reports/deploy-3.md, qa-report.md, state.
5. Lệnh đã chạy và kết quả thực tế: ls-remote = 8337f17; raw manifest 4.2; checkUpdate thật: 4.2 không báo, 4.1 NEW.
6. Quyết định/giả định mới: kết quả QA V1–V7 ghi theo lời người dùng (không chi tiết từng mục).
7. Blockers, rủi ro, việc chưa làm: F2 (đua hiếm, review-4).
8. Trạng thái workflow sau khi kết thúc: deploy completed, gate G5.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: duyệt G5 chu trình 3.

### 2026-12-09 — Review 4 + sửa + QA C3 (phần Claude)
1. Giai đoạn vừa làm: Review C3, sửa, QA tự động.
2. Đầu vào và phiên bản artifact: review-4.md.
3. Việc đã làm: F1 Check again có phản hồi; F3 thêm Check again ở thẻ đã tải. F2/F4 để nguyên.
4. File đã tạo/sửa: scantag.ui.js, docs/qa-report.md.
5. Lệnh đã chạy và kết quả thực tế: test ok; giả lập Check again: 3 trường hợp đúng.
6. Quyết định/giả định mới: không.
7. Blockers, rủi ro, việc chưa làm: V1–V7 trên Chrome thật; chưa commit/push.
8. Trạng thái workflow sau khi kết thúc: QA chờ người dùng.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: chạy V1–V7 → G4 → push 4.2.

### 2026-12-09 — Code C3 (chặn dùng khi lệch version, v4.2)
1. Giai đoạn vừa làm: Code chu trình 3 (G2 C3 valid).
2. Đầu vào và phiên bản artifact: docs/changes/C3-version-gate.md 6a58618d….
3. Việc đã làm: thay banner C2 bằng màn hình chặn "Update required" (Download / Download again / Check again / Reload), kiểm tra GitHub mỗi lần mở popup, bỏ Later; class st-gated ẩn mọi phần khác; manifest 4.2; README.
4. File đã tạo/sửa: ScantagExt/{scantag.ui.js, popup.css, manifest.json}, README.md. background.js không đổi.
5. Lệnh đã chạy và kết quả thực tế: test ok; node --check ok; giả lập: GitHub mới hơn → chặn; bằng → dùng được; lỗi mạng + chưa biết → dùng được; lỗi mạng + đã biết mới hơn → chặn; cache mới hơn nhưng GitHub về bằng → mở; Check again gửi 1 lần kiểm tra; Download lỗi báo lỗi; tải xong giữ hướng dẫn khi mở lại; Reload gọi runtime.reload.
6. Quyết định/giả định mới: không.
7. Blockers, rủi ro, việc chưa làm: chưa chạy Chrome thật; user 4.1 chỉ thấy banner Later với 4.2.
8. Trạng thái workflow sau khi kết thúc: review.
9. Ai hành động tiếp: Claude (review subagent).
10. Hành động kế tiếp hợp lệ: review-4 → QA người dùng → G4 → push 4.2.

### 2026-12-09 — G5 chu trình 2
1. Giai đoạn vừa làm: G5, đóng chu trình 2 (v4.1).
2. Đầu vào và phiên bản artifact: deploy-2.md, commit 95980b0.
3. Việc đã làm: ghi duyệt G5, change_ref về null.
4. File đã tạo/sửa: state.
5. Lệnh đã chạy và kết quả thực tế: git commit/push.
6. Quyết định/giả định mới: bài học — mỗi bản phát hành phải tăng version trong manifest (README).
7. Blockers, rủi ro, việc chưa làm: F7, N3, nit F4–F6 (review-3).
8. Trạng thái workflow sau khi kết thúc: maintain, completed.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: /vc kèm yêu cầu mới.

### 2026-12-09 — Deploy chu trình 2 (v4.1)
1. Giai đoạn vừa làm: QA (người dùng U1–U6 PASS) → G4 → Deploy.
2. Đầu vào và phiên bản artifact: qa-report.md 58b6fadb…, commit 95980b0.
3. Việc đã làm: commit + push v4.1; ghi deploy-2.md.
4. File đã tạo/sửa: docs/reports/deploy-2.md, qa-report.md, state.
5. Lệnh đã chạy và kết quả thực tế: ls-remote main = 95980b0; manifest GitHub 4.1; checkUpdate thật: 4.1 không báo, 4.0 báo NEW.
6. Quyết định/giả định mới: không.
7. Blockers, rủi ro, việc chưa làm: nit F4–F6 (review-3), F7/N3 cũ; user 4.0 cài tay 4.1.
8. Trạng thái workflow sau khi kết thúc: deploy completed, gate G5.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: duyệt G5 chu trình 2.

### 2026-12-09 — Review 3 + sửa + QA C2 (phần Claude)
1. Giai đoạn vừa làm: Review C2 (subagent), vòng sửa, QA tự động.
2. Đầu vào và phiên bản artifact: review-3.md.
3. Việc đã làm: sửa F1 (Download lỗi báo lỗi), F2 (lưu downloadedVer), F3 (manifest thiếu version = lỗi, ST_CHECK_UPDATE luôn trả lời). F4–F6 nit để nguyên.
4. File đã tạo/sửa: scantag.ui.js, background.js, docs/qa-report.md.
5. Lệnh đã chạy và kết quả thực tế: test ok; SW check thật ok; popup giả lập ok.
6. Quyết định/giả định mới: không.
7. Blockers, rủi ro, việc chưa làm: U1–U6 trên Chrome thật; chưa commit/push.
8. Trạng thái workflow sau khi kết thúc: QA chờ người dùng.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: chạy U1–U6 → G4 → push.

### 2026-12-09 — Code C2 (icon + báo bản mới, v4.1)
1. Giai đoạn vừa làm: Code chu trình 2 (G2 C2 valid).
2. Đầu vào và phiên bản artifact: docs/changes/C2-icon-update-check.md 559a6743….
3. Việc đã làm: icon mới (cam, tag + kính lúp) 16/32/48/128 vẽ bằng script Python; cmpVersion + test; checkUpdate trong SW (onInstalled/onStartup/alarm 6h, ST_CHECK_UPDATE, badge NEW); banner popup Download/Later/Reload + tiêu đề có version; manifest 4.1; README.
4. File đã tạo/sửa: ScantagExt/{background.js, scantag.match.js, scantag.ui.js, popup.css, manifest.json, icons/*}, tests/match.test.js, README.md (+ C1: scantag.report.js).
5. Lệnh đã chạy và kết quả thực tế: test ok; node --check ok; checkUpdate thật với GitHub (Node, chrome giả): local 4.1 vs main 4.0 → không báo; local 3.9 → badge NEW; popup giả lập: banner, Download (URL zip main), Reload, Later ẩn 24h, cùng version không hiện, dữ liệu cũ >6h tự gửi ST_CHECK_UPDATE.
6. Quyết định/giả định mới: tải về là zip nhánh main; badge đỏ chữ NEW.
7. Blockers, rủi ro, việc chưa làm: chưa chạy Chrome thật; user v4.0 phải cài tay 4.1.
8. Trạng thái workflow sau khi kết thúc: review.
9. Ai hành động tiếp: Claude (review subagent).
10. Hành động kế tiếp hợp lệ: review-3 → QA (người dùng) → G4 → push.

### 2026-12-09 — Maintain #1 (chỉnh nhỏ PNG)
1. Giai đoạn vừa làm: Maintain, thay đổi nhỏ theo yêu cầu người dùng (ảnh dev3 dư khoảng trắng phải).
2. Đầu vào và phiên bản artifact: commit 57dd748.
3. Việc đã làm: canvas rộng theo nội dung (min 480, max 1000, lề phải = lề trái 56); bỏ cờ draw thừa; State so khớp không phân biệt hoa thường (màu badge OPEN/MAINTENANCE ở PNG và popup).
4. File đã tạo/sửa: ScantagExt/scantag.report.js, ScantagExt/scantag.ui.js.
5. Lệnh đã chạy và kết quả thực tế: node --check ok; test logic ok; render thử: kiểu dev3 1000→549px, specific 3 shard 549px, show tags 1000px; OPEN xanh, MAINTENANCE cam.
6. Quyết định/giả định mới: không.
7. Blockers, rủi ro, việc chưa làm: chưa commit/push; chưa thử trên Chrome thật.
8. Trạng thái workflow sau khi kết thúc: maintain.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: duyệt commit + push / thử trên Chrome.

### 2026-12-09 — G5
1. Giai đoạn vừa làm: G5, đóng chu trình v4.0.
2. Đầu vào và phiên bản artifact: deploy-1.md, commit 20101a4 + bdb5bd9.
3. Việc đã làm: ghi duyệt G5, chuyển Maintain.
4. File đã tạo/sửa: .nin-skill/workflow-state.md.
5. Lệnh đã chạy và kết quả thực tế: git commit/push.
6. Quyết định/giả định mới: không.
7. Blockers, rủi ro, việc chưa làm: F7, N3, nit (tồn đọng); repo public.
8. Trạng thái workflow sau khi kết thúc: maintain, completed.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: /vc kèm yêu cầu thay đổi mới.

### 2026-12-09 — Deploy
1. Giai đoạn vừa làm: Deploy (G4 valid).
2. Đầu vào và phiên bản artifact: qa-report.md 0080c921…, ScantagExt a96f2768….
3. Việc đã làm: commit v4.0 (20101a4), tạo repo public Nintest01/qa-scanshard-tags, push main; ghi deploy-1.md.
4. File đã tạo/sửa: docs/reports/deploy-1.md, state.
5. Lệnh đã chạy và kết quả thực tế: gh repo create … --push → ok; ls-remote main = 20101a4; repo PUBLIC; manifest 4.0 trên GitHub.
6. Quyết định/giả định mới: repo public theo lựa chọn người dùng.
7. Blockers, rủi ro, việc chưa làm: hostname nội bộ công khai; F7, N3, nit còn mở.
8. Trạng thái workflow sau khi kết thúc: deploy completed, gate G5.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: xác nhận G5 → Maintain.

### 2026-12-09 — QA
1. Giai đoạn vừa làm: QA T6.
2. Đầu vào và phiên bản artifact: ScantagExt/ RC sha256 a96f27689b20fd691b337eaf2f2009abc6a9e0c63345c94a39db6827f7ecfe48.
3. Việc đã làm: người dùng chạy Q1–Q13 trên Chrome thật, báo "pass hết"; ghi docs/qa-report.md.
4. File đã tạo/sửa: docs/qa-report.md.
5. Lệnh đã chạy và kết quả thực tế: phần tự động PASS (xem qa-report); phần tay do người dùng chạy.
6. Quyết định/giả định mới: không.
7. Blockers, rủi ro, việc chưa làm: F7, N3, nit còn mở; chưa commit.
8. Trạng thái workflow sau khi kết thúc: qa awaiting_human_approval, gate G4.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: duyệt G4 (nêu phiên bản + môi trường) / từ chối.

### 2026-12-09 — Review 2 + QA (phần Claude)
1. Giai đoạn vừa làm: Review lại vòng sửa 1, vá N1/N2, QA phần tự động.
2. Đầu vào và phiên bản artifact: review-2.md (F1, F2, F3, F5, F8, F9 đã sửa; N1 minor, N2/N3 nit).
3. Việc đã làm: chặn Scan/Rescan chồng nhau (N1, N2); ghi docs/qa-report.md.
4. File đã tạo/sửa: ScantagExt/scantag.ui.js, docs/qa-report.md.
5. Lệnh đã chạy và kết quả thực tế: test ok, node --check ok, giả lập: 3 lần Rescan/Scan → 1 lệnh gửi.
6. Quyết định/giả định mới: không.
7. Blockers, rủi ro, việc chưa làm: Q1–Q13 cần Chrome thật; F4, F6, F7, N3 còn mở.
8. Trạng thái workflow sau khi kết thúc: qa in_progress.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: chạy QA, gửi kết quả → Claude ghi qa-report → G4.

### 2026-12-09 — Code, vòng sửa 1
1. Giai đoạn vừa làm: Code (sửa finding review-1), người dùng duyệt "Sửa luôn".
2. Đầu vào và phiên bản artifact: docs/reports/review-1.md.
3. Việc đã làm: F1 env lấy từ host, không dùng ô Env label ở tab Scan; F2 popup chờ ST_SCAN và coi trạng thái cũ là stale tới khi run.at mới (khoá nút, poll); F3 hiện lý do đọc lỗi ("could not read (HTTP 500)"); F5 scan mới xoá st_scan cũ; F8 báo lỗi khi không có State; F9 nút "‹ Back to result". Chưa sửa F4, F6, F7, nit (để QA).
4. File đã tạo/sửa: ScantagExt/scantag.ui.js, scantag.report.js, popup.css.
5. Lệnh đã chạy và kết quả thực tế: node tests/match.test.js ok; node --check 4 file ok; regex tiếng Việt 0; trang giả lập có service worker giả: env gửi đúng "design4" dù ô label "OLDENV", nút Scan khoá trong lúc scan, banner "Scanning… 2/3", kết quả mới hiện, Back to result chạy, State rỗng báo lỗi, hàng HTTP 500 hiện lý do.
6. Quyết định/giả định mới: không.
7. Blockers, rủi ro, việc chưa làm: F4, F6, F7 chờ QA trên Chrome thật.
8. Trạng thái workflow sau khi kết thúc: review lại (review-2).
9. Ai hành động tiếp: Claude (subagent review).
10. Hành động kế tiếp hợp lệ: review-2 → QA T6.

### 2026-12-09 — Review 1
1. Giai đoạn vừa làm: Review độc lập (subagent, chỉ đọc + ghi báo cáo).
2. Đầu vào và phiên bản artifact: diff 4a3b002..working tree, analysis/architecture/ui-spec/plan, prompts T1–T5.
3. Việc đã làm: kiểm tiêu chí từng task, phạm vi file, escape, API, test.
4. File đã tạo/sửa: docs/reports/review-1.md.
5. Lệnh đã chạy và kết quả thực tế: node --check, node tests/match.test.js → ok; diff file cấm sửa rỗng.
6. Quyết định/giả định mới: không.
7. Blockers, rủi ro, việc chưa làm: 2 major (F1 env label cũ, F2 race khi gửi ST_SCAN), 8 minor, 5 nit; chưa chạy Chrome thật.
8. Trạng thái workflow sau khi kết thúc: review completed, có major trong phạm vi → vòng sửa Code 1.
9. Ai hành động tiếp: người dùng xác nhận vòng sửa.
10. Hành động kế tiếp hợp lệ: sửa F1, F2 (+ minor rẻ) → review lại → QA T6.

### 2026-12-09 — Code
1. Giai đoạn vừa làm: Code T1–T5.
2. Đầu vào và phiên bản artifact: plan.md e82ecc07…, prompts 5befc23d… (G2b valid).
3. Việc đã làm: T1 logic + test; T2 doScan theo phạm vi (D1, xoá scanInTab, st_scan); T3 PNG mới; T4 tab Scan shard + CSS (xoá class Search cũ không dùng); T5 manifest 4.0.
4. File đã tạo/sửa: ScantagExt/{scantag.match.js, background.js, scantag.report.js, scantag.ui.js, popup.css, manifest.json}, tests/match.test.js.
5. Lệnh đã chạy và kết quả thực tế: node tests/match.test.js → ok; node --check 4 file → ok; regex tiếng Việt → 0; grep scanInTab/st_model/buildResult → không còn; git diff --stat chỉ 6 file trong plan. Thử popup + PNG bằng trang giả lập chrome API trong browser pane: thêm check, refine, State, NOT, Save PNG (tên design4_titans+bp-global+slb-mapv4.png), Capture (hl ok/bad đúng), Specific rỗng báo lỗi, ST_SCAN đúng payload, tab Verify hiển thị như cũ.
6. Quyết định/giả định mới: renderReportCanvas({scan, view}); đổi view thì đóng khung Capture; bấm Scan bỏ qua kết quả cũ tới khi có kết quả mới.
7. Blockers, rủi ro, việc chưa làm: chưa chạy trên Chrome thật/env thật (T6); phân trang /admin, chiều cao canvas env lớn chưa đo.
8. Trạng thái workflow sau khi kết thúc: code completed, review in_progress.
9. Ai hành động tiếp: Claude (review subagent).
10. Hành động kế tiếp hợp lệ: review → QA T6.

### 2026-12-09 — Plan bước 2
1. Giai đoạn vừa làm: Plan, sinh prompt.
2. Đầu vào và phiên bản artifact: plan.md e82ecc07… (G2 valid, có D1).
3. Việc đã làm: 5 prompt code (T1–T5) + 1 prompt QA (T6) theo khung 10 mục; đối chiếu với plan, sửa T3/T4 để giữ API renderReportCanvas(data) như plan.
4. File đã tạo/sửa: `docs/prompts/code-T1..T5.md`, `docs/prompts/qa-T6.md`.
5. Lệnh đã chạy và kết quả thực tế: shasum plan.md (khớp G2).
6. Quyết định/giả định mới: dữ liệu scan lưu `st_scan`, trạng thái xem `st_view`; đọc trang theo lô 10; ô Env label ẩn ở tab Scan nhưng giữ thẻ cho Verify.
7. Blockers, rủi ro, việc chưa làm: chưa code.
8. Trạng thái workflow sau khi kết thúc: plan awaiting_human_approval, gate G2b.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: duyệt G2b / yêu cầu sửa prompt.

### 2026-12-09 — Plan bước 1
1. Giai đoạn vừa làm: Plan bước 1.
2. Đầu vào và phiên bản artifact: G1 bản 2 + G1b (ui-spec 34ef0216…), hash khớp.
3. Việc đã làm: chia 6 task T1–T6, executor, skill, file đọc/sửa/không đụng, tiêu chí, test; danh mục asset (không có); điểm quyết định D1.
4. File đã tạo/sửa: `docs/plan.md`.
5. Lệnh đã chạy và kết quả thực tế: shasum các tài liệu đã duyệt (khớp); `node -v` = v24.21.0.
6. Quyết định/giả định mới: D1 mặc định không làm cho tới khi người dùng chọn.
7. Blockers, rủi ro, việc chưa làm: D1 chờ chọn; chưa viết prompt (đúng quy trình).
8. Trạng thái workflow sau khi kết thúc: plan awaiting_human_approval, gate G2.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: duyệt G2 (kèm D1) / yêu cầu sửa plan.

### 2026-12-09 — Design (chốt, chờ G1b)
1. Giai đoạn vừa làm: Design.
2. Đầu vào và phiên bản artifact: demo C, G1 bản 2.
3. Việc đã làm: chuyển demo C sang tiếng Anh; viết `docs/ui-spec.md` (8 mục).
4. File đã tạo/sửa: `docs/design/demo-c/index.html`, `docs/ui-spec.md`.
5. Lệnh đã chạy và kết quả thực tế: mở demo C bản tiếng Anh trong Browser pane, chạy T6 + khung Add check — hiển thị đúng.
6. Quyết định/giả định mới: UI + PNG 100% tiếng Anh (user); "Rescan" giữ các bậc và check (Claude).
7. Blockers, rủi ro, việc chưa làm: chưa hỏi giữ/xoá demo A/B (mặc định giữ).
8. Trạng thái workflow sau khi kết thúc: design awaiting_human_approval, gate G1b.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: duyệt G1b / yêu cầu sửa ui-spec.

### 2026-12-09 — Design (vòng 2, demo C)
1. Giai đoạn vừa làm: Design.
2. Đầu vào và phiên bản artifact: G1 bản 2 (analysis a2c92c04…, domain 4f6d4cf1…, architecture 1071de61…).
3. Việc đã làm: demo C (ghép A+B theo mô hình Phạm vi · Kiểm tra · Lọc tiếp), nút chạy nhanh T3–T6, báo cáo PNG mô phỏng dạng bảng có cột ✓/✗ và Số tag.
4. File đã tạo/sửa: `docs/design/demo-c/index.html`.
5. Lệnh đã chạy và kết quả thực tế: chạy T3 (4 shard, có shard không tag và shard không tồn tại), T4 (2/3), T5 (9/14), T6 (6/9), thêm kiểm tra State — kết quả đúng với dữ liệu giả.
6. Quyết định/giả định mới: chỉ làm 1 demo cho bản 2 (A/B đã là 2 hướng khám phá), lệch playbook "2–3 demo".
7. Blockers, rủi ro, việc chưa làm: chưa có ui-spec.md.
8. Trạng thái workflow sau khi kết thúc: design in_progress.
9. Ai hành động tiếp: người dùng xem demo C.
10. Hành động kế tiếp hợp lệ: chốt demo C / yêu cầu sửa → ui-spec.md → G1b.

### 2026-12-09 — Analyze (bản 2, quay lại từ Design)
1. Giai đoạn vừa làm: Analyze, xử lý yêu cầu bổ sung.
2. Đầu vào và phiên bản artifact: analysis/domain/architecture bản 1 (đã duyệt G1), yêu cầu mới của người dùng.
3. Việc đã làm: thêm 7 tình huống dùng T1–T7; mô hình Phạm vi (tất cả / chỉ định) + Kiểm tra ✓/✗ + Lọc tiếp; cột Số tag; dùng lại verifyFetchInTab cho shard chỉ định.
4. File đã tạo/sửa: `docs/analysis.md`, `docs/domain.md`, `docs/architecture.md`.
5. Lệnh đã chạy và kết quả thực tế: chỉ sửa tài liệu, tính hash.
6. Quyết định/giả định mới: phạm vi chỉ định luôn hiện đủ shard; phạm vi tất cả mặc định chỉ hiện shard khớp.
7. Blockers, rủi ro, việc chưa làm: demo A/B cũ chưa có phạm vi chỉ định (giữ làm tham chiếu, chưa xóa).
8. Trạng thái workflow sau khi kết thúc: analyze awaiting_human_approval, gate G1, approvals G1 needs_review, design not_started.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: duyệt lại G1 / yêu cầu sửa.

### 2026-12-09 — Design (vòng 1, chưa xong)
1. Giai đoạn vừa làm: Design, dựng demo.
2. Đầu vào và phiên bản artifact: G1 đã duyệt (hash trong approvals).
3. Việc đã làm: 2 demo độc lập (HTML thuần, dữ liệu giả): A "chọn chức năng trước", B "scan trước, lọc sau"; mỗi demo có popup 420px và báo cáo PNG mô phỏng.
4. File đã tạo/sửa: `docs/design/demo-a/index.html`, `docs/design/demo-b/index.html`.
5. Lệnh đã chạy và kết quả thực tế: mở cả hai trong Browser pane, chạy scan giả, lọc NOT/State, lỗi chưa đăng nhập — hiển thị đúng. Chưa mở trong Chrome của người dùng.
6. Quyết định/giả định mới: bỏ lượt hỏi giao diện (người dùng muốn xem demo ngay), giữ màu hiện tại.
7. Blockers, rủi ro, việc chưa làm: chưa có ui-spec.md; báo cáo trong demo là HTML mô phỏng, bản thật vẽ canvas.
8. Trạng thái workflow sau khi kết thúc: design in_progress.
9. Ai hành động tiếp: người dùng chọn A / B / trộn.
10. Hành động kế tiếp hợp lệ: chọn hoặc yêu cầu sửa demo → Claude viết ui-spec.md → G1b.

### 2026-12-09 — Analyze
1. Giai đoạn vừa làm: Analyze.
2. Đầu vào và phiên bản artifact: code v3.7 (commit 4a3b002), trả lời của người dùng.
3. Việc đã làm: chốt 3 cách xem, lọc State, lọc lần 2 (ALL/ANY, KHÔNG có tag, State), output gọn, giữ Verify.
4. File đã tạo/sửa: `docs/analysis.md`, `docs/domain.md`, `docs/architecture.md`.
5. Lệnh đã chạy và kết quả thực tế: chưa chạy extension.
6. Quyết định/giả định mới: làm gọn popup chỉ áp cho phần Scan [GIẢ ĐỊNH].
7. Blockers, rủi ro, việc chưa làm: `/admin` phân trang? giới hạn chiều cao canvas — kiểm ở QA.
8. Trạng thái workflow sau khi kết thúc: analyze awaiting_human_approval, gate G1.
9. Ai hành động tiếp: người dùng.
10. Hành động kế tiếp hợp lệ: duyệt G1 / yêu cầu sửa.

### 2026-12-09 — Prepare
1. Giai đoạn vừa làm: Prepare.
2. Đầu vào và phiên bản artifact: `Scantag-v3.7.zip` (manifest 3.7).
3. Việc đã làm: đọc toàn bộ code; giải nén vào `ScantagExt/` (không ghi đè); dựng `.nin-skill/`, `docs/`, `CLAUDE.md`.
4. File đã tạo/sửa: `ScantagExt/**`, `.nin-skill/workflow-state.md`, `CLAUDE.md`, `docs/analysis.md`, `docs/domain.md`, `docs/architecture.md` (bản nháp).
5. Lệnh đã chạy và kết quả thực tế: `unzip -n` thành công (20 file). Extension chưa chạy thử. Không có test.
6. Quyết định/giả định mới: xem `decisions`.
7. Blockers, rủi ro, việc chưa làm: `/admin` có phân trang không — chưa biết; chưa có git (chưa được đồng ý `git init`).
8. Trạng thái workflow sau khi kết thúc: prepare completed, analyze in_progress.
9. Ai hành động tiếp: người dùng (trả lời câu hỏi mở).
10. Hành động kế tiếp hợp lệ: trả lời câu hỏi → Claude cập nhật analysis → G1.
