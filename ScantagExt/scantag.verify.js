/*
 * scantag.verify.js — pure logic for "Verify shard" mode (popup + service worker + Node tests).
 *   parseTicket(text, globalMustNotRaw) -> { entries:[{shard,required[],mustNot[]}], warnings[], ignored }
 *   verifyAll(env, entries, fetchedShards) -> { env,total,passN,failN,pass,results[] }
 *   verifyFileName / summaryFileName
 * EXACT, case-sensitive. PASS = shard has every required tag, no extra tag, no must-not tag.
 */
(function (root) {
  "use strict";

  var TAG_RE = /^[A-Za-z0-9][A-Za-z0-9_.+\-]*$/;
  var SHARD_RE = /^[A-Za-z0-9][A-Za-z0-9_.\-]*$/;
  // "kvk017:"  "**kvk017:**"  "kvk018, kvk019:"   (NOT prose such as "Specify the shard tags below:")
  var HEADER_RE = /^\s*(?:#{1,6}\s*)?[*_`]*\s*([A-Za-z0-9][\w.\-]*(?:\s*[,;+&]\s*[A-Za-z0-9][\w.\-]*)*)\s*[*_`]*\s*:\s*[*_`]*\s*$/;
  var BULLET_RE = /^\s*(?:[*\-\u2022+]|\d+[.)])\s+(.*)$/;

  function uniqPush(arr, v) { if (arr.indexOf(v) < 0) arr.push(v); }
  function cleanTok(t) { return t.replace(/^[`*_'"]+|[`*_'".:]+$/g, ""); }
  function tokens(s) { return String(s || "").split(/[\s,;]+/).map(cleanTok).filter(Boolean); }

  // pulls ~~struck~~ and <s>/<del>/<strike> segments out of a line
  function extractStrike(s) {
    var strike = [];
    s = s.replace(/~~\s*([^~]+?)\s*~~/g, function (m, a) { strike.push(a); return " "; });
    s = s.replace(/<(s|del|strike)>\s*([\s\S]*?)\s*<\/\1>/gi, function (m, t, a) { strike.push(a); return " "; });
    return { rest: s, strike: strike };
  }

  function addTags(block, content, isBullet, lineNo, warnings, stats) {
    var st = extractStrike(content);
    var rest = st.rest.replace(/<[^>]+>/g, " ").replace(/\[[ xX]\]/g, " ");
    rest = rest.replace(/\([^)]*\)/g, function (m) { warnings.push("line " + lineNo + ": ignored note " + m); return " "; }).trim();
    // a plain (non-bullet) line is only a tag list if it has no loose words (avoids treating prose as tags)
    if (!isBullet && rest && !/^\S+(?:\s*,\s*\S+)*$/.test(rest)) { stats.ignored++; return; }
    var strikeTokens = [];
    st.strike.forEach(function (s) { tokens(s).forEach(function (t) { strikeTokens.push(t); }); });
    function accept(list, tok) {
      if (!TAG_RE.test(tok)) { warnings.push("line " + lineNo + ': ignored "' + tok + '" (not a valid tag name)'); return; }
      uniqPush(list, tok);
    }
    tokens(rest).forEach(function (t) { accept(block.required, t); });
    strikeTokens.forEach(function (t) { accept(block.mustNot, t); });
  }

  function parseTicket(text, globalMustNotRaw) {
    var warnings = [], blocks = [], cur = null, stats = { ignored: 0 };
    String(text == null ? "" : text).split(/\r?\n/).forEach(function (raw, idx) {
      var line = raw.replace(/\u00a0/g, " ").trim();
      if (!line) return;
      var h = HEADER_RE.exec(line);
      if (h) {
        var names = h[1].split(/\s*[,;+&]\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
        cur = { shards: names, required: [], mustNot: [], line: idx + 1 };
        blocks.push(cur); return;
      }
      if (!cur) { stats.ignored++; return; }
      var b = BULLET_RE.exec(line);
      addTags(cur, b ? b[1] : line, !!b, idx + 1, warnings, stats);
    });

    var map = Object.create(null), order = [];
    blocks.forEach(function (b) {
      b.shards.forEach(function (sh) {
        if (!SHARD_RE.test(sh)) { warnings.push('ignored shard name "' + sh + '"'); return; }
        var e = map[sh];
        if (!e) { e = map[sh] = { shard: sh, required: [], mustNot: [] }; order.push(sh); }
        else warnings.push(sh + ": declared more than once \u2014 lists merged");
        b.required.forEach(function (t) { uniqPush(e.required, t); });
        b.mustNot.forEach(function (t) { uniqPush(e.mustNot, t); });
      });
    });

    var gm = [];
    tokens(globalMustNotRaw).forEach(function (t) {
      if (!TAG_RE.test(t)) warnings.push('ignored "' + t + '" in "Must NOT have" (not a valid tag name)'); else uniqPush(gm, t);
    });

    var entries = [];
    order.forEach(function (sh) {
      var e = map[sh];
      gm.forEach(function (t) { uniqPush(e.mustNot, t); });
      e.mustNot = e.mustNot.filter(function (t) {
        if (e.required.indexOf(t) >= 0) { warnings.push(sh + ": " + t + " is both required and must-not \u2014 treated as required"); return false; }
        return true;
      });
      if (!e.required.length && !e.mustNot.length) { warnings.push(sh + ": no tags found under this header \u2014 skipped"); return; }
      entries.push(e);
    });
    return { entries: entries, warnings: warnings, ignored: stats.ignored };
  }

  function verifyShard(entry, fetched) {
    var res = {
      shard: entry.shard, found: !!(fetched && fetched.found), state: (fetched && fetched.state) || "",
      required: entry.required.slice(), mustNot: entry.mustNot.slice(), actual: (fetched && fetched.tags) ? fetched.tags.slice() : [],
      present: [], missing: [], extra: [], still: [], caseHints: [], pass: false, reason: ""
    };
    if (!res.found) { res.reason = (fetched && fetched.reason) || "shard not found (or its Shard Tags are not readable)"; return res; }
    var act = Object.create(null), req = Object.create(null), rem = Object.create(null);
    res.actual.forEach(function (t) { act[t] = 1; });
    res.required.forEach(function (t) { req[t] = 1; (act[t] ? res.present : res.missing).push(t); });
    res.mustNot.forEach(function (t) { rem[t] = 1; if (act[t]) res.still.push(t); });
    res.actual.forEach(function (t) { if (!req[t] && !rem[t]) uniqPush(res.extra, t); });
    res.extra.sort();
    res.missing.forEach(function (t) {
      for (var i = 0; i < res.actual.length; i++) {
        var a = res.actual[i];
        if (a !== t && a.toLowerCase() === t.toLowerCase()) { res.caseHints.push({ want: t, have: a }); break; }
      }
    });
    res.pass = !res.missing.length && !res.extra.length && !res.still.length;
    return res;
  }

  function verifyAll(env, entries, fetchedList) {
    var by = Object.create(null);
    (fetchedList || []).forEach(function (f) { by[f.name] = f; });
    var results = entries.map(function (e) { return verifyShard(e, by[e.shard]); });
    var passN = results.filter(function (r) { return r.pass; }).length;
    return { env: env, total: results.length, passN: passN, failN: results.length - passN, pass: results.length > 0 && passN === results.length, results: results };
  }

  function clean(s) {
    return String(s == null ? "" : s).trim().replace(/[\/\\:*?"<>|\s]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+|-+$/g, "");
  }
  function verifyFileName(env, shard, pass) { return (clean(env) || "env") + "_verify_" + (clean(shard) || "shard") + (pass ? "_PASS" : "_FAIL") + ".png"; }
  function summaryFileName(env) { return (clean(env) || "env") + "_verify_summary.png"; }

  var api = { parseTicket: parseTicket, verifyShard: verifyShard, verifyAll: verifyAll, verifyFileName: verifyFileName, summaryFileName: summaryFileName };
  root.__STVerify = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
