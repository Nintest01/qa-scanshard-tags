/*
 * background.js — ScanTag service worker (v4.1).
 * Scan + evidence capture run HERE (survive popup close / tab switch).
 *
 * Capture recipe ported from CalCheck v2.20 (chrome.debugger / CDP):
 *   - one background work tab; debugger attached EARLY, wait for the "debugging" banner
 *     to land and the viewport to stop changing, then LOCK viewport + DPR for the run;
 *   - never activate the tab (no flicker); warm-up shot once;
 *   - per shard: measure block -> clip screenshot (scale 1, no captureBeyondViewport)
 *     -> re-measure; reject moved / wrong-size / tiled images; up to 3 tries;
 *   - block taller than the viewport -> viewport is enlarged (not scrolled);
 *   - last resort: html2canvas (tab briefly activated).
 * Saving: chosen folder via an offscreen writer (no popup needed), else Downloads.
 */
importScripts("scantag.match.js", "scantag.verify.js", "scantag.vreport.js");

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function sanitizeFolder(f) { return !f ? "" : String(f).replace(/\\/g, "/").replace(/\.\.+/g, "").replace(/[<>:"|?*]/g, "").replace(/^\/+|\/+$/g, "").trim(); }
function withFolder(folder, name) { var f = sanitizeFolder(folder); return f ? f + "/" + name : name; }
function errMsg(e) { return (e && e.message) ? e.message : String(e); }

// ---------------- run state (mirrored to storage.session) ----------------
function blankRun() { return { phase: "idle", active: false, done: 0, total: 0, current: "", saved: 0, failed: 0, folder: "", env: "", error: "", saveNote: "", notes: [], kind: "", verdict: null, files: [], at: 0 }; }
var RUN = blankRun();
function snapshot() { return JSON.parse(JSON.stringify(RUN)); }
function persistRun() { try { chrome.storage.session.set({ st_run: snapshot() }); } catch (e) {} }
function setRun(o) { RUN = Object.assign(blankRun(), { at: Date.now() }, o); persistRun(); }
// log line: kept in RUN.notes (restored when the popup reopens) + pushed live to the status line
function note(msg) {
  var d = new Date(), z = function (n) { return String(n).padStart(2, "0"); };
  RUN.notes.push(z(d.getHours()) + ":" + z(d.getMinutes()) + ":" + z(d.getSeconds()) + " " + msg);
  if (RUN.notes.length > 400) RUN.notes.shift();
  persistRun();
  try { chrome.runtime.sendMessage({ type: "ST_PROGRESS", msg: msg }).catch(function () {}); } catch (e) {}
}

try { chrome.alarms.onAlarm.addListener(function () { /* wake only */ }); } catch (e) {}
function keepAlive(on) { try { if (on) chrome.alarms.create("st-keepalive", { periodInMinutes: 0.4 }); else chrome.alarms.clear("st-keepalive"); } catch (e) {} }

function waitForComplete(tabId, timeoutMs) {
  return new Promise(function (resolve) {
    var done = false;
    function finish() { if (!done) { done = true; chrome.tabs.onUpdated.removeListener(l); resolve(); } }
    function l(id, info) { if (id === tabId && info.status === "complete") finish(); }
    chrome.tabs.onUpdated.addListener(l);
    setTimeout(finish, timeoutMs || 12000);
  });
}

// ---------------- debugger (CDP) ----------------
var dbgTab = null, dbgWarm = null, dbgLock = null, lastAttachErr = "";
var CAP = null;
function capReset() { CAP = { method: "", tries: 0, reason: "", img: "", viewport: "", tile: "", notes: [] }; }
var PAD = 8;

async function dbgDetach() {
  if (dbgTab == null) return;
  var t = dbgTab, T = { tabId: t };
  dbgTab = null; dbgWarm = null; dbgLock = null;
  try { await chrome.debugger.sendCommand(T, "Emulation.clearDeviceMetricsOverride", {}); } catch (e) {}
  try { await chrome.debugger.detach({ tabId: t }); } catch (e) {}
}
async function dbgAttach(tabId) {
  if (dbgTab === tabId) return true;
  if (dbgTab != null) await dbgDetach();
  try { await chrome.debugger.attach({ tabId: tabId }, "1.3"); }
  catch (e) {
    if (!/already attached/i.test(errMsg(e))) { dbgTab = null; lastAttachErr = errMsg(e); return false; }
  }
  try { await chrome.debugger.sendCommand({ tabId: tabId }, "Page.enable", {}); } catch (e) {}
  dbgTab = tabId; dbgWarm = null; lastAttachErr = ""; return true;
}
try { chrome.debugger.onDetach.addListener(function (src) { if (src && src.tabId === dbgTab) { dbgTab = null; dbgWarm = null; dbgLock = null; } }); } catch (e) {}

async function dbgEval(T, expr) {
  var ev = await chrome.debugger.sendCommand(T, "Runtime.evaluate", { expression: expr, returnByValue: true });
  var v = ev && ev.result ? ev.result.value : null;
  try { return v ? JSON.parse(v) : null; } catch (e) { return null; }
}
// wait until the viewport size stops changing (the debugging banner resizes it after attach)
async function dbgStable(T, maxMs) {
  var prev = null, same = 0, t0 = Date.now();
  while (Date.now() - t0 < (maxMs || 3000)) {
    var v = null; try { v = await dbgEval(T, "JSON.stringify({w:window.innerWidth,h:window.innerHeight})"); } catch (e) {}
    if (v && prev && v.w === prev.w && v.h === prev.h) { if (++same >= 2) return true; } else same = 0;
    prev = v; await sleep(150);
  }
  return false;
}
// attach at the start of the run, let the banner land, then lock viewport + DPR for the whole run
async function dbgEarly(tabId) {
  try {
    if (!(await dbgAttach(tabId))) return false;
    var T = { tabId: tabId };
    await sleep(900); await dbgStable(T, 2500);
    var v = await dbgEval(T, "JSON.stringify({w:window.innerWidth,h:window.innerHeight,dpr:window.devicePixelRatio||1})");
    if (v && v.w && v.h) {
      await chrome.debugger.sendCommand(T, "Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: v.dpr, mobile: false });
      dbgLock = { w: v.w, h: v.h, dpr: v.dpr };
      await sleep(300);
    }
    return true;
  } catch (e) { lastAttachErr = errMsg(e); return dbgTab === tabId; }
}

// ---------------- page expressions (run via Runtime.evaluate) ----------------
var ROWFOR = "function rowFor(l){var c=document.querySelectorAll('th,td,div');for(var i=0;i<c.length;i++){if(c[i].children.length===0&&c[i].textContent.trim()===l)return c[i].closest('tr');}return null;}";
// rect of the Name -> Shard Tags block (document coords) + viewport info
var MEASURE = "(function(){" + ROWFOR +
  "var n=rowFor('Name'),t=rowFor('Shard Tags');if(!n||!t)return 'null';" +
  "var a=n.getBoundingClientRect(),b=t.getBoundingClientRect();" +
  "var l=Math.min(a.left,b.left),r=Math.max(a.right,b.right);" +
  "return JSON.stringify({x:l+window.scrollX,y:a.top+window.scrollY,w:r-l,h:b.bottom-a.top,vw:window.innerWidth,vh:window.innerHeight,dpr:window.devicePixelRatio||1});})()";
// outline + tint every chip whose exact text is one of the searched tags
function hlExpr(tags) {
  return "(function(tags){var set={};tags.forEach(function(t){set[t]=1;});var chips=document.querySelectorAll('.MuiChip-label'),n=0;" +
    "for(var i=0;i<chips.length;i++){var lb=chips[i],ch=lb.closest('.MuiChip-root')||lb;if(set[lb.textContent.trim()]){" +
    "ch.style.outline='3px solid #b5451b';ch.style.outlineOffset='1px';ch.style.background='#ffe6d8';ch.style.borderRadius='14px';n++;}}" +
    "return JSON.stringify(n);})(" + JSON.stringify(tags) + ")";
}
// verify mode: green = required & present, red = must-not-have still present / extra tag
function hlVerifyExpr(ok, bad) {
  return "(function(ok,bad){var o=Object.create(null),b=Object.create(null);ok.forEach(function(t){o[t]=1;});bad.forEach(function(t){b[t]=1;});" +
    "var chips=document.querySelectorAll('.MuiChip-label'),n=0;for(var i=0;i<chips.length;i++){var lb=chips[i],ch=lb.closest('.MuiChip-root')||lb,t=lb.textContent.trim();" +
    "if(b[t]){ch.style.outline='3px solid #c0392b';ch.style.outlineOffset='1px';ch.style.background='#fdece9';ch.style.borderRadius='14px';n++;}" +
    "else if(o[t]){ch.style.outline='3px solid #0f8a4d';ch.style.outlineOffset='1px';ch.style.background='#e7f6ee';ch.style.borderRadius='14px';n++;}}" +
    "return JSON.stringify(n);})(" + JSON.stringify(ok) + "," + JSON.stringify(bad) + ")";
}
function hlSelect(hl) { return Array.isArray(hl) ? hlExpr(hl) : hlVerifyExpr(hl.ok || [], hl.bad || []); }
var SCROLL0 = "(function(){window.scrollTo(0,0);return JSON.stringify(1);})()";

// ---------------- image validation (ported from CalCheck) ----------------
async function shotSizeOk(dataUrl, w, h, dpr) {
  try {
    var bmp = await createImageBitmap(await (await fetch(dataUrl)).blob());
    if (CAP) CAP.img = bmp.width + "x" + bmp.height;
    var near = function (a, b) { return Math.abs(a - b) <= Math.max(4, b * 0.02); };
    return (near(bmp.width, w * dpr) && near(bmp.height, h * dpr)) || (near(bmp.width, w) && near(bmp.height, h));
  } catch (e) { return false; }
}
// a duplicated (tiled) capture has identical left/right or top/bottom halves
async function shotTiled(dataUrl) {
  try {
    var bmp = await createImageBitmap(await (await fetch(dataUrl)).blob());
    var W = 96, H = 96, c = new OffscreenCanvas(W, H), x = c.getContext("2d");
    x.drawImage(bmp, 0, 0, W, H);
    var d = x.getImageData(0, 0, W, H).data, at = function (i, j) { return (j * W + i) * 4; };
    var diff = function (p, q) { return (Math.abs(d[p] - d[q]) + Math.abs(d[p + 1] - d[q + 1]) + Math.abs(d[p + 2] - d[q + 2])) / 3; };
    var lr = 0, tb = 0, n1 = 0, n2 = 0;
    for (var j = 0; j < H; j++) for (var i = 0; i < W / 2; i++) { lr += diff(at(i, j), at(i + W / 2, j)); n1++; }
    for (var j2 = 0; j2 < H / 2; j2++) for (var i2 = 0; i2 < W; i2++) { tb += diff(at(i2, j2), at(i2, j2 + H / 2)); n2++; }
    lr /= n1; tb /= n2;
    if (CAP) CAP.tile = lr.toFixed(1) + "/" + tb.toFixed(1);
    return lr < 1.5 || tb < 1.5;
  } catch (e) { return false; }
}

// ---------------- primary capture: CDP ----------------
async function debuggerShotBlock(tabId, hl) {
  CAP.method = "debugger";
  if (!(await dbgAttach(tabId))) { CAP.reason = "debugger attach failed" + (lastAttachErr ? ": " + lastAttachErr : ""); return ""; }
  var T = { tabId: tabId }, overridden = false;
  try {
    try { await dbgEval(T, SCROLL0); } catch (e) {}
    // wait for the table to be on screen
    var m = null, t0 = Date.now();
    while (Date.now() - t0 < 8000) { m = await dbgEval(T, MEASURE); if (m && m.w > 0 && m.h > 0) break; m = null; await sleep(300); }
    if (!m) { CAP.reason = "Name / Shard Tags rows not found (page not loaded or layout changed)"; return ""; }
    var nHl = 0; try { nHl = await dbgEval(T, hlSelect(hl)); } catch (e) {}
    CAP.notes.push("highlighted " + nHl + " chip(s)");
    CAP.viewport = Math.round(m.vw) + "x" + Math.round(m.vh) + " @" + m.dpr + "x" + (dbgLock ? " locked" : "");

    // block lower than the viewport -> enlarge the viewport instead of scrolling
    var need = Math.ceil(m.y + m.h + PAD + 8);
    if (need > m.vh) {
      var H = need + 16;
      await chrome.debugger.sendCommand(T, "Emulation.setDeviceMetricsOverride", { width: dbgLock ? dbgLock.w : Math.ceil(m.vw), height: H, deviceScaleFactor: dbgLock ? dbgLock.dpr : 0, mobile: false });
      overridden = true; CAP.notes.push("viewport enlarged to " + H + "px");
      await sleep(450); await dbgStable(T, 2000);
      m = await dbgEval(T, MEASURE);
      if (!m || !m.w || !m.h) { CAP.reason = "block not found after enlarging viewport"; return ""; }
    }
    if (dbgWarm !== tabId) { // first frame of a never-shown tab is unreliable: take one and discard it
      try { await chrome.debugger.sendCommand(T, "Page.captureScreenshot", { format: "png" }); } catch (e) {}
      dbgWarm = tabId; await sleep(250);
    }
    for (var attempt = 0; attempt < 3; attempt++) {
      CAP.tries = attempt + 1;
      if (attempt > 0) note("  capture retry " + (attempt + 1) + "/3 (" + CAP.reason + ")");
      await dbgStable(T, 2500);
      var m1 = await dbgEval(T, MEASURE);
      if (!m1 || !m1.w || !m1.h) { CAP.reason = "block not found"; return ""; }
      var x0 = Math.max(0, Math.floor(m1.x - PAD)), y0 = Math.max(0, Math.floor(m1.y - PAD));
      var x1 = Math.min(Math.floor(m1.vw), Math.ceil(m1.x + m1.w + PAD)), y1 = Math.min(Math.floor(m1.vh), Math.ceil(m1.y + m1.h + PAD));
      var clip = { x: x0, y: y0, width: x1 - x0, height: y1 - y0, scale: 1 };
      if (clip.width < 20 || clip.height < 20) { CAP.reason = "block too small / off-screen (" + clip.width + "x" + clip.height + ")"; await sleep(350); continue; }
      if (m1.y + m1.h > m1.vh + 1) CAP.notes.push("block taller than viewport — image cropped");
      var shot = await chrome.debugger.sendCommand(T, "Page.captureScreenshot", { format: "png", clip: clip });
      var m2 = await dbgEval(T, MEASURE);
      var moved = !m2 || Math.abs(m2.x - m1.x) > 1 || Math.abs(m2.y - m1.y) > 1 || Math.abs(m2.w - m1.w) > 1 || Math.abs(m2.h - m1.h) > 1;
      if (!shot || !shot.data) { CAP.reason = "empty capture"; await sleep(350); continue; }
      if (moved) { CAP.reason = "block moved during capture"; await sleep(350); continue; }
      var url = "data:image/png;base64," + shot.data;
      if (!(await shotSizeOk(url, clip.width, clip.height, m1.dpr))) { CAP.reason = "wrong image size " + CAP.img; await sleep(350); continue; }
      if (await shotTiled(url)) { CAP.reason = "tiled image rejected"; await sleep(350); continue; }
      CAP.reason = attempt > 0 ? CAP.reason + " -> ok on try " + (attempt + 1) : "";
      return url;
    }
    return "";
  } catch (e) { CAP.reason = "error: " + errMsg(e); return ""; }
  finally {
    if (overridden) {
      try {
        if (dbgLock) await chrome.debugger.sendCommand(T, "Emulation.setDeviceMetricsOverride", { width: dbgLock.w, height: dbgLock.h, deviceScaleFactor: dbgLock.dpr, mobile: false });
        else await chrome.debugger.sendCommand(T, "Emulation.clearDeviceMetricsOverride", {});
      } catch (e) {}
    }
  }
}

// ---------------- last resort: html2canvas (tab briefly active) ----------------
function renderBlockInPage(hl) {
  return (async function () {
    function rowFor(label) {
      var c = document.querySelectorAll("th, td, div");
      for (var i = 0; i < c.length; i++) if (c[i].children.length === 0 && c[i].textContent.trim() === label) return c[i].closest("tr");
      return null;
    }
    var isArr = Array.isArray(hl), okS = {}, badS = {};
    (isArr ? hl : (hl.ok || [])).forEach(function (t) { okS[t] = true; });
    if (!isArr) (hl.bad || []).forEach(function (t) { badS[t] = true; });
    var chips = document.querySelectorAll(".MuiChip-label");
    for (var i = 0; i < chips.length; i++) {
      var lb = chips[i], ch = lb.closest(".MuiChip-root") || lb, tx = lb.textContent.trim();
      var col = badS[tx] ? ["#c0392b", "#fdece9"] : okS[tx] ? (isArr ? ["#b5451b", "#ffe6d8"] : ["#0f8a4d", "#e7f6ee"]) : null;
      if (col) { ch.style.outline = "3px solid " + col[0]; ch.style.outlineOffset = "1px"; ch.style.background = col[1]; ch.style.borderRadius = "14px"; }
    }
    var nameRow = rowFor("Name"), tagRow = rowFor("Shard Tags");
    var target = (tagRow && tagRow.closest("table")) || (nameRow && nameRow.closest("table")) || document.body;
    if (typeof window.html2canvas !== "function") return { err: "html2canvas not loaded" };
    var full;
    try { full = await window.html2canvas(target, { backgroundColor: "#ffffff", scale: 2, logging: false, useCORS: true }); }
    catch (e) { return { err: "html2canvas: " + (e && e.message ? e.message : e) }; }
    var sc = 2, tRect = target.getBoundingClientRect();
    var top = nameRow ? Math.max(0, nameRow.getBoundingClientRect().top - tRect.top) : 0;
    var bot = tagRow ? Math.min(full.height / sc, tagRow.getBoundingClientRect().bottom - tRect.top) : full.height / sc;
    var cw = full.width, chh = Math.max(1, Math.round((bot - top) * sc));
    var out = document.createElement("canvas"); out.width = cw; out.height = chh;
    out.getContext("2d").drawImage(full, 0, Math.round(top * sc), cw, chh, 0, 0, cw, chh);
    return { dataUrl: out.toDataURL("image/png") };
  })();
}
async function html2canvasShot(tabId, winId, hl) {
  var prevActiveId = null;
  try { var act = await chrome.tabs.query({ active: true, windowId: winId }); if (act && act[0] && act[0].id !== tabId) prevActiveId = act[0].id; } catch (e) {}
  try {
    await chrome.tabs.update(tabId, { active: true }); await sleep(300);
    await chrome.scripting.executeScript({ target: { tabId: tabId }, files: ["lib/html2canvas.min.js"], world: "MAIN" });
    var r = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: renderBlockInPage, args: [hl], world: "MAIN" });
    var out = r && r[0] && r[0].result;
    if (out && out.dataUrl) return out.dataUrl;
    CAP.notes.push("html2canvas: " + ((out && out.err) || "no result"));
    return "";
  } catch (e) { CAP.notes.push("html2canvas error: " + errMsg(e)); return ""; }
  finally { if (prevActiveId != null) { try { await chrome.tabs.update(prevActiveId, { active: true }); } catch (e) {} } }
}

// navigate the work tab to a shard and capture its Name -> Shard Tags block
async function captureShard(tabId, winId, origin, name, hl) {
  capReset();
  await chrome.tabs.update(tabId, { url: origin + "/admin/shards/" + encodeURIComponent(name), active: false });
  await waitForComplete(tabId, 12000);
  await sleep(600);
  if (dbgTab !== tabId) await dbgEarly(tabId); // debugger was lost (e.g. banner dismissed) -> re-attach + re-lock
  var url = "";
  try { url = await debuggerShotBlock(tabId, hl); } catch (e) { CAP.reason = "error: " + errMsg(e); }
  if (url) return { dataUrl: url, cap: CAP };
  CAP.notes.push("debugger capture failed (" + (CAP.reason || "unknown") + ")");
  CAP.method = "html2canvas";
  var d = await html2canvasShot(tabId, winId, hl);
  if (d) return { dataUrl: d, cap: CAP };
  CAP.method = "none";
  throw new Error(CAP.notes.join("; "));
}
function capSummary(cap) {
  return cap.method + (cap.tries ? " tries=" + cap.tries : "") + (cap.img ? " img=" + cap.img : "") + (cap.viewport ? " vp=" + cap.viewport : "") +
    (cap.reason ? " note=" + cap.reason : "") + (cap.notes.length ? " [" + cap.notes.join("; ") + "]" : "");
}

// ---------------- saving ----------------
async function ensureOffscreen() {
  try {
    if (chrome.offscreen.hasDocument && await chrome.offscreen.hasDocument()) return true;
    await chrome.offscreen.createDocument({ url: "offscreen.html", reasons: ["BLOBS"], justification: "Write evidence screenshots into the folder the user chose." });
    return true;
  } catch (e) { return /single offscreen|only a single|already/i.test(errMsg(e)); }
}
async function closeOffscreen() { try { if (chrome.offscreen.hasDocument && await chrome.offscreen.hasDocument()) await chrome.offscreen.closeDocument(); } catch (e) {} }

// returns { where, fallbackReason? }
async function saveImage(name, dataUrl, useFolder, dlSub) {
  if (useFolder) {
    var r;
    try { r = await chrome.runtime.sendMessage({ target: "offscreen", type: "writeFile", name: name, dataUrl: dataUrl }); }
    catch (e) { r = { ok: false, reason: errMsg(e) }; }
    if (r && r.ok) return { where: r.folder, savedAs: r.name };
    var reason = (r && r.reason) || "offscreen writer unavailable";
    await chrome.downloads.download({ url: dataUrl, filename: withFolder(dlSub, name), conflictAction: "uniquify", saveAs: false });
    return { where: "Downloads/" + dlSub, savedAs: name, fallbackReason: reason };
  }
  await chrome.downloads.download({ url: dataUrl, filename: withFolder(dlSub, name), conflictAction: "uniquify", saveAs: false });
  return { where: "Downloads/" + dlSub, savedAs: name };
}

// ---------------- SCAN (background) ----------------
// scope "all": names from /admin (listShardsInTab); scope "picked": names typed by the user.
// Shard pages are read with verifyFetchInTab in batches of 10 so progress can be shown;
// a shard that cannot be read becomes { found:false, reason } instead of failing the scan.
var NOT_LOGGED_IN = "Not logged in \u2014 sign in to the env, then scan again.";
async function doScan(msg) {
  setRun({ phase: "scanning", active: true, current: "reading shard list", env: msg.env });
  keepAlive(true);
  var tabId = null;
  try {
    var t = await chrome.tabs.create({ url: msg.origin + "/admin", active: false });
    tabId = t.id;
    await waitForComplete(tabId, 12000);
    var tab = await chrome.tabs.get(tabId);
    if (/\/login/.test(tab.url)) throw new Error(NOT_LOGGED_IN);
    await chrome.scripting.executeScript({ target: { tabId: tabId }, files: ["scantag.parse.js"] });
    var scopeType = msg.scopeType === "picked" ? "picked" : "all", names;
    if (scopeType === "picked") names = (msg.names || []).slice();
    else {
      var lo = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: listShardsInTab });
      var l = lo && lo[0] && lo[0].result;
      if (!l || l.login) throw new Error(NOT_LOGGED_IN);
      names = l.names;
    }
    if (!names.length) throw new Error(scopeType === "picked" ? "No shard names given." : "No shards found on /admin \u2014 check the page.");
    RUN.total = names.length; persistRun();
    var shards = [];
    for (var i = 0; i < names.length; i += 10) {
      var batch = names.slice(i, i + 10);
      var out = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: verifyFetchInTab, args: [batch] });
      var got = out && out[0] && out[0].result;
      if (!got) throw new Error("Could not read the shard pages.");
      if (got.some(function (g) { return g.login; })) throw new Error(NOT_LOGGED_IN);
      got.forEach(function (g) { shards.push({ name: g.name, state: g.state || "", tags: g.tags || [], found: !!g.found, reason: g.reason || "" }); });
      RUN.done = shards.length; RUN.current = batch[batch.length - 1]; persistRun();
    }
    await chrome.storage.session.set({ st_scan: { env: msg.env, origin: msg.origin, scopeType: scopeType, shards: shards, at: Date.now() } });
    setRun({ phase: "scandone", active: false, done: shards.length, total: shards.length, env: msg.env });
  } catch (e) {
    setRun({ phase: "scanerror", active: false, error: errMsg(e) });
  } finally {
    if (tabId != null) { try { await chrome.tabs.remove(tabId); } catch (e) {} }
    keepAlive(false);
    chrome.runtime.sendMessage({ type: "ST_SCAN_DONE", run: snapshot() }).catch(function () {});
  }
}

