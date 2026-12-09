/*
 * scantag.match.js — pure Scope / Check / Refine logic (popup, service worker, Node tests).
 *   shard = { name, state, tags[], found, reason? }
 *   scan  = { env, origin, scopeType: "all" | "picked", shards[], at }
 *   check = { type: "all" | "any" | "not", tags[] } | { type: "state", values[] }
 *   view  = { levels: [{ checks[] }], onlyMatch: null | boolean, showTags: boolean }
 * EXACT, case-sensitive tag comparison.
 */
(function (root) {
  "use strict";

  function normTags(raw) {
    // Accept comma- or newline-separated input; trim; drop empties; dedupe.
    var parts = String(raw || "").split(/[\n,]+/);
    var out = [];
    var seen = Object.create(null);
    for (var i = 0; i < parts.length; i++) {
      var t = parts[i].trim();
      if (t && !seen[t]) { seen[t] = true; out.push(t); }
    }
    return out;
  }

  function pass(shard, check) {
    if (!shard || !shard.found) return false;
    if (check.type === "state") return check.values.indexOf(shard.state) !== -1;
    var has = function (t) { return shard.tags.indexOf(t) !== -1; };
    if (check.type === "all") return check.tags.every(has);
    if (check.type === "any") return check.tags.some(has);
    if (check.type === "not") return !check.tags.some(has);
    return false;
  }

  function matchAll(shard, checks) {
    return !!(shard && shard.found) && checks.every(function (c) { return pass(shard, c); });
  }

  function scopeAt(shards, levels, i) {
    var list = shards;
    for (var k = 0; k < i; k++) {
      var ch = levels[k].checks;
      list = list.filter(function (s) { return matchAll(s, ch); });
    }
    return list;
  }

  function cur(view) { return view.levels.length - 1; }

  function defaultOnlyMatch(scopeType, i) { return scopeType === "all" && i === 0; }

  function onlyMatch(scan, view) {
    return view.onlyMatch === null || view.onlyMatch === undefined
      ? defaultOnlyMatch(scan.scopeType, cur(view)) : !!view.onlyMatch;
  }

  function visible(scan, view) {
    var i = cur(view), list = scopeAt(scan.shards, view.levels, i), ch = view.levels[i].checks;
    return (onlyMatch(scan, view) && ch.length) ? list.filter(function (s) { return matchAll(s, ch); }) : list;
  }

  function countPass(list, check) { return list.filter(function (s) { return pass(s, check); }).length; }

  function label(check) {
    if (check.type === "state") return "State = " + check.values.join(" / ");
    if (check.type === "not") return "NOT has " + check.tags.join(", ");
    return "has " + check.tags.join(check.type === "any" ? " or " : " and ");
  }

  function head(check) {
    if (check.type === "state") return check.values.join("/");
    if (check.type === "not") return "¬" + check.tags.join(",");
    return check.tags.join(check.type === "any" ? "|" : "+");
  }

  function uniqAdd(arr, list) { list.forEach(function (t) { if (arr.indexOf(t) < 0) arr.push(t); }); }

  function focusTags(levels) {
    var ok = [], bad = [];
    levels.forEach(function (l) {
      l.checks.forEach(function (c) {
        if (c.type === "all" || c.type === "any") uniqAdd(ok, c.tags);
        else if (c.type === "not") uniqAdd(bad, c.tags);
      });
    });
    return { ok: ok, bad: bad };
  }

  function allTags(levels) {
    var out = [];
    levels.forEach(function (l) { l.checks.forEach(function (c) { if (c.tags) uniqAdd(out, c.tags); }); });
    return out;
  }

  function states(list) {
    var order = [], n = Object.create(null);
    list.forEach(function (s) {
      if (!s.found) return;
      if (!(s.state in n)) { n[s.state] = 0; order.push(s.state); }
      n[s.state]++;
    });
    return order.map(function (k) { return { state: k, n: n[k] }; });
  }

  // Report file name: {env}_{tag1}+{tag2}.png. "_ANY" is appended only when several
  // tags are OR-matched, so an ALL and an ANY report of the same tags never collide.
  function reportFileName(env, tags, mode) {
    function clean(s) {
      return String(s == null ? "" : s).trim()
        .replace(/[\/\\:*?"<>|\s]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+|-+$/g, "");
    }
    var e = clean(env) || "env";
    var t = (tags || []).map(clean).filter(Boolean);
    var body = e + "_" + (t.length ? t.join("+") : "tags");
    var suffix = (mode === "any" && t.length > 1) ? "_ANY" : "";
    var MAX = 120;
    if (body.length + suffix.length > MAX) body = body.slice(0, MAX - suffix.length - 5) + "+more";
    return body + suffix + ".png";
  }

  // Compare dotted versions numerically: cmpVersion("4.10", "4.9") > 0; missing parts count as 0.
  function cmpVersion(a, b) {
    var x = String(a || "0").split("."), y = String(b || "0").split(".");
    for (var i = 0; i < Math.max(x.length, y.length); i++) {
      var d = (parseInt(x[i], 10) || 0) - (parseInt(y[i], 10) || 0);
      if (d) return d > 0 ? 1 : -1;
    }
    return 0;
  }

  var api = {
    normTags: normTags, pass: pass, matchAll: matchAll, scopeAt: scopeAt, cur: cur,
    defaultOnlyMatch: defaultOnlyMatch, onlyMatch: onlyMatch, visible: visible, countPass: countPass,
    label: label, head: head, focusTags: focusTags, allTags: allTags, states: states,
    reportFileName: reportFileName, cmpVersion: cmpVersion
  };
  root.__STMatch = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
