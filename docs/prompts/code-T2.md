# Prompt code-T2 — Scan theo phạm vi (service worker) + D1

Executor: claude-code · Skill: không · Phụ thuộc: không (song song T1) · Nguồn: `docs/plan.md` T2, D1

## 1. Bối cảnh và mục tiêu
Scan v4 có 2 phạm vi: **All** (mọi shard ở `/admin`) và **Specific** (tên người dùng gõ). Cả hai đọc trang shard bằng hàm có sẵn `verifyFetchInTab` (D1 đã chọn), bỏ `scanInTab`. Service worker chỉ lưu dữ liệu thô; lọc nằm ở popup (T1/T4).

## 2. Tech stack
`ScantagExt/background.js`, MV3 service worker, JS ES5 như file hiện tại. API: `chrome.tabs`, `chrome.scripting.executeScript`, `chrome.storage.session`.

## 3. Dữ liệu
- Tin nhắn vào: `{ type: "ST_SCAN", origin, env, scopeType: "all" | "picked", names: string[] }` (`names` chỉ khi picked, đã chuẩn hoá, không trùng).
- Lưu: `chrome.storage.session.st_scan = { env, origin, scopeType, shards, at: Date.now() }`. `shards` theo đúng thứ tự `/admin` (All) hoặc thứ tự người dùng gõ (picked). Mỗi phần tử: kết quả `verifyFetchInTab` (`{name, state, tags, found, reason?}`); bỏ trường `login`.
- **Xoá** khoá cũ `st_model` ở mọi chỗ (`doScan`, `ST_CLEAR_RUN`).

## 5–6. Luồng `doScan(msg)`
1. `setRun({ phase: "scanning", active: true, current: "reading shard list", env })`, `keepAlive(true)`.
2. Mở tab nền `origin + "/admin"` (`active:false`), `waitForComplete`; URL chứa `/login` → lỗi `Not logged in — sign in to the env, then scan again.`
3. Inject `scantag.parse.js` một lần.
4. Tên shard: picked → `msg.names`; all → gọi `listShardsInTab` (có sẵn) qua `executeScript`; `login` → lỗi như bước 2; 0 tên → lỗi `No shards found on /admin — check the page.`
5. `RUN.total = names.length`. Đọc theo **lô 10 tên**: mỗi lô `executeScript({ func: verifyFetchInTab, args: [lô] })`; có phần tử `login:true` → lỗi như bước 2; nối kết quả; `RUN.done += lô.length`, `RUN.current = tên cuối của lô`, `persistRun()`.
6. Lưu `st_scan`; `setRun({ phase: "scandone", active: false, done: total, total, env })`.
7. Lỗi → `setRun({ phase: "scanerror", active: false, error })`. `finally`: đóng tab, `keepAlive(false)`, gửi `ST_SCAN_DONE` (giữ như cũ).
- **Xoá hàm `scanInTab`.** Không còn gọi `__STMatch.buildResult` / `normTags` trong `doScan`.

### `runEvidence`
- Nhận `msg.hl = { ok: [], bad: [] }` thay `msg.tags`; truyền `msg.hl` vào `captureShard(...)` (hàm `hlSelect` đã hỗ trợ object). Không sửa gì khác trong `runEvidence`.

### Router
- `ST_CLEAR_RUN` scope `"search"` → xoá `st_scan` và `st_view` (thay `st_model`). Phần còn lại giữ nguyên.

## 7. Chuỗi hiển thị
Mọi chuỗi lỗi / `note()` mới bằng tiếng Anh.

## 8. Không làm
Không sửa: `verifyFetchInTab`, `listShardsInTab`, `listShards`, `runVerify`, `captureShard`, `debuggerShotBlock`, `html2canvasShot`, `saveImage`, `dbg*`, `shotSizeOk`, `shotTiled`, offscreen. Không đổi `importScripts` (T1 vẫn export `__STMatch`). Không đổi manifest.

## 9. Tiêu chí và kiểm tra
- `node --check ScantagExt/background.js` qua.
- `grep -n "scanInTab\|st_model\|buildResult" ScantagExt/background.js` → không còn kết quả.
- `git diff ScantagExt/background.js` chỉ chạm `doScan`, xoá `scanInTab`, `runEvidence` (dòng hl), router `ST_CLEAR_RUN`.
- Thử thật ở T6: picked 3 tên (1 sai) → 3 phần tử, cái sai `found:false`; All đủ shard; đăng xuất → lỗi rõ; Verify chạy như v3.7.

## 10. File
- Đọc: `ScantagExt/background.js`, `docs/analysis.md` (Phát hiện từ code), `docs/plan.md` T2.
- Sửa: `ScantagExt/background.js` (chỉ các phần trên).
- Không đụng: mọi file khác.
- Báo cáo: tóm tắt diff theo hàm, output 2 lệnh kiểm ở mục 9.