// ---------------- EVIDENCE (background; chosen folder or Downloads) ----------------
async function runEvidence(msg) {
  var wantFolder = msg.saveMode === "folder";
  var dlSub = sanitizeFolder(msg.folder) || "ScanTag";
  var useFolder = wantFolder;
  setRun({ phase: "capturing", active: true, done: 0, total: msg.shards.length, env: msg.env,
    folder: wantFolder ? (msg.folderName || "chosen folder") : "Downloads/" + dlSub });
  keepAlive(true);
  var tabId = null, winId = null, errs = [];
  try {
    if (useFolder && !(await ensureOffscreen())) { useFolder = false; RUN.saveNote = "folder writer unavailable -> saving to Downloads/" + dlSub; note(RUN.saveNote); }
    note("capture start: " + msg.shards.length + " shard(s) -> " + RUN.folder);
    var t = await chrome.tabs.create({ url: msg.origin + "/admin", active: false });
    tabId = t.id; winId = t.windowId;
    await waitForComplete(tabId, 12000);
    note("work tab ready, attaching debugger…");
    var ok = await dbgEarly(tabId);
    note(ok && dbgTab === tabId ? "debugger ready" + (dbgLock ? " (viewport " + dbgLock.w + "x" + dbgLock.h + " @" + dbgLock.dpr + "x locked)" : "") : "debugger attach failed" + (lastAttachErr ? ": " + lastAttachErr : "") + " — will try html2canvas fallback");
    for (var i = 0; i < msg.shards.length; i++) {
      var name = msg.shards[i];
      RUN.current = name; RUN.done = i; persistRun();
      note("Evidence " + (i + 1) + "/" + msg.shards.length + ": " + name);
      try {
        var r = await captureShard(tabId, winId, msg.origin, name, msg.hl || { ok: [], bad: [] });
        var s = await saveImage(name + "-" + msg.env + ".png", r.dataUrl, useFolder, dlSub);
        if (s.fallbackReason) {
          useFolder = false; // do not keep retrying a folder that cannot be written
          RUN.saveNote = "Folder write failed (" + s.fallbackReason + ") -> saved to " + s.where;
          note("  ! " + RUN.saveNote);
        }
        RUN.saved++;
        note("  ok " + name + ": " + capSummary(r.cap));
      } catch (e) {
        RUN.failed++;
        var m = name + ": " + errMsg(e);
        if (errs.indexOf(m) < 0 && errs.length < 4) errs.push(m);
        note("  ! " + m);
      }
      persistRun();
    }
  } catch (e) { errs.push(errMsg(e)); note("  ! " + errMsg(e)); }
  finally {
    try { await dbgDetach(); } catch (e) {}
    if (tabId != null) { try { await chrome.tabs.remove(tabId); } catch (e) {} }
    await closeOffscreen();
    RUN.active = false; RUN.done = RUN.total; RUN.phase = "capturedone"; RUN.error = errs.join(" | "); RUN.at = Date.now(); persistRun();
    keepAlive(false);
    chrome.runtime.sendMessage({ type: "ST_EVIDENCE_DONE", run: snapshot() }).catch(function () {});
  }
}

