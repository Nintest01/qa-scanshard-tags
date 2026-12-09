/*
 * scantag.ui.js — thin popup UI (v3.0).
 * Triggers scan/capture in the service worker (which runs in the background),
 * persists form input, and restores progress + results from chrome.storage.session.
 * Depends on: __STParse (parseEnv), __STReport (render), STFiles (folder).
 */
window.ScanTag = (function () {
  "use strict";
  var ADMIN_RE = /^https:\/\/admin-remix-[^.]+\.[^.]+\.km\.globalworldwide\.com\//;

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html != null) e.innerHTML = html;
    return e;
  }

  function render(mount) {
    mount.innerHTML =
      '<div id="st-resume" class="st-resume" style="display:none"></div>' +
      '<div class="st-tabs"><button id="st-tab-search" class="st-tab on">Search tags</button>' +
      '<button id="st-tab-verify" class="st-tab">Verify shards</button></div>' +
      '<div class="st-field"><label>Env link <span class="st-hint">(blank = use current tab)</span></label>' +
      '<input id="st-link" type="text" placeholder="https://admin-remix-design4.develop-us-east-2.km.globalworldwide.com/admin"></div>' +
      '<div class="st-field"><label>Env label</label><input id="st-env" type="text" placeholder="auto"></div>' +
      '<div id="st-fields-search">' +
        '<div class="st-field"><label>Tags to find <span class="st-hint">(comma / newline, EXACT)</span></label>' +
        '<textarea id="st-tags" rows="2" placeholder="titans, pre-titans"></textarea></div>' +
        '<div class="st-field"><label>Match mode</label><select id="st-mode">' +
          '<option value="all">ALL \u2014 shard has every tag (AND)</option>' +
          '<option value="any">ANY \u2014 shard has any tag (OR)</option></select></div>' +
      '</div>' +
      '<div id="st-fields-verify" class="hide">' +
        '<div class="st-field"><label>Ticket list <span class="st-hint">(paste: <code>shard:</code> then <code>* tag</code> lines; <code>~~tag~~</code> = must NOT have)</span></label>' +
        '<textarea id="st-vticket" rows="7" placeholder="kvk017:\n* titans\n* bp-global\n* ~~slb-mapv4~~\n\nkvk018, kvk019:\n* titans"></textarea></div>' +
        '<div class="st-field"><label>Must NOT have <span class="st-hint">(extra, applies to every shard)</span></label>' +
        '<input id="st-vmust" type="text" placeholder="slb-mapv4, old-tag"></div>' +
        '<div class="st-field"><label>Evidence screenshots</label><select id="st-vevid">' +
          '<option value="all">All shards</option><option value="fail">Only FAIL shards</option><option value="none">None (reports only)</option></select></div>' +
      '</div>' +
      '<div class="st-save">' +
        '<div class="st-loc" id="st-loc"></div>' +
        '<div class="st-savebtns"><button id="st-pick" class="st-btn">Pick folder\u2026</button>' +
        '<button id="st-reset" class="st-btn hide">Reset to Downloads</button></div>' +
        '<div class="st-lochint" id="st-lochint"></div>' +
      '</div>' +
      '<div id="st-act-search" class="st-actionrow"><button id="st-scan" class="st-btn st-primary">Scan</button>' +
      '<button id="st-clear" class="st-btn">Clear</button></div>' +
      '<div id="st-act-verify" class="st-actionrow hide"><button id="st-vprev" class="st-btn">Preview</button>' +
      '<button id="st-vrun" class="st-btn st-primary">Run verify</button><button id="st-vclear" class="st-btn">Clear</button></div>' +
      '<div id="st-vpreview" class="st-vpreview hide"></div>' +
      '<div id="st-status" class="st-status"></div>' +
      '<pre id="st-log" class="st-log"></pre>' +
      '<div id="st-results"></div>' +
      '<div id="st-vresults" class="st-vresults hide"></div>';

    var $ = function (id) { return mount.querySelector(id); };
    var status = $("#st-status"), results = $("#st-results"), resume = $("#st-resume");
    var dirHandle = null, shownScanAt = 0, _poll = null, _notesShown = 0, curTab = "search";

    function setStatus(s, cls) { status.textContent = s || ""; status.className = "st-status" + (cls ? " " + cls : ""); }
    function log(s) { var L = $("#st-log"); if (!L) return; var t = new Date().toLocaleTimeString(); L.textContent += "[" + t + "] " + s + "\n"; L.scrollTop = L.scrollHeight; }
    function dlFolder(env) { return "ScanTag/" + (env || $("#st-env").value.trim() || "env"); }

    // ---------- tabs ----------
    function setTab(name) {
      var v = name === "verify"; curTab = v ? "verify" : "search";
      $("#st-tab-search").classList.toggle("on", !v); $("#st-tab-verify").classList.toggle("on", v);
      ["#st-fields-search", "#st-act-search", "#st-results"].forEach(function (id) { $(id).classList.toggle("hide", v); });
      ["#st-fields-verify", "#st-act-verify", "#st-vpreview", "#st-vresults"].forEach(function (id) { $(id).classList.toggle("hide", !v); });
      saveForm();
    }
    $("#st-tab-search").addEventListener("click", function () { setTab("search"); });
    $("#st-tab-verify").addEventListener("click", function () { setTab("verify"); });

    // ---------- form persistence ----------
    function saveForm() {
      chrome.storage.local.set({ st_form: {
        link: $("#st-link").value, env: $("#st-env").value, tags: $("#st-tags").value, mode: $("#st-mode").value,
        tab: curTab, vticket: $("#st-vticket").value, vmust: $("#st-vmust").value, vevid: $("#st-vevid").value
      }});
    }
    ["#st-link", "#st-env", "#st-tags", "#st-mode", "#st-vticket", "#st-vmust", "#st-vevid"].forEach(function (id) {
      $(id).addEventListener("input", saveForm);
      $(id).addEventListener("change", saveForm);
    });
    chrome.storage.local.get("st_form").then(function (o) {
      var f = o && o.st_form; if (!f) return;
      if (f.link != null) $("#st-link").value = f.link;
      if (f.env != null) $("#st-env").value = f.env;
      if (f.tags != null) $("#st-tags").value = f.tags;
      if (f.mode) $("#st-mode").value = f.mode;
      if (f.vticket != null) $("#st-vticket").value = f.vticket;
      if (f.vmust != null) $("#st-vmust").value = f.vmust;
      if (f.vevid) $("#st-vevid").value = f.vevid;
      if (f.tab === "verify") setTab("verify");
    });
    $("#st-clear").addEventListener("click", function () {
      $("#st-link").value = ""; $("#st-env").value = ""; $("#st-tags").value = ""; $("#st-mode").value = "all";
      saveForm();
      results.innerHTML = ""; setStatus("Cleared. (Save folder kept.)", "ok");
      chrome.runtime.sendMessage({ type: "ST_CLEAR_RUN", scope: "search" }); resume.style.display = "none";
      shownScanAt = 0;
    });

    // ---------- save location (folder like CalCheck) ----------
    function updateLocUI() {
      var loc = $("#st-loc"), reset = $("#st-reset");
      if (dirHandle) { loc.textContent = "Save to folder: " + dirHandle.name; loc.className = "st-loc folder"; reset.classList.remove("hide"); }
      else { loc.textContent = "Save to: Downloads/" + dlFolder() + " (default)"; loc.className = "st-loc"; reset.classList.add("hide"); }
    }
    if (!STFiles.supported) { $("#st-pick").disabled = true; $("#st-pick").title = "Folder picker not supported"; }
    $("#st-pick").addEventListener("click", async function () {
      try { dirHandle = await STFiles.pick(); updateLocUI(); $("#st-lochint").textContent = "\u2705 Files will save here. After a Chrome restart you may need to click Allow once."; } catch (e) {}
    });
    $("#st-reset").addEventListener("click", async function () { dirHandle = null; await STFiles.clear(); updateLocUI(); $("#st-lochint").textContent = ""; });
    STFiles.restore().then(function (h) { if (h) dirHandle = h; updateLocUI(); });

    // ---------- target resolution ----------
    async function resolveTarget() {
      var link = $("#st-link").value.trim();
      if (link) {
        var u; try { u = new URL(link); } catch (e) { return { err: "Invalid link." }; }
        if (!/\.km\.globalworldwide\.com$/.test(u.hostname) || !/^admin-remix-/.test(u.hostname)) return { err: "Link must be a KM admin-remix host." };
        return { origin: u.origin, env: $("#st-env").value.trim() || __STParse.parseEnv(u.hostname) };
      }
      var q = await chrome.tabs.query({ active: true, currentWindow: true });
      var tab = q[0];
      if (!tab || !ADMIN_RE.test(tab.url || "")) return { err: "Open a KM Admin tab or paste an env link." };
      var host = new URL(tab.url).hostname;
      return { origin: new URL(tab.url).origin, env: $("#st-env").value.trim() || __STParse.parseEnv(host) };
    }

    // ---------- scan ----------
    $("#st-scan").addEventListener("click", async function () {
      var tags = $("#st-tags").value.trim();
      if (!tags) { setStatus("Enter at least one tag.", "err"); return; }
      var t = await resolveTarget();
      if (t.err) { setStatus(t.err, "err"); return; }
      $("#st-env").value = t.env; updateLocUI(); saveForm();
      results.innerHTML = ""; shownScanAt = 0;
      setStatus("Scanning in background\u2026");
      chrome.runtime.sendMessage({ type: "ST_SCAN", origin: t.origin, env: t.env, tagsRaw: tags, mode: $("#st-mode").value });
      startPoll(); refreshState();
    });

    // ---------- state polling / restore ----------
    function startPoll() { if (!_poll) _poll = setInterval(refreshState, 700); }
    function stopPoll() { if (_poll) { clearInterval(_poll); _poll = null; } }

    function renderRun(run) {
      if (!run || run.phase === "idle") { resume.style.display = "none"; return; }
      resume.style.display = "";
      if (run.phase === "scanning") {
        resume.innerHTML = '<div class="rtitle">Scanning (background)\u2026</div><div>' + (run.current || "") + "</div>";
      } else if (run.phase === "scanerror") {
        resume.innerHTML = '<div class="rtitle err">Scan failed</div><div>' + (run.error || "") + "</div>";
      } else if (run.phase === "capturing") {
        var pct = run.total ? Math.round((run.done / run.total) * 100) : 0;
        resume.innerHTML = '<div class="rtitle">Evidence running (background)</div>' +
          "<div>" + run.done + "/" + run.total + (run.current ? " \u00b7 " + run.current : "") + " \u2192 " + run.folder + "</div>" +
          '<div class="rbar"><div class="rfill" style="width:' + pct + '%"></div></div>';
      } else if (run.phase === "capturedone") {
        resume.innerHTML = '<div class="rtitle">Evidence done</div>' +
          "<div>Saved " + run.saved + "/" + run.total + (run.failed ? " \u00b7 " + run.failed + " failed" : "") + " \u2192 " + run.folder + "</div>" +
          (run.saveNote ? '<div class="rerr">' + run.saveNote + "</div>" : "") +
          (run.error ? '<div class="rerr">Reason: ' + run.error + "</div>" : "") +
          '<button class="st-btn rclose" id="st-runclose">Dismiss</button>';
        var c = $("#st-runclose"); if (c) c.addEventListener("click", function () { chrome.runtime.sendMessage({ type: "ST_CLEAR_RUN", scope: "banner" }); resume.style.display = "none"; });
      } else if (run.phase === "verifying") {
        var vp = run.total ? Math.round((run.done / run.total) * 100) : 0;
        resume.innerHTML = '<div class="rtitle">Verifying (background)</div>' +
          "<div>" + run.done + "/" + run.total + (run.current ? " \u00b7 " + run.current : "") + " \u2192 " + run.folder + "</div>" +
          '<div class="rbar"><div class="rfill" style="width:' + vp + '%"></div></div>';
      } else if (run.phase === "verifydone" || run.phase === "verifyerror") {
        var vd = run.verdict, ok = run.phase === "verifydone" && vd && vd.pass;
        resume.innerHTML = (run.phase === "verifydone" && vd
            ? '<div class="rtitle' + (ok ? "" : " err") + '">Verify ' + (ok ? "PASS" : "FAIL") + " \u2014 " + vd.passN + "/" + vd.total + " shard(s) PASS</div>" +
              "<div>Saved " + run.saved + " file(s) \u2192 " + run.folder + (run.failed ? " \u00b7 " + run.failed + " problem(s)" : "") + "</div>"
            : '<div class="rtitle err">Verify failed</div>') +
          (run.saveNote ? '<div class="rerr">' + run.saveNote + "</div>" : "") +
          (run.error ? '<div class="rerr">Reason: ' + run.error + "</div>" : "") +
          '<button class="st-btn rclose" id="st-runclose">Dismiss</button>';
        var c2 = $("#st-runclose"); if (c2) c2.addEventListener("click", function () { chrome.runtime.sendMessage({ type: "ST_CLEAR_RUN", scope: "banner" }); resume.style.display = "none"; });
      } else { resume.style.display = "none"; }
    }

    async function refreshState() {
      var o = await chrome.storage.session.get(["st_run", "st_model", "st_vmodel"]);
      var run = o && o.st_run, model = o && o.st_model, vmodel = o && o.st_vmodel;
      renderRun(run);
      if (run && run.notes) {
        if (run.notes.length < _notesShown) _notesShown = 0; // a new run started
        for (; _notesShown < run.notes.length; _notesShown++) log(run.notes[_notesShown]);
      }
      if (run) {
        if (run.phase === "scandone" && run.at && run.at !== shownScanAt && model) {
          shownScanAt = run.at;
          setStatus("Scanned " + model.total + " shards \u00b7 " + model.matchedShards.length + " match.", "ok");
          renderResults(model);
        }
        if (run.phase === "scanerror") setStatus(run.error || "Scan failed.", "err");
      }
      if (window.STVerifyUI) STVerifyUI.onState(run, vmodel);
      var active = run && (run.phase === "scanning" || run.phase === "capturing" || run.phase === "verifying");
      if (active) startPoll(); else stopPoll();
    }

    // ---------- results ----------
    function renderResults(model, parentModel) {
      results.innerHTML = "";
      if (parentModel) {
        var back = el("button", { class: "st-btn st-back" }, "\u2039 Back to full result");
        back.addEventListener("click", function () { renderResults(parentModel, parentModel.__parent || null); });
        results.appendChild(back);
      }
      var join = model.matchMode === "all" ? " AND " : " OR ";
      var sum = el("div", { class: "st-summary" });
      sum.appendChild(el("div", { class: "st-sumrow" },
        (model.filterLabel ? "Refined" : "Match " + (model.matchMode === "all" ? "ALL" : "ANY")) + " <code>" + (model.filterLabel || model.queriedTags.join(join)) + "</code>: <b>" + model.matchedShards.length + "</b>/" + model.total));
      results.appendChild(sum);

      var canvas = __STReport.renderReportCanvas(model);
      canvas.className = "st-report";
      results.appendChild(canvas);

      var dl = el("button", { class: "st-btn" }, "Save report PNG (" + __STMatch.reportFileName(model.env, model.queriedTags, model.matchMode) + ")");
      dl.addEventListener("click", async function () {
        var dataUrl = canvas.toDataURL("image/png");
        var repName = __STMatch.reportFileName(model.env, model.queriedTags, model.matchMode);
        if (dirHandle) {
          if (!(await STFiles.ensurePermission(dirHandle))) { setStatus("Folder permission denied.", "err"); return; }
          try { var nm = await STFiles.writeFile(dirHandle, repName, await STFiles.dataUrlToBlob(dataUrl)); setStatus("Report saved: " + nm + " \u2192 " + dirHandle.name, "ok"); }
          catch (e) { setStatus("Save failed: " + e.message, "err"); }
        } else {
          chrome.runtime.sendMessage({ type: "ST_DOWNLOAD_REPORT", dataUrl: dataUrl, env: model.env, filename: repName, folder: dlFolder(model.env) });
          setStatus("Report download started: " + repName, "ok");
        }
      });
      results.appendChild(dl);

      if (model.matchedShards.length) {
        var evWrap = el("div", { class: "st-evidence" });
        evWrap.appendChild(el("div", { class: "st-evtitle" }, "Evidence \u2014 matching shards (" + model.matchedShards.length + ")"));
        var list = el("div", { class: "st-evlist" });
        model.matchedShards.forEach(function (name) { list.appendChild(el("label", { class: "st-evrow" }, '<input type="checkbox" id="st-ev-' + name + '" checked> ' + name)); });
        evWrap.appendChild(list);

        var cap = el("button", { class: "st-btn st-primary" }, "Capture evidence");
        cap.addEventListener("click", async function () {
          try {
            var chosen = model.matchedShards.filter(function (name) { var cb = mount.querySelector("#st-ev-" + name); return cb && cb.checked; });
            if (!chosen.length) { setStatus("Select at least one shard.", "err"); return; }

            // folder mode needs the permission to be "granted" NOW (the background writer cannot prompt)
            var saveMode = "downloads", folderName = "";
            if (dirHandle) {
              var granted = false;
              try { granted = await STFiles.ensurePermission(dirHandle); } catch (e) { log("folder permission error: " + (e && e.message)); }
              if (granted) { saveMode = "folder"; folderName = dirHandle.name; }
              else setStatus("Folder not usable \u2014 saving to Downloads instead.", "err");
            }
            log("Capture: " + chosen.length + " shard(s), save=" + saveMode + (folderName ? " (" + folderName + ")" : ""));
            setStatus("Capturing in background\u2026 you can switch tabs or close this popup.");
            var r = await chrome.runtime.sendMessage({
              type: "ST_CAPTURE_EVIDENCE", origin: model.origin, env: model.env, tags: model.queriedTags, shards: chosen,
              saveMode: saveMode, folderName: folderName, folder: dlFolder(model.env)
            });
            log("SW ack=" + JSON.stringify(r));
            startPoll(); refreshState();
          } catch (e) {
            log("HANDLER ERROR: " + (e && e.message ? e.message : e));
            setStatus("Capture handler error: " + (e && e.message ? e.message : e), "err");
          }
        });
        evWrap.appendChild(cap);
        results.appendChild(evWrap);
      }

      // ---------- Refine within results (in-memory, no re-fetch) ----------
      if (model.matchedShards.length && (model.allShards && model.allShards.length)) {
        var rf = el("div", { class: "st-refine" });
        rf.appendChild(el("div", { class: "st-evtitle" }, "Refine within these " + model.matchedShards.length + " shards"));
        rf.appendChild(el("div", { class: "st-field" },
          '<input id="st-refine" type="text" placeholder="extra tag(s) — comma / newline">'));
        rf.appendChild(el("div", { class: "st-field" },
          '<select id="st-refinemode"><option value="all">ALL (AND)</option><option value="any">ANY (OR)</option></select>'));
        var rbtn = el("button", { class: "st-btn" }, "Re-scan within results");
        rbtn.addEventListener("click", function () {
          var rtags = __STMatch.normTags(rf.querySelector("#st-refine").value);
          if (!rtags.length) { setStatus("Enter tag(s) to refine.", "err"); return; }
          var rmode = rf.querySelector("#st-refinemode").value === "any" ? "any" : "all";
          var refined = __STMatch.refine(model, rtags, rmode);
          setStatus("Refined: " + refined.matchedShards.length + "/" + refined.total + " shard(s) match " + refined.filterLabel + ".", "ok");
          log("refine " + rtags.join(",") + " (" + rmode + ") -> " + refined.matchedShards.length + "/" + refined.total);
          renderResults(refined, model);
        });
        rf.appendChild(rbtn);
        results.appendChild(rf);
      }
    }

    // ---------- Verify tab ----------
    if (window.STVerifyUI) STVerifyUI.init({
      $: $, setStatus: setStatus, log: log, resolveTarget: resolveTarget, dlFolder: dlFolder, saveForm: saveForm,
      startPoll: startPoll, refreshState: refreshState, getDirHandle: function () { return dirHandle; }, STFiles: STFiles
    });

    // background progress push
    chrome.runtime.onMessage.addListener(function (m) {
      if (m && m.type === "ST_PROGRESS") setStatus(m.msg);
      if (m && (m.type === "ST_SCAN_DONE" || m.type === "ST_EVIDENCE_DONE" || m.type === "ST_VERIFY_DONE")) refreshState();
    });

    // restore on open (results + progress persist across popup close)
    refreshState();
  }

  return { render: render };
})();
