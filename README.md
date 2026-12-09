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
Every time the popup opens, ScanTag compares its version with `ScantagExt/manifest.json` on `main`
(the service worker also checks when Chrome starts and every 6 hours, and shows **NEW** on the icon).
If GitHub has a newer version, the popup shows only **Update required** until you update:

1. Click **Download** (gets `ScanTag-main.zip`).
2. Unzip it and copy its `ScantagExt` folder over your current `ScantagExt` folder.
3. Click **Reload** in the popup (or the reload button in `chrome://extensions`).

If GitHub cannot be reached (offline, GitHub down) the tool is not blocked.
The popup title shows the installed version (`ScanTag v4.2`).
v4.1 only shows an update banner with **Later**; v4.0 or older has no check at all: install the new version by hand once.

## Releasing (admin)
- **Every push of a new version to `main` must bump `"version"` in `ScantagExt/manifest.json`**
  (for example 4.2 → 4.3). Users are only told about an update, and blocked until they install it, when that number goes up.
- A version pushed by mistake blocks everyone until they download it; fix it by pushing the right code with an even higher version.
- GitHub caches the file for about 5 minutes, so users see the update a few minutes after the push.
- The repo must stay public, otherwise the check fails silently.

## Develop
- No build step, no dependencies. Logic self-check: `node tests/match.test.js`.
- Design and workflow docs are in `docs/`.