// ---------------- VERIFY: shard(s) vs ticket list ----------------
function todayStr() { var d = new Date(), z = function (n) { return String(n).padStart(2, "0"); }; return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); }
function makeCanvas(w, h) { return new OffscreenCanvas(w, h); }
async function blobToDataUrl(blob) {
  var bytes = new Uint8Array(await blob.arrayBuffer()), bin = "", CH = 0x8000;
  for (var i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return "data:image/png;base64," + btoa(bin);
}
async function canvasToDataUrl(c) { return blobToDataUrl(await c.convertToBlob({ type: "image/png" })); }

// injected: read several shard detail pages (same-origin, logged-in session)
function verifyFetchInTab(names) {
  var P = globalThis.__STParse, origin = location.origin;
  return (async function () {
    var out = [];
    for (var i = 0; i < names.length; i++) {
      try {
        var r = await fetch(origin + "/admin/shards/" + encodeURIComponent(names[i]), { credentials: "include" });
        if (/\/login/.test(r.url)) { out.push({ name: names[i], login: true }); continue; }
        var d = P.parseShardDetail(await r.text(), names[i]);
        if (!r.ok) { d.found = false; d.reason = "HTTP " + r.status; }
        out.push(d);
      } catch (e) { out.push({ name: names[i], state: "", tags: [], found: false, reason: "fetch failed: " + (e && e.message ? e.message : e) }); }
    }
    return out;
  })();
}
// injected: names of every shard of the env (for the preview step)
function listShardsInTab() {
  var P = globalThis.__STParse;
  return fetch(location.origin + "/admin", { credentials: "include" }).then(function (r) {
    return r.text().then(function (h) { return { names: P.parseShardList(h), login: /\/login/.test(r.url) }; });
  });
}
async function listShards(msg) {
  var tabId = null;
  try {
    var t = await chrome.tabs.create({ url: msg.origin + "/admin", active: false }); tabId = t.id;
    await waitForComplete(tabId, 12000);
    var tab = await chrome.tabs.get(tabId);
    if (/\/login/.test(tab.url)) return { ok: false, error: "Not logged in \u2014 sign in first, then retry." };
    await chrome.scripting.executeScript({ target: { tabId: tabId }, files: ["scantag.parse.js"] });
    var out = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: listShardsInTab });
    var d = out && out[0] && out[0].result;
    if (!d || d.login) return { ok: false, error: "Not logged in \u2014 sign in first, then retry." };
    return { ok: true, names: d.names };
  } catch (e) { return { ok: false, error: errMsg(e) }; }
  finally { if (tabId != null) { try { await chrome.tabs.remove(tabId); } catch (e) {} } }
}

