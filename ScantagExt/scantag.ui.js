/*
 * scantag.ui.js — popup UI (v4.2).
 * Tab "Scan shard": Scope (all / specific shards) -> Scan (service worker) -> Result with
 * ✓/✗ checks, Refine steps, PNG report and evidence capture. Tab "Verify shards" is
 * driven by scantag.verifyui.js (unchanged).
 * Storage: st_form (local, form input), st_run / st_scan / st_view (session).
 * Depends on: __STParse (parseEnv), __STMatch (logic), __STReport (PNG), STFiles (folder).
 */
window.ScanTag = (function () {
  "use strict";
  var ADMIN_RE = /^https:\/\/admin-remix-[^.]+\.[^.]+\.km\.globalworldwide\.com\//;
  var M = window.__STMatch;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function defaultView() { return { levels: [{ checks: [] }], onlyMatch: null, showTags: true }; }
  function hhmm(t) { var d = new Date(t || Date.now()); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }

  function render(mount) {
    mount.innerHTML =
      '<div id="st-update" class="st-upd hide"></div>' +
      '<div id="st-resume" class="st-resume" style="display:none"></div>' +
      '<div class="st-tabs"><button id="st-tab-search" class="st-tab on">Scan shard</button>' +
      '<button id="st-tab-verify" class="st-tab">Verify shards</button></div>' +
      '<div class="st-field" id="st-linkfield"><label>Env link <span class="st-hint">(blank = current tab)</span></label>' +
      '<input id="st-link" type="text" placeholder="https://admin-remix-design4.develop-us-east-2.km.globalworldwide.com/admin"></div>' +
      '<div class="st-field hide" id="st-envfield"><label>Env label</label><input id="st-env" type="text" placeholder="auto"></div>' +
      '<div id="st-fields-search">' +
        '<div class="st-field"><label>Scan scope</label><div class="st-seg">' +
          '<button id="st-scope-all">All shards</button><button id="st-scope-picked">Specific shards</button></div></div>' +
        '<div class="st-field" id="st-names-wrap"><label>Shard names <span class="st-hint">(comma / newline)</span></label>' +
          '<textarea id="st-names" rows="2" placeholder="kvk017, kvk018"></textarea></div>' +
        '<div class="st-note" id="st-allnote">Reads /admin, then opens every shard (slower on large envs).</div>' +
      '</div>' +
      '<div id="st-fields-verify" class="hide">' +
        '<div class="st-field"><label>Ticket list <span class="st-hint">(paste: <code>shard:</code> then <code>* tag</code> lines; <code>~~tag~~</code> = must NOT have)</span></label>' +
        '<textarea id="st-vticket" rows="7" placeholder="kvk017:\n* titans\n* bp-global\n* ~~slb-mapv4~~\n\nkvk018, kvk019:\n* titans"></textarea></div>' +
        '<div class="st-field"><label>Must NOT have <span class="st-hint">(extra, applies to every shard)</span></label>' +
        '<input id="st-vmust" type="text" placeholder="slb-mapv4, old-tag"></div>' +
        '<div class="st-field"><label>Evidence screenshots</label><select id="st-vevid">' +
          '<option value="all">All shards</option><option value="fail">Only FAIL shards</option><option value="none">None (reports only)</option></select></div>' +
      '</div>' +
      '<div class="st-save" id="st-savebox">' +
        '<div class="st-loc" id="st-loc"></div>' +
        '<div class="st-savebtns"><button id="st-pick" class="st-btn">Pick folder…</button>' +
        '<button id="st-reset" class="st-btn hide">Reset to Downloads</button></div>' +
        '<div class="st-lochint" id="st-lochint"></div>' +
      '</div>' +
      '<div id="st-act-search" class="st-actionrow"><button id="st-scan" class="st-btn st-primary">Scan</button>' +
      '<button id="st-clear" class="st-btn">Clear</button></div>' +
      '<button id="st-backres" class="st-link hide">\u2039 Back to result</button>' +
      '<div id="st-act-verify" class="st-actionrow hide"><button id="st-vprev" class="st-btn">Preview</button>' +
      '<button id="st-vrun" class="st-btn st-primary">Run verify</button><button id="st-vclear" class="st-btn">Clear</button></div>' +
      '<div id="st-vpreview" class="st-vpreview hide"></div>' +
      '<div id="st-results" class="hide"></div>' +
      '<div id="st-status" class="st-status"></div>' +
      '<pre id="st-log" class="st-log"></pre>' +
      '<div id="st-vresults" class="st-vresults hide"></div>';

    var $ = function (id) { return mount.querySelector(id); };
    var status = $("#st-status"), results = $("#st-results"), resume = $("#st-resume");
    var dirHandle = null, shownScanAt = 0, scanSentAt = 0, _poll = null, _notesShown = 0, curTab = "search";
    var scopeType = "all", screen = "start", scan = null, view = defaultView();
    var ui = { adding: false, addType: "all", showEv: false, pick: false, picks: [] };

    function setStatus(s, cls) { status.textContent = s || ""; status.className = "st-status" + (cls ? " " + cls : ""); }
    function log(s) { var L = $("#st-log"); if (!L) return; var t = new Date().toLocaleTimeString(); L.textContent += "[" + t + "] " + s + "\n"; L.scrollTop = L.scrollHeight; }
    function dlFolder(env) { return "ScanTag/" + (env || $("#st-env").value.trim() || "env"); }

    // ---------- visibility: tab x screen ----------
    function applyVis() {
      var v = curTab === "verify", res = !v && screen === "result";
      $("#st-tab-search").classList.toggle("on", !v); $("#st-tab-verify").classList.toggle("on", v);
      ["#st-fields-verify", "#st-act-verify", "#st-vpreview", "#st-vresults", "#st-envfield"].forEach(function (id) { $(id).classList.toggle("hide", !v); });
      ["#st-fields-search", "#st-act-search"].forEach(function (id) { $(id).classList.toggle("hide", v || res); });
      ["#st-linkfield", "#st-savebox"].forEach(function (id) { $(id).classList.toggle("hide", res); });
      results.classList.toggle("hide", !res);
      $("#st-backres").classList.toggle("hide", v || res || !scan);
      var p = scopeType === "picked";
      $("#st-scope-all").classList.toggle("on", !p); $("#st-scope-picked").classList.toggle("on", p);
      $("#st-names-wrap").classList.toggle("hide", !p); $("#st-allnote").classList.toggle("hide", p);
    }
    function setTab(name) { curTab = name === "verify" ? "verify" : "search"; applyVis(); saveForm(); }
    function setScope(t) { scopeType = t === "picked" ? "picked" : "all"; applyVis(); saveForm(); }
    $("#st-tab-search").addEventListener("click", function () { setTab("search"); });
    $("#st-tab-verify").addEventListener("click", function () { setTab("verify"); });
    $("#st-scope-all").addEventListener("click", function () { setScope("all"); });
    $("#st-scope-picked").addEventListener("click", function () { setScope("picked"); $("#st-names").focus(); });

    // ---------- form persistence ----------
    function saveForm() {
      chrome.storage.local.set({ st_form: {
        link: $("#st-link").value, env: $("#st-env").value, tab: curTab, scopeType: scopeType, names: $("#st-names").value,
        vticket: $("#st-vticket").value, vmust: $("#st-vmust").value, vevid: $("#st-vevid").value
      }});
    }
    ["#st-link", "#st-env", "#st-names", "#st-vticket", "#st-vmust", "#st-vevid"].forEach(function (id) {
      $(id).addEventListener("input", saveForm);
      $(id).addEventListener("change", saveForm);
    });
    chrome.storage.local.get("st_form").then(function (o) {
      var f = o && o.st_form; if (!f) { applyVis(); return; }
      if (f.link != null) $("#st-link").value = f.link;
      if (f.env != null) $("#st-env").value = f.env;
      if (f.names != null) $("#st-names").value = f.names;
      if (f.vticket != null) $("#st-vticket").value = f.vticket;
      if (f.vmust != null) $("#st-vmust").value = f.vmust;
      if (f.vevid) $("#st-vevid").value = f.vevid;
      scopeType = f.scopeType === "picked" ? "picked" : "all";
      curTab = f.tab === "verify" ? "verify" : "search";
      applyVis();
    });
    $("#st-backres").addEventListener("click", function () { screen = "result"; applyVis(); renderResult(); });
    $("#st-clear").addEventListener("click", function () {
      $("#st-names").value = ""; saveForm();
      scan = null; view = defaultView(); screen = "start"; results.innerHTML = ""; applyVis();
      setStatus("Cleared. (Save folder kept.)", "ok");
      chrome.runtime.sendMessage({ type: "ST_CLEAR_RUN", scope: "search" }); resume.style.display = "none";
      shownScanAt = 0;
    });

    // ---------- save location ----------
    function updateLocUI() {
      var loc = $("#st-loc"), reset = $("#st-reset");
      if (dirHandle) { loc.textContent = "Save to folder: " + dirHandle.name; loc.className = "st-loc folder"; reset.classList.remove("hide"); }
      else { loc.textContent = "Save to: Downloads/" + dlFolder() + " (default)"; loc.className = "st-loc"; reset.classList.add("hide"); }
    }
    function saveTarget() { return dirHandle ? dirHandle.name : "Downloads/" + dlFolder(scan && scan.env); }
    if (!STFiles.supported) { $("#st-pick").disabled = true; $("#st-pick").title = "Folder picker not supported"; }
    $("#st-pick").addEventListener("click", async function () {
      try { dirHandle = await STFiles.pick(); updateLocUI(); $("#st-lochint").textContent = "✅ Files will save here. After a Chrome restart you may need to click Allow once."; } catch (e) {}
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
    async function sendScan(origin, env, type, names) {
      // ignore the previous result until the new scan stores its own (avoids a stale flash)
      var o = await chrome.storage.session.get("st_scan");
      shownScanAt = o && o.st_scan ? o.st_scan.at : 0;
      screen = "start"; applyVis();
      setStatus("Scanning in background\u2026 you can switch tabs or close this popup.");
      scanSentAt = Date.now(); $("#st-scan").disabled = true; startPoll();
      try { await chrome.runtime.sendMessage({ type: "ST_SCAN", origin: origin, env: env, scopeType: type, names: names }); }
      catch (e) { scanSentAt = 0; $("#st-scan").disabled = false; setStatus("Could not start the scan: " + ((e && e.message) || e), "err"); return; }
      refreshState();
    }
    var starting = false; // blocks double clicks / Rescan while a scan is being started or running
    function scanBusy() { return starting || $("#st-scan").disabled; }
    $("#st-scan").addEventListener("click", async function () {
      if (scanBusy()) return;
      starting = true;
      try { await startScan(); } finally { starting = false; }
    });
    async function startScan() {
      var names = scopeType === "picked" ? M.normTags($("#st-names").value.replace(/[;\s]+/g, ",")) : [];
      if (scopeType === "picked" && !names.length) { setStatus("Enter at least one shard name.", "err"); $("#st-names").focus(); return; }
      var t = await resolveTarget();
      if (t.err) { setStatus(t.err, "err"); return; }
      var env = __STParse.parseEnv(new URL(t.origin).hostname); // Scan tab has no Env label field
      saveForm();
      // a new scan replaces the old result (a failed scan must not resurface it with a reset view)
      scan = null; view = defaultView(); ui.adding = false; ui.showEv = false;
      await chrome.storage.session.remove("st_scan");
      await chrome.storage.session.set({ st_view: view });
      await sendScan(t.origin, env, scopeType, names);
    }
    async function rescan() {
      if (!scan || scanBusy()) return;
      ui.showEv = false;
      starting = true;
      try { await sendScan(scan.origin, scan.env, scan.scopeType, scan.scopeType === "picked" ? scan.shards.map(function (s) { return s.name; }) : []); } finally { starting = false; }
    }

    // ---------- state polling / restore ----------
    function startPoll() { if (!_poll) _poll = setInterval(refreshState, 700); }
    function stopPoll() { if (_poll) { clearInterval(_poll); _poll = null; } }
    function dismissBtn() {
      var c = $("#st-runclose");
      if (c) c.addEventListener("click", function () { chrome.runtime.sendMessage({ type: "ST_CLEAR_RUN", scope: "banner" }); resume.style.display = "none"; });
    }

    function renderRun(run) {
      if (!run || run.phase === "idle" || run.phase === "scandone") { resume.style.display = "none"; return; }
      resume.style.display = "";
      if (run.phase === "scanning") {
        var sp = run.total ? Math.round((run.done / run.total) * 100) : 0;
        resume.innerHTML = '<div class="rtitle">Scanning (background)…</div><div>' + (run.total ? run.done + "/" + run.total + " · " : "") + esc(run.current || "") + "</div>" +
          '<div class="rbar"><div class="rfill" style="width:' + sp + '%"></div></div><div class="rnote">You can close the popup; progress is kept.</div>';
      } else if (run.phase === "scanerror") {
        resume.innerHTML = '<div class="rtitle err">Scan failed</div><div>' + esc(run.error || "") + "</div>" +
          '<button class="st-btn rclose" id="st-runclose">‹ Back</button>';
        dismissBtn();
      } else if (run.phase === "capturing") {
        var pct = run.total ? Math.round((run.done / run.total) * 100) : 0;
        resume.innerHTML = '<div class="rtitle">Evidence running (background)</div>' +
          "<div>" + run.done + "/" + run.total + (run.current ? " · " + esc(run.current) : "") + " → " + esc(run.folder) + "</div>" +
          '<div class="rbar"><div class="rfill" style="width:' + pct + '%"></div></div>';
      } else if (run.phase === "capturedone") {
        resume.innerHTML = '<div class="rtitle">Evidence done</div>' +
          "<div>Saved " + run.saved + "/" + run.total + (run.failed ? " · " + run.failed + " failed" : "") + " → " + esc(run.folder) + "</div>" +
          (run.saveNote ? '<div class="rerr">' + esc(run.saveNote) + "</div>" : "") +
          (run.error ? '<div class="rerr">Reason: ' + esc(run.error) + "</div>" : "") +
          '<button class="st-btn rclose" id="st-runclose">Dismiss</button>';
        dismissBtn();
      } else if (run.phase === "verifying") {
        var vp = run.total ? Math.round((run.done / run.total) * 100) : 0;
        resume.innerHTML = '<div class="rtitle">Verifying (background)</div>' +
          "<div>" + run.done + "/" + run.total + (run.current ? " · " + esc(run.current) : "") + " → " + esc(run.folder) + "</div>" +
          '<div class="rbar"><div class="rfill" style="width:' + vp + '%"></div></div>';
      } else if (run.phase === "verifydone" || run.phase === "verifyerror") {
        var vd = run.verdict, ok = run.phase === "verifydone" && vd && vd.pass;
        resume.innerHTML = (run.phase === "verifydone" && vd
            ? '<div class="rtitle' + (ok ? "" : " err") + '">Verify ' + (ok ? "PASS" : "FAIL") + " — " + vd.passN + "/" + vd.total + " shard(s) PASS</div>" +
              "<div>Saved " + run.saved + " file(s) → " + esc(run.folder) + (run.failed ? " · " + run.failed + " problem(s)" : "") + "</div>"
            : '<div class="rtitle err">Verify failed</div>') +
          (run.saveNote ? '<div class="rerr">' + esc(run.saveNote) + "</div>" : "") +
          (run.error ? '<div class="rerr">Reason: ' + esc(run.error) + "</div>" : "") +
          '<button class="st-btn rclose" id="st-runclose">Dismiss</button>';
        dismissBtn();
      } else { resume.style.display = "none"; }
    }

    async function refreshState() {
      var o = await chrome.storage.session.get(["st_run", "st_scan", "st_view", "st_vmodel"]);
      var run = o && o.st_run, vmodel = o && o.st_vmodel;
      renderRun(run);
      if (run && run.notes) {
        if (run.notes.length < _notesShown) _notesShown = 0; // a new run started
        for (; _notesShown < run.notes.length; _notesShown++) log(run.notes[_notesShown]);
      }
      // until the service worker's new run shows up, treat the old run state as stale
      var pending = !!scanSentAt && (!run || !run.at || run.at < scanSentAt);
      if (!pending) scanSentAt = 0;
      var busy = pending || (run && (run.phase === "scanning" || run.phase === "scanerror"));
      if (o && o.st_scan && !busy && o.st_scan.at !== shownScanAt) {
        shownScanAt = o.st_scan.at; scan = o.st_scan;
        view = (o.st_view && o.st_view.levels && o.st_view.levels.length) ? o.st_view : defaultView();
        screen = "result"; applyVis(); renderResult();
        if (run && run.phase === "scandone") setStatus("Scanned " + scan.shards.length + " shard(s).", "ok");
      }
      if (run && run.phase === "scanerror") setStatus(run.error || "Scan failed.", "err");
      $("#st-scan").disabled = !!(pending || (run && run.phase === "scanning"));
      if (window.STVerifyUI) STVerifyUI.onState(run, vmodel);
      var active = pending || run && (run.phase === "scanning" || run.phase === "capturing" || run.phase === "verifying");
      if (active) startPoll(); else stopPoll();
    }

    // ---------- result ----------
    function saveView() { ui.showEv = false; ui.picks = []; chrome.storage.session.set({ st_view: view }); }

    function crumbText(i) {
      if (i === 0) return scan.scopeType === "picked" ? scan.shards.length + " specific shards" : "All · " + scan.shards.length;
      return view.levels[i - 1].checks.map(M.label).join(", ") + " · " + M.scopeAt(scan.shards, view.levels, i).length;
    }

    function missText(s) { return s.reason && s.reason !== "HTTP 404" ? "could not read (" + s.reason + ")" : "not found in env"; }

    function tagChips(s, focus) {
      if (!s.tags.length) return '<span class="st-muted">(no tags)</span>';
      return s.tags.map(function (t) {
        var cls = focus.ok.indexOf(t) >= 0 ? " ok" : focus.bad.indexOf(t) >= 0 ? " bad" : "";
        return '<span class="st-tg' + cls + '">' + esc(t) + "</span>";
      }).join("");
    }

    function renderResult() {
      if (!scan) { results.innerHTML = ""; return; }
      var lv = M.cur(view), scope = M.scopeAt(scan.shards, view.levels, lv), checks = view.levels[lv].checks;
      var vis = M.visible(scan, view), focus = M.focusTags(view.levels), only = M.onlyMatch(scan, view);
      var matched = scope.filter(function (s) { return M.matchAll(s, checks); });
      var canCap = vis.filter(function (s) { return s.found; });
      if (ui.picks.length !== canCap.length) ui.picks = canCap.map(function () { return true; });

      var h = '<div class="st-rhead"><span>' + esc(scan.env) + " · " + (scan.scopeType === "picked" ? "specific shards" : "all shards") + " · scan " + hhmm(scan.at) + "</span>" +
        '<span><button class="st-link" data-act="rescan">Rescan</button> · <button class="st-link" data-act="scope">Change scope</button></span></div>';
      h += '<div class="st-crumbs">' + view.levels.map(function (l, i) {
        return (i ? '<span class="st-sep">›</span>' : "") + '<button class="' + (i === lv ? "cur" : "") + '" data-act="back" data-i="' + i + '">' + esc(crumbText(i)) + "</button>";
      }).join("") + "</div>";
      h += '<div class="st-checks">' + checks.map(function (c, i) {
        return '<div class="st-ck">✓/✗ <code>' + esc(M.label(c)) + '</code><span class="st-ckn">' + M.countPass(scope, c) + "/" + scope.length + ' shards</span>' +
          '<button title="Remove check" data-act="rmcheck" data-i="' + i + '">\u00d7</button></div>';
      }).join("") + (ui.adding ? "" : '<button class="st-add" data-act="adding">+ Add check (has tag / NOT has tag / State)</button>') + "</div>";
      if (ui.adding) h += addHtml(scope);

      h += '<div class="st-opts"><span><b>' + (checks.length ? matched.length + "/" + scope.length + " shards match" : scope.length + " shards") + "</b>" +
        (vis.length < scope.length ? " · showing " + vis.length : "") + "</span><span class=\"st-optr\">" +
        (checks.length ? '<label><input type="checkbox" data-act="only"' + (only ? " checked" : "") + "> matches only</label>" : "") +
        '<label><input type="checkbox" data-act="tags"' + (view.showTags ? " checked" : "") + "> show tags</label></span></div>";
      h += tableHtml(vis, checks, focus);

      h += '<div class="st-foot">' + (checks.length && matched.length ? '<button class="st-btn" data-act="refine">Refine within ' + matched.length + " ›</button>" : "") +
        '<button class="st-btn" data-act="png">Save PNG</button>' +
        '<button class="st-btn st-primary" data-act="cap"' + (canCap.length ? "" : " disabled") + ">Capture evidence</button></div>";
      if (ui.showEv && canCap.length) {
        var n = ui.picks.filter(Boolean).length;
        h += '<div class="st-cap">Capture <b>' + n + "</b> shown shard(s) → " + esc(saveTarget()) +
          (ui.pick ? '<div class="st-capgrid">' + canCap.map(function (s, i) {
            return '<label><input type="checkbox" data-act="pickone" data-i="' + i + '"' + (ui.picks[i] ? " checked" : "") + "> " + esc(s.name) + "</label>";
          }).join("") + "</div>" : "") +
          '<div class="st-caprow"><button class="st-btn st-primary st-sm" data-act="capstart"' + (n ? "" : " disabled") + ">Start</button>" +
          '<button class="st-btn st-sm" data-act="pick">' + (ui.pick ? "Hide list" : "Pick shards…") + "</button></div></div>";
      }
      results.innerHTML = h;
      var inp = results.querySelector("#st-cv"); if (inp && inp.tagName === "INPUT") inp.focus();
    }

    function addHtml(scope) {
      var tb = function (v, t) { return '<button class="' + (ui.addType === v ? "on" : "") + '" data-act="type" data-v="' + v + '">' + t + "</button>"; };
      var field = ui.addType === "state"
        ? '<select id="st-cv">' + M.states(scope).map(function (x) { return '<option value="' + esc(x.state) + '">' + esc(x.state || "(empty)") + " (" + x.n + ")</option>"; }).join("") + "</select>"
        : '<input type="text" id="st-cv" placeholder="tag-a, tag-b">';
      return '<div class="st-pop"><div class="st-types">' + tb("all", "Has all tags") + tb("any", "Has any tag") + tb("not", "Does NOT have tag") + tb("state", "State is") + "</div>" +
        '<div class="st-poprow">' + field + '<button class="st-btn st-primary st-sm" data-act="add">Add</button><button class="st-btn st-sm" data-act="cancel">Cancel</button></div></div>';
    }

    function tableHtml(list, checks, focus) {
      if (!list.length) return '<div class="st-tbl"><div class="st-empty">No shard matches.<br>Remove a check (\u00d7) or untick "matches only".</div></div>';
      var cols = "minmax(62px,auto) 92px 40px" + checks.map(function () { return " minmax(38px,1fr)"; }).join("");
      var h = '<div class="st-tbl"><div class="st-tr st-th" style="grid-template-columns:' + cols + '"><span>Shard</span><span>State</span><span class="c">Tags</span>' +
        checks.map(function (c) { return '<span class="c" title="' + esc(M.label(c)) + '">' + esc(M.head(c)) + "</span>"; }).join("") + "</div>";
      list.forEach(function (s) {
        if (!s.found) {
          h += '<div class="st-tr miss" style="grid-template-columns:' + cols + '"><b>' + esc(s.name) + '</b><span style="grid-column:2/-1">' + esc(missText(s)) + '</span></div>';
          return;
        }
        var m = M.matchAll(s, checks);
        h += '<div class="st-tr' + (checks.length && !m ? " nomatch" : "") + '" style="grid-template-columns:' + cols + '"><b>' + esc(s.name) + "</b>" +
          '<span><span class="st-st ' + esc(String(s.state || "").toLowerCase()) + '">' + esc(s.state || "—") + '</span></span><span class="c">' + s.tags.length + "</span>" +
          checks.map(function (c) { var y = M.pass(s, c); return '<span class="c ' + (y ? "y" : "x") + '">' + (y ? "✓" : "✗") + "</span>"; }).join("") +
          (view.showTags ? '<span class="st-tags">' + tagChips(s, focus) + "</span>" : "") + "</div>";
      });
      return h + "</div>";
    }

    function addCheck() {
      var f = results.querySelector("#st-cv"); if (!f) return;
      var lv = M.cur(view);
      if (ui.addType === "state") {
        if (!f.options.length) { setStatus("No shard in this scope was found, so there is no State to check.", "err"); return; }
        view.levels[lv].checks.push({ type: "state", values: [f.value] });
      }
      else { var t = M.normTags(f.value); if (!t.length) { f.focus(); return; } view.levels[lv].checks.push({ type: ui.addType, tags: t }); }
      ui.adding = false; view.onlyMatch = null; saveView(); renderResult();
    }

    async function savePng() {
      var canvas = __STReport.renderReportCanvas({ scan: scan, view: view });
      var dataUrl = canvas.toDataURL("image/png");
      var repName = M.reportFileName(scan.env, M.allTags(view.levels), "all");
      if (dirHandle) {
        if (!(await STFiles.ensurePermission(dirHandle))) { setStatus("Folder permission denied.", "err"); return; }
        try { var nm = await STFiles.writeFile(dirHandle, repName, await STFiles.dataUrlToBlob(dataUrl)); setStatus("Report saved: " + nm + " → " + dirHandle.name, "ok"); }
        catch (e) { setStatus("Save failed: " + e.message, "err"); }
      } else {
        chrome.runtime.sendMessage({ type: "ST_DOWNLOAD_REPORT", dataUrl: dataUrl, env: scan.env, filename: repName, folder: dlFolder(scan.env) });
        setStatus("Report download started: " + repName, "ok");
      }
    }

    async function startCapture() {
      try {
        var canCap = M.visible(scan, view).filter(function (s) { return s.found; });
        var chosen = canCap.filter(function (s, i) { return ui.picks[i]; }).map(function (s) { return s.name; });
        if (!chosen.length) { setStatus("Select at least one shard.", "err"); return; }
        // folder mode needs the permission to be "granted" NOW (the background writer cannot prompt)
        var saveMode = "downloads", folderName = "";
        if (dirHandle) {
          var granted = false;
          try { granted = await STFiles.ensurePermission(dirHandle); } catch (e) { log("folder permission error: " + (e && e.message)); }
          if (granted) { saveMode = "folder"; folderName = dirHandle.name; }
          else setStatus("Folder not usable — saving to Downloads instead.", "err");
        }
        log("Capture: " + chosen.length + " shard(s), save=" + saveMode + (folderName ? " (" + folderName + ")" : ""));
        setStatus("Capturing in background… you can switch tabs or close this popup.");
        var r = await chrome.runtime.sendMessage({
          type: "ST_CAPTURE_EVIDENCE", origin: scan.origin, env: scan.env, shards: chosen, hl: M.focusTags(view.levels),
          saveMode: saveMode, folderName: folderName, folder: dlFolder(scan.env)
        });
        log("SW ack=" + JSON.stringify(r));
        ui.showEv = false; renderResult();
        startPoll(); refreshState();
      } catch (e) {
        log("HANDLER ERROR: " + (e && e.message ? e.message : e));
        setStatus("Capture handler error: " + (e && e.message ? e.message : e), "err");
      }
    }

    results.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]"); if (!b || !results.contains(b)) return;
      var act = b.getAttribute("data-act"), i = +b.getAttribute("data-i");
      if (b.tagName === "INPUT") return; // checkboxes handled on change
      if (act === "rescan") rescan();
      else if (act === "scope") { screen = "start"; applyVis(); setStatus(""); }
      else if (act === "back") { view.levels = view.levels.slice(0, i + 1); view.onlyMatch = null; ui.adding = false; saveView(); renderResult(); }
      else if (act === "rmcheck") { view.levels[M.cur(view)].checks.splice(i, 1); view.onlyMatch = null; saveView(); renderResult(); }
      else if (act === "adding") { ui.adding = true; renderResult(); }
      else if (act === "type") { ui.addType = b.getAttribute("data-v"); renderResult(); }
      else if (act === "add") addCheck();
      else if (act === "cancel") { ui.adding = false; renderResult(); }
      else if (act === "refine") { view.levels.push({ checks: [] }); view.onlyMatch = null; ui.adding = false; saveView(); renderResult(); }
      else if (act === "png") savePng();
      else if (act === "cap") { ui.showEv = !ui.showEv; ui.picks = []; renderResult(); }
      else if (act === "pick") { ui.pick = !ui.pick; renderResult(); }
      else if (act === "capstart") startCapture();
    });
    results.addEventListener("change", function (e) {
      var b = e.target; var act = b.getAttribute && b.getAttribute("data-act"); if (!act) return;
      if (act === "only") { view.onlyMatch = b.checked; saveView(); renderResult(); }
      else if (act === "tags") { view.showTags = b.checked; saveView(); renderResult(); }
      else if (act === "pickone") { ui.picks[+b.getAttribute("data-i")] = b.checked; renderResult(); }
    });
    results.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.id === "st-cv") { e.preventDefault(); addCheck(); } });

    // ---------- version gate (st_update is written by the service worker's checkUpdate) ----------
    // Checked on every popup open. Older than GitHub main -> the whole tool is replaced by "Update required".
    // A failed check never blocks (offline must not stop the team), unless a newer version was already known.
    var UPDATE_ZIP = "https://github.com/Nintest01/qa-scanshard-tags/archive/refs/heads/main.zip";
    var curVer = chrome.runtime.getManifest().version, upd = null, updBox = $("#st-update"), updMsg = "";
    var hdr = document.querySelector(".hdr"); if (hdr) hdr.textContent = "ScanTag v" + curVer;
    function renderUpdate() {
      var blocked = !!(upd && upd.latest && M.cmpVersion(upd.latest, curVer) > 0);
      mount.classList.toggle("st-gated", blocked);
      updBox.classList.toggle("hide", !blocked);
      if (!blocked) return;
      var downloaded = upd.downloadedVer === upd.latest; // kept in st_update across popup closes
      updBox.innerHTML = '<div class="utitle">Update required</div>' +
        "<div>ScanTag v" + esc(upd.latest) + " is available. You have v" + esc(curVer) + ".</div>" +
        (downloaded
          ? "<div class=\"usteps\">Downloaded ScanTag-main.zip.<br>1. Unzip it.<br>2. Copy its <code>ScantagExt</code> folder over your current <code>ScantagExt</code> folder.<br>3. Click Reload.</div>" +
            '<div class="ubtns"><button class="st-btn st-primary st-sm" data-u="reload">Reload</button><button class="st-btn st-sm" data-u="dl">Download again</button><button class="st-btn st-sm" data-u="check">Check again</button></div>'
          : "<div>Download the new version to keep using ScanTag.</div>" +
            '<div class="ubtns"><button class="st-btn st-primary st-sm" data-u="dl">Download</button><button class="st-btn st-sm" data-u="check">Check again</button></div>') +
        (updMsg ? '<div class="umsg">' + esc(updMsg) + "</div>" : "");
    }
    function checkNow(feedback) {
      return chrome.runtime.sendMessage({ type: "ST_CHECK_UPDATE" })
        .then(function (u) { if (u) upd = u; return !!u && !u.error; }, function () { return false; })
        .then(function (ok) {
          if (feedback) updMsg = !ok ? "Could not reach GitHub. Try again later." : "Checked: v" + upd.latest + " is still the newest version.";
          renderUpdate(); updMsg = "";
        });
    }
    updBox.addEventListener("click", function (e) {
      var b = e.target.closest("[data-u]"); if (!b) return;
      var act = b.getAttribute("data-u");
      updMsg = "";
      if (act === "dl") {
        chrome.downloads.download({ url: UPDATE_ZIP, filename: "ScanTag-main.zip", conflictAction: "uniquify", saveAs: false })
          .then(function () { upd.downloadedVer = upd.latest; chrome.storage.local.set({ st_update: upd }); renderUpdate(); })
          .catch(function (err) { updMsg = "Download failed: " + ((err && err.message) || err); renderUpdate(); });
      } else if (act === "check") { updMsg = "Checking\u2026"; renderUpdate(); checkNow(true); }
      else if (act === "reload") chrome.runtime.reload();
    });
    chrome.storage.local.get("st_update").then(function (o) {
      upd = o && o.st_update; renderUpdate(); // a newer version already known -> blocked at once
      checkNow();                              // then always re-check GitHub
    });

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
    applyVis();
    refreshState();
  }

  return { render: render };
})();
