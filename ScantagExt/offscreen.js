// ScanTag offscreen writer: writes evidence screenshots into the folder the user
// picked in the popup, so saving does not depend on the popup staying open.
// The folder handle is shared through the extension's IndexedDB (scantag/handles/saveDir).
// It only uses the permission that is ALREADY granted (it cannot show a prompt);
// otherwise it reports why, and the service worker falls back to Downloads.
function idbGet(key) {
  return new Promise(function (resolve, reject) {
    var open = indexedDB.open("scantag", 1);
    open.onupgradeneeded = function () {
      if (!open.result.objectStoreNames.contains("handles")) open.result.createObjectStore("handles");
    };
    open.onerror = function () { reject(open.error); };
    open.onsuccess = function () {
      var db = open.result;
      if (!db.objectStoreNames.contains("handles")) { resolve(undefined); return; }
      var req = db.transaction("handles", "readonly").objectStore("handles").get(key);
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    };
  });
}

async function writeFile(baseName, dataUrl) {
  var handle = await idbGet("saveDir");
  if (!handle) return { ok: false, reason: "no folder chosen" };
  var perm = "";
  try { perm = await handle.queryPermission({ mode: "readwrite" }); }
  catch (e) { return { ok: false, reason: "permission check failed: " + ((e && e.message) || e) }; }
  if (perm !== "granted") return { ok: false, reason: "folder permission is " + perm + " (open the popup and click Pick folder / Allow once)" };

  var blob = await (await fetch(dataUrl)).blob();
  var safe = String(baseName || "scantag.png").replace(/[\/\\:*?"<>|]+/g, "_");
  var dot = safe.lastIndexOf("."), stem = dot >= 0 ? safe.slice(0, dot) : safe, ext = dot >= 0 ? safe.slice(dot) : "";
  var name = safe, i = 1;
  while (true) { // never overwrite: "name (1).png", "name (2).png", ...
    var exists = false;
    try { await handle.getFileHandle(name, { create: false }); exists = true; } catch (e) { exists = false; }
    if (!exists) break;
    name = stem + " (" + (i++) + ")" + ext;
  }
  var fh = await handle.getFileHandle(name, { create: true });
  var w = await fh.createWritable();
  await w.write(blob);
  await w.close();
  return { ok: true, name: name, folder: handle.name };
}

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || msg.target !== "offscreen") return;
  if (msg.type === "writeFile") {
    writeFile(msg.name, msg.dataUrl)
      .then(sendResponse)
      .catch(function (e) { sendResponse({ ok: false, reason: String((e && e.message) || e) }); });
    return true;
  }
});
