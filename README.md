# ScanTag — KM Shard Tag Scanner

Chrome extension (MV3) for QA: scan KM Admin shards with their State and shard tags, filter with checks
(has all / has any / NOT has / State), refine step by step, save a PNG report, capture evidence screenshots,
and verify shards against a ticket list.

## Install
1. Download this repo (Code → Download ZIP) and unzip it.
2. Open `chrome://extensions`, turn on **Developer mode**.
3. Remove any older ScanTag, then **Load unpacked** → pick the `ScantagExt` folder.
4. Open a KM Admin tab (or paste an env link in the popup) and click the ScanTag icon.

## Update
From v4.1 the extension checks GitHub when Chrome starts and every 6 hours.
When a newer version is on `main`, the icon shows **NEW** and the popup shows
`Update available: vX (you have vY)`.

1. Click **Download** (gets `ScanTag-main.zip`).
2. Unzip it and copy its `ScantagExt` folder over your current `ScantagExt` folder.
3. Click **Reload** in the popup (or the reload button in `chrome://extensions`).

The popup title shows the installed version (`ScanTag v4.1`).
Users on v4.0 or older have no update check: install v4.1 once by hand.

## Releasing (admin)
- **Every push of a new version to `main` must bump `"version"` in `ScantagExt/manifest.json`**
  (for example 4.1 → 4.2). Users are only told about an update when that number goes up.
- GitHub caches the file for about 5 minutes, so users see the update a few minutes after the push.
- The repo must stay public, otherwise the check fails silently.

## Develop
- No build step, no dependencies. Logic self-check: `node tests/match.test.js`.
- Design and workflow docs are in `docs/`.
