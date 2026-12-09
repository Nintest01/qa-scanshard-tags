/*
 * scantag.verifyui.js — popup logic of the "Verify shards" tab.
 * Flow: paste ticket -> Preview (parse + check the shards exist in the env) -> Run verify (background)
 *       -> results table (restored from chrome.storage.session when the popup reopens).
 * Initialised by scantag.ui.js with a small API of shared helpers.
 */
window.STVerifyUI = (function () {
  "use strict";
  var A = null, prev = null, shownSig = "", $ = null, V = null, box = null, out = null, btnRun = null;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function keyNow() { return [$("#st-vticket").value, $("#st-vmust").value, $("#st-link").value].join("\u0001"); }

  function renderPreview(p) {
    var set = p.envNames ? new Set(p.envNames) : null, h = "";
    if (!p.entries.length) {
      h += '<div class="st-vwarn">No shard + tag list found. Write <code>kvk017:</code> then one tag per line (<code>* titans</code>); a struck-through <code>~~tag~~</code> means "must NOT have".</div>';
    } else {
      var missing = set ? p.entries.filter(function (e) { return !set.has(e.shard); }).length : 0;
      h += '<div class="st-vhead">' + p.entries.length + " shard(s) to verify" + (set ? (missing ? ' \u00b7 <span class="bad">' + missing + " not found in env</span>" : " \u00b7 all exist in env") : "") + "</div>";
      p.entries.forEach(function (e) {
        var nf = set && !set.has(e.shard);
        h += '<div class="st-vcard' + (nf ? " nf" : "") + '"><div class="st-vcardh"><b>' + esc(e.shard) + "</b>" + (nf ? ' <span class="bad">not found in env</span>' : "") +
          ' <span class="muted">' + e.required.length + " required" + (e.mustNot.length ? " \u00b7 " + e.mustNot.length + " must NOT have" : "") + "</span></div>" +
          '<div class="st-vtags">' + e.required.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") +
          e.mustNot.map(function (t) { return '<span class="no">' + esc(t) + "</span>"; }).join("") + "</div></div>";
      });
    }
    if (p.envError) h += '<div class="st-vwarn">Could not check the env\'s shards: ' + esc(p.envError) + "</div>";
    if (p.warnings.length) h += '<div class="st-vwarn"><b>Notes</b><br>' + p.warnings.map(esc).join("<br>") + "</div>";
    if (p.ignored) h += '<div class="muted small">' + p.ignored + " other line(s) ignored (not a shard header or a tag).</div>";
    box.innerHTML = h;
  }

  async function doPreview() {
    var t = await A.resolveTarget();
    var parsed = V.parseTicket($("#st-vticket").value, $("#st-vmust").value);
    prev = { key: keyNow(), entries: parsed.entries, warnings: parsed.warnings, ignored: parsed.ignored, envNames: null, envError: "", origin: t.origin || "", env: t.env || "" };
    renderPreview(prev); btnRun.disabled = !prev.entries.length;
    if (!prev.entries.length) { A.setStatus("Nothing to verify yet \u2014 see the format hint.", "err"); return; }
    if (t.err) { A.setStatus(t.err + " (shard existence not checked)", "err"); return; }
    A.setStatus("Checking which shards exist in " + t.env + "\u2026");
    var r; try { r = await chrome.runtime.sendMessage({ type: "ST_LIST_SHARDS", origin: t.origin }); } catch (e) { r = { ok: false, error: (e && e.message) || String(e) }; }
    if (r && r.ok) prev.envNames = r.names; else prev.envError = (r && r.error) || "unknown error";
    renderPreview(prev);
    var miss = prev.envNames ? prev.entries.filter(function (e) { return prev.envNames.indexOf(e.shard) < 0; }).length : 0;
    A.setStatus(prev.entries.length + " shard(s) ready" + (miss ? " \u00b7 " + miss + " not found in env (they will be reported as FAIL)" : "") + ". Click Run verify.", miss || prev.envError ? "err" : "ok");
  }

  async function doRun() {
    if (!prev || prev.key !== keyNow()) { await doPreview(); if (prev && prev.entries.length) A.setStatus("Preview updated \u2014 review it, then click Run verify.", ""); return; }
    if (!prev.entries.length) return;
    var t = await A.resolveTarget();
    if (t.err) { A.setStatus(t.err, "err"); return; }
    $("#st-env").value = t.env; A.saveForm();
    var saveMode = "downloads", folderName = "", dh = A.getDirHandle();
    if (dh) { // the background writer cannot prompt, so the permission must be granted now
      var granted = false;
      try { granted = await A.STFiles.ensurePermission(dh); } catch (e) { A.log("folder permission error: " + (e && e.message)); }
      if (granted) { saveMode = "folder"; folderName = dh.name; } else A.setStatus("Folder not usable \u2014 saving to Downloads instead.", "err");
    }
    out.innerHTML = ""; shownSig = "";
    var evid = $("#st-vevid").value;
    A.log("Verify: " + prev.entries.length + " shard(s), evidence=" + evid + ", save=" + saveMode + (folderName ? " (" + folderName + ")" : ""));
    A.setStatus("Verifying in background\u2026 you can switch tabs or close this popup.");
    var r = await chrome.runtime.sendMessage({ type: "ST_VERIFY", origin: t.origin, env: t.env, entries: prev.entries, evidence: evid, saveMode: saveMode, folderName: folderName, folder: A.dlFolder(t.env) });
    A.log("SW ack=" + JSON.stringify(r));
    A.startPoll(); A.refreshState();
  }

  function renderResults(run, vm) {
    var v = vm.verdict, done = run.phase === "verifydone";
    var h = '<div class="st-vsum ' + (v.pass ? "pass" : "fail") + '"><b>' + (v.pass ? "PASS" : "FAIL") + "</b> \u2014 " + v.passN + "/" + v.total + " shard(s) match the ticket" + (done ? "" : " (saving reports\u2026)") + "</div>";
    vm.results.forEach(function (r) {
      var lines = [];
      if (!r.found) lines.push("Not found: " + (r.reason || "shard not found"));
      else {
        if (r.missing.length) lines.push("Missing: " + r.missing.join(", "));
        if (r.extra.length) lines.push("Extra: " + r.extra.join(", "));
        if (r.still.length) lines.push("Still present: " + r.still.join(", "));
        r.caseHints.forEach(function (c) { lines.push("Case: ticket \"" + c.want + "\" vs shard \"" + c.have + "\""); });
      }
      h += '<div class="st-vrow ' + (r.pass ? "pass" : "fail") + '"><div class="st-vrowh"><span class="st-badge">' + (r.pass ? "PASS" : "FAIL") + "</span> <b>" + esc(r.shard) + '</b> <span class="muted">' +
        (r.found ? esc(r.state) + " \u00b7 " + r.present.length + "/" + r.required.length + " required" : "not found") + "</span></div>" +
        (lines.length ? '<div class="st-vdet">' + lines.map(esc).join("<br>") + "</div>" : "") + "</div>";
    });
    if (done && vm.files && vm.files.length) h += '<div class="muted small">Saved \u2192 ' + esc(run.folder) + ": " + vm.files.map(esc).join(", ") + "</div>";
    out.innerHTML = h;
  }

  function onState(run, vmodel) {
    if (!A || !run || !vmodel) return;
    if (run.phase !== "verifying" && run.phase !== "verifydone") return;
    var sig = vmodel.at + ":" + run.phase + ":" + ((vmodel.files || []).length);
    if (sig === shownSig) return;
    shownSig = sig; renderResults(run, vmodel);
  }

  function init(api) {
    A = api; $ = api.$; V = window.__STVerify;
    box = $("#st-vpreview"); out = $("#st-vresults"); btnRun = $("#st-vrun");
    btnRun.disabled = true;
    $("#st-vprev").addEventListener("click", function () { doPreview(); });
    btnRun.addEventListener("click", function () { doRun(); });
    $("#st-vclear").addEventListener("click", function () {
      $("#st-vticket").value = ""; $("#st-vmust").value = ""; $("#st-vevid").value = "all";
      box.innerHTML = ""; out.innerHTML = ""; prev = null; shownSig = ""; btnRun.disabled = true;
      A.saveForm(); chrome.runtime.sendMessage({ type: "ST_CLEAR_RUN", scope: "verify" });
      A.setStatus("Cleared. (Save folder kept.)", "ok");
    });
  }
  return { init: init, onState: onState };
})();