async function runVerify(msg) {
  var V = self.__STVerify, VR = self.__STVReport;
  var entries = msg.entries || [], evMode = (msg.evidence === "none" || msg.evidence === "fail") ? msg.evidence : "all";
  var wantFolder = msg.saveMode === "folder", dlSub = sanitizeFolder(msg.folder) || "ScanTag", useFolder = wantFolder;
  var generated = todayStr();
  setRun({ phase: "verifying", kind: "verify", active: true, done: 0, total: entries.length, env: msg.env, current: "reading shards",
    folder: wantFolder ? (msg.folderName || "chosen folder") : "Downloads/" + dlSub });
  keepAlive(true);
  try { await chrome.storage.session.remove("st_vmodel"); } catch (e) {} // never show the previous run's results
  var tabId = null, winId = null, errs = [], files = [], verdict = null;
  try {
    if (!entries.length) throw new Error("nothing to verify (no shard / tag list)");
    if (useFolder && !(await ensureOffscreen())) { useFolder = false; RUN.saveNote = "folder writer unavailable -> saving to Downloads/" + dlSub; note(RUN.saveNote); }
    note("verify start: " + entries.length + " shard(s) in " + msg.env + " -> " + RUN.folder);
    var t = await chrome.tabs.create({ url: msg.origin + "/admin", active: false }); tabId = t.id; winId = t.windowId;
    await waitForComplete(tabId, 12000);
    var tab = await chrome.tabs.get(tabId);
    if (/\/login/.test(tab.url)) throw new Error("Not logged in \u2014 sign in first, then retry.");
    await chrome.scripting.executeScript({ target: { tabId: tabId }, files: ["scantag.parse.js"] });
    var out = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: verifyFetchInTab, args: [entries.map(function (e) { return e.shard; })] });
    var fetched = out && out[0] && out[0].result;
    if (!fetched) throw new Error("could not read the shard pages");
    if (fetched.some(function (f) { return f.login; })) throw new Error("Not logged in \u2014 sign in first, then retry.");

    verdict = V.verifyAll(msg.env, entries, fetched);
    var vsum = { pass: verdict.pass, total: verdict.total, passN: verdict.passN, failN: verdict.failN };
    RUN.verdict = vsum; persistRun();
    note("read " + fetched.length + " shard(s): " + verdict.passN + " PASS / " + verdict.failN + " FAIL");
    await chrome.storage.session.set({ st_vmodel: { env: msg.env, origin: msg.origin, at: Date.now(), verdict: vsum, results: verdict.results, files: [] } });

    var needEvidence = verdict.results.some(function (r) { return r.found && (evMode === "all" || (evMode === "fail" && !r.pass)); });
    if (needEvidence) {
      note("attaching debugger\u2026");
      var okAttach = await dbgEarly(tabId);
      note(okAttach && dbgTab === tabId ? "debugger ready" : "debugger attach failed" + (lastAttachErr ? ": " + lastAttachErr : "") + " \u2014 will try html2canvas fallback");
    }

    for (var i = 0; i < verdict.results.length; i++) {
      var r = verdict.results[i];
      RUN.current = r.shard; RUN.done = i; persistRun();
      note("Report " + (i + 1) + "/" + verdict.results.length + ": " + r.shard + " \u2014 " + (!r.found ? "NOT FOUND" : r.pass ? "PASS" : "FAIL"));
      var bitmap = null, evNote = "";
      try {
        if (!r.found) evNote = "No evidence: " + (r.reason || "shard not found") + ".";
        else if (evMode === "none") evNote = "Evidence skipped (option: no evidence).";
        else if (evMode === "fail" && r.pass) evNote = "Evidence skipped (option: only FAIL shards).";
        else {
          var cap = await captureShard(tabId, winId, msg.origin, r.shard, { ok: r.present, bad: r.still.concat(r.extra) });
          bitmap = await createImageBitmap(await (await fetch(cap.dataUrl)).blob());
          note("  evidence ok: " + capSummary(cap.cap));
        }
      } catch (e) {
        evNote = "Evidence capture failed: " + errMsg(e) + ". The verdict above is not affected.";
        RUN.failed++; var em = r.shard + ": " + errMsg(e); if (errs.indexOf(em) < 0 && errs.length < 4) errs.push(em); note("  ! " + evNote);
      }
      try {
        var canvas = VR.renderShard({ env: msg.env, generated: generated, result: r, evidenceNote: evNote }, { makeCanvas: makeCanvas, evidence: bitmap });
        var sv = await saveImage(V.verifyFileName(msg.env, r.shard, r.found && r.pass), await canvasToDataUrl(canvas), useFolder, dlSub);
        if (sv.fallbackReason) { useFolder = false; RUN.saveNote = "Folder write failed (" + sv.fallbackReason + ") -> saved to " + sv.where; note("  ! " + RUN.saveNote); }
        files.push(sv.savedAs); RUN.saved++; note("  saved " + sv.savedAs);
      } catch (e) {
        RUN.failed++; var sm = r.shard + " report: " + errMsg(e); if (errs.indexOf(sm) < 0 && errs.length < 4) errs.push(sm); note("  ! " + sm);
      }
      if (bitmap && bitmap.close) { try { bitmap.close(); } catch (e) {} }
      persistRun();
    }

    try {
      var sc = VR.renderSummary({ env: msg.env, generated: generated, verdict: vsum, results: verdict.results }, { makeCanvas: makeCanvas });
      var ss = await saveImage(V.summaryFileName(msg.env), await canvasToDataUrl(sc), useFolder, dlSub);
      if (ss.fallbackReason) { RUN.saveNote = "Folder write failed (" + ss.fallbackReason + ") -> saved to " + ss.where; note("  ! " + RUN.saveNote); }
      files.push(ss.savedAs); RUN.saved++; note("saved summary " + ss.savedAs);
    } catch (e) { RUN.failed++; errs.push("summary: " + errMsg(e)); note("  ! summary: " + errMsg(e)); }
  } catch (e) { errs.push(errMsg(e)); note("  ! " + errMsg(e)); }
  finally {
    try { await dbgDetach(); } catch (e) {}
    if (tabId != null) { try { await chrome.tabs.remove(tabId); } catch (e) {} }
    await closeOffscreen();
    if (verdict) { try { var cur = (await chrome.storage.session.get("st_vmodel")).st_vmodel; if (cur) { cur.files = files; await chrome.storage.session.set({ st_vmodel: cur }); } } catch (e) {} }
    RUN.active = false; RUN.done = RUN.total; RUN.phase = verdict ? "verifydone" : "verifyerror"; RUN.files = files; RUN.error = errs.join(" | "); RUN.at = Date.now(); persistRun();
    keepAlive(false);
    chrome.runtime.sendMessage({ type: "ST_VERIFY_DONE", run: snapshot() }).catch(function () {});
  }
}

