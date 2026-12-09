/*
 * exact-match.js — pure matching helpers (shared).
 * EXACT = full-token, case-sensitive equality. Each queried tag is matched
 * independently (no AND/OR combining).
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

  function holds(shard, tag) {
    return shard.tags.indexOf(tag) !== -1; // exact, case-sensitive
  }

  // Build the report/result model. mode "all" = shard must have ALL queried tags
  // (AND); mode "any" = at least one (OR). Each tag is still tracked per-shard
  // for the matrix so you can see why a shard qualifies.
  function buildResult(env, shards, queriedTags, mode) {
    mode = (mode === "any") ? "any" : "all";
    var perTag = {};
    queriedTags.forEach(function (tag) { perTag[tag] = []; });

    var matrix = shards.map(function (s) {
      var row = { shard: s.name, state: s.state, holds: {}, all: queriedTags.length > 0, any: false };
      queriedTags.forEach(function (tag) {
        var has = holds(s, tag);
        row.holds[tag] = has;
        if (has) { perTag[tag].push(s.name); row.any = true; }
        else { row.all = false; }
      });
      row.match = (mode === "all") ? row.all : row.any;
      return row;
    });

    var matchedShards = matrix.filter(function (r) { return r.match; }).map(function (r) { return r.shard; });

    var collisions = [];
    shards.forEach(function (s) {
      s.tags.forEach(function (tag) {
        queriedTags.forEach(function (q) {
          if (tag !== q && tag.indexOf(q) !== -1) collisions.push({ shard: s.name, tag: tag, query: q });
        });
      });
    });

    return {
      env: env, total: shards.length, queriedTags: queriedTags, matchMode: mode,
      perTag: perTag, matrix: matrix, matchedShards: matchedShards, collisions: collisions
    };
  }

  function joinTags(tags, mode) { return tags.join(mode === "any" ? " OR " : " AND "); }
  function part(tags, mode) {
    var s = joinTags(tags, mode);
    return (tags.length > 1 && mode === "any") ? "(" + s + ")" : s;
  }

  // Refine a result: keep only the shards that matched so far, add new tag(s) as
  // extra columns (tags accumulate), and re-apply the new filter on top of the
  // previous one. Report then shows: subset shards x ALL tags filtered so far.
  function refine(parent, newTags, mode) {
    mode = (mode === "any") ? "any" : "all";
    var set = {};
    parent.matchedShards.forEach(function (n) { set[n] = true; });
    var subset = (parent.allShards || []).filter(function (s) { return set[s.name]; });

    // cumulative columns: previous tags + new ones not already present
    var cum = parent.queriedTags.slice();
    newTags.forEach(function (t) { if (cum.indexOf(t) < 0) cum.push(t); });

    // base model gives per-tag presence for every cumulative tag
    var m = buildResult(parent.env, subset, cum, "all");

    // overall match = previous filter (true for every subset shard) AND new filter
    m.matrix.forEach(function (r) {
      var any = false, all = newTags.length > 0;
      newTags.forEach(function (t) { if (r.holds[t]) any = true; else all = false; });
      r.match = (mode === "all") ? all : any;
    });
    m.matchedShards = m.matrix.filter(function (r) { return r.match; }).map(function (r) { return r.shard; });

    var parts = (parent.filterParts || [part(parent.queriedTags, parent.matchMode)]).slice();
    parts.push(part(newTags, mode));
    m.filterParts = parts;
    m.filterLabel = parts.join(" AND ");
    m.modeLabel = "REFINED x" + (parts.length - 1);
    m.matchMode = mode;
    m.scopeNote = "Refined within " + subset.length + " shard(s) from the previous result";
    m.origin = parent.origin;
    m.allShards = subset;
    m.__parent = parent;
    return m;
  }

  // Report file name: {env}_{tag1}+{tag2}.png (all tags currently filtering, so a
  // refined report carries every tag). "_ANY" is appended only when several tags are
  // OR-matched, so an ALL and an ANY report of the same tags never collide.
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

  var api = { normTags: normTags, holds: holds, buildResult: buildResult, refine: refine, reportFileName: reportFileName };
  root.__STMatch = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
