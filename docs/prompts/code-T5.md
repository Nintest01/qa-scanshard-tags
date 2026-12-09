# Prompt code-T5 — Phiên bản 4.0

Executor: claude-code · Skill: không · Phụ thuộc: T4 · Nguồn: `docs/plan.md` T5

## 1. Mục tiêu
Đánh dấu bản v4.0.

## 5. Việc
1. `ScantagExt/manifest.json`: `"version": "4.0"`; `"description"` (tiếng Anh, ≤132 ký tự) mô tả: scan all or specific shards, tag checks (has / not / state), refine, PNG report, evidence capture, verify vs ticket.
2. Dòng chú thích phiên bản đầu `ScantagExt/scantag.ui.js` và `ScantagExt/background.js` → `v4.0`.

## 8. Không làm
Không đổi `permissions`, `host_permissions`, `name`, icon, mọi thứ khác trong manifest.

## 9. Tiêu chí và kiểm tra
- `node -e "JSON.parse(require('fs').readFileSync('ScantagExt/manifest.json'))"` qua; `description` ≤132 ký tự.
- T6: load unpacked không báo lỗi manifest.

## 10. File
- Sửa: `ScantagExt/manifest.json`, dòng chú thích đầu `scantag.ui.js`, `background.js`.
- Không đụng: mọi thứ khác.
- Báo cáo: diff.