// ---------------- router ----------------
// ---------------- UPDATE CHECK (version on GitHub main) ----------------
// Admin rule: every release pushed to main must bump "version" in ScantagExt/manifest.json.
// raw.githubusercontent.com sends Access-Control-Allow-Origin: *, so no extra host permission.
var UPDATE_MANIFEST = "https://raw.githubusercontent.com/Nintest01/qa-scanshard-tags/main/ScantagExt/manifest.json";
async function checkUpdate() {
  var cur = chrome.runtime.getManifest().version;
  var o = await chrome.storage.local.get("st_update"), u = (o && o.st_update) || {};
  u.current = cur; u.checkedAt = Date.now();
  try {
    var r = await fetch(UPDATE_MANIFEST, { cache: "no-store" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    var v = (await r.json()).version;
    if (!v) throw new Error("no version in remote manifest");
    u.latest = String(v); u.error = "";
  } catch (e) { u.error = errMsg(e); } // network error: keep the last known latest, say nothing
  u.newer = !!u.latest && __STMatch.cmpVersion(u.latest, cur) > 0;
  await chrome.storage.local.set({ st_update: u });
  try {
    chrome.action.setBadgeText({ text: u.newer ? "NEW" : "" });
    if (u.newer) chrome.action.setBadgeBackgroundColor({ color: "#c0392b" });
  } catch (e) {}
  return u;
}
function scheduleUpdateCheck() { try { chrome.alarms.create("st-update", { periodInMinutes: 360 }); } catch (e) {} checkUpdate(); }
chrome.runtime.onInstalled.addListener(scheduleUpdateCheck);
chrome.runtime.onStartup.addListener(scheduleUpdateCheck);
chrome.alarms.onAlarm.addListener(function (a) { if (a.name === "st-update") checkUpdate(); });

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || typeof msg.type !== "string" || msg.target === "offscreen") return;
  if (msg.type === "ST_GET_RUN") { sendResponse(snapshot()); return; }
  if (msg.type === "ST_CLEAR_RUN") {
    setRun({ phase: "idle" }); // scope: "search" | "verify" | "banner" (progress banner only) | none = everything
    try {
      if (!msg.scope || msg.scope === "search") chrome.storage.session.remove(["st_scan", "st_view"]);
      if (!msg.scope || msg.scope === "verify") chrome.storage.session.remove("st_vmodel");
    } catch (e) {}
    sendResponse({ ok: true }); return;
  }
  if (msg.type === "ST_CHECK_UPDATE") { checkUpdate().then(sendResponse, function () { sendResponse(null); }); return true; }
  if (msg.type === "ST_SCAN") { doScan(msg); sendResponse({ started: true }); return true; }
  if (msg.type === "ST_CAPTURE_EVIDENCE") { runEvidence(msg); sendResponse({ started: true }); return true; }
  if (msg.type === "ST_LIST_SHARDS") { listShards(msg).then(sendResponse); return true; }
  if (msg.type === "ST_VERIFY") { runVerify(msg); sendResponse({ started: true }); return true; }
  if (msg.type === "ST_DOWNLOAD_REPORT") {
    chrome.downloads.download({ url: msg.dataUrl, filename: withFolder(msg.folder, msg.filename || ("report-" + (msg.env || "env") + ".png")), conflictAction: "uniquify", saveAs: false });
    return;
  }
});
