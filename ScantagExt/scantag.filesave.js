/*
 * scantag.filesave.js — "Save to folder" like CalCheck.
 * Uses the File System Access API to let the user pick a real directory once;
 * the handle is persisted in IndexedDB and re-authorized on demand. Falls back
 * to Chrome Downloads when no folder is chosen (handled by the UI).
 *
 * Note: the directory handle lives in THIS page (popup). Files must be written
 * from here, so folder-mode capture returns image data to the popup to write.
 */
window.STFiles = (function () {
  "use strict";
  var DB = "scantag", STORE = "handles", KEY = "saveDir";

  function idb() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode, fn) {
    return idb().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction(STORE, mode), store = t.objectStore(STORE), out;
        out = fn(store);
        t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  function put(k, v) { return tx("readwrite", function (s) { s.put(v, k); }); }
  function get(k) { return tx("readonly", function (s) { return s.get(k); }); }
  function del(k) { return tx("readwrite", function (s) { s.delete(k); }); }

  var supported = typeof window.showDirectoryPicker === "function";

  async function pick() {
    var h = await window.showDirectoryPicker({ mode: "readwrite" });
    await put(KEY, h);
    return h;
  }
  async function restore() {
    try { return (await get(KEY)) || null; } catch (e) { return null; }
  }
  async function ensurePermission(h) {
    if (!h) return false;
    if ((await h.queryPermission({ mode: "readwrite" })) === "granted") return true;
    return (await h.requestPermission({ mode: "readwrite" })) === "granted";
  }
  async function clear() { try { await del(KEY); } catch (e) {} }

  async function writeFile(h, filename, blob) {
    // sanitize + de-duplicate (append " (n)") like CalCheck's writeToDir
    var safe = String(filename).replace(/[\/\\:*?"<>|]+/g, "_");
    var dot = safe.lastIndexOf("."), stem = dot >= 0 ? safe.slice(0, dot) : safe, ext = dot >= 0 ? safe.slice(dot) : "";
    var name = safe, i = 1;
    while (true) {
      var exists = false;
      try { await h.getFileHandle(name, { create: false }); exists = true; } catch (e) { exists = false; }
      if (!exists) break;
      name = stem + " (" + (i++) + ")" + ext;
    }
    var fh = await h.getFileHandle(name, { create: true });
    var w = await fh.createWritable();
    await w.write(blob);
    await w.close();
    return name;
  }
  function dataUrlToBlob(dataUrl) { return fetch(dataUrl).then(function (r) { return r.blob(); }); }

  return {
    supported: supported,
    pick: pick, restore: restore, ensurePermission: ensurePermission,
    clear: clear, writeFile: writeFile, dataUrlToBlob: dataUrlToBlob
  };
})();
