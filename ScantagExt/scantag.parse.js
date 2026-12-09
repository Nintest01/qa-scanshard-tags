/*
 * admin-parse.js — pure parsing helpers for KM Admin pages.
 * Attaches to globalThis.__STParse (for chrome.scripting injection) and
 * exports via module.exports (for Node unit tests with jsdom's DOMParser).
 *
 * Selectors verified live against design4 (2026-09-24):
 *  - Shard list:  a[href^="/admin/shards/"] filtered to /^\/admin\/shards\/[^\/?#]+$/
 *                 (drops the "all?term=..." decoy anchor)
 *  - Shard Tags:  <tr> whose label cell text === "Shard Tags", chips = .MuiChip-label
 *  - State:       <tr> whose label cell text === "State", value = last cell text
 */
(function (root) {
  "use strict";

  function getDoc(html) {
    return new DOMParser().parseFromString(html, "text/html");
  }

  // "admin-remix-design4.develop-us-east-2.km..." -> "design4"
  function parseEnv(hostname) {
    if (!hostname) return "";
    var first = String(hostname).split(".")[0];
    return first.replace(/^admin-remix-/, "");
  }

  function parseShardList(html) {
    var doc = getDoc(html);
    var out = [];
    var seen = Object.create(null);
    var anchors = doc.querySelectorAll('a[href^="/admin/shards/"]');
    for (var i = 0; i < anchors.length; i++) {
      var href = anchors[i].getAttribute("href") || "";
      var m = href.match(/^\/admin\/shards\/([^\/?#]+)$/);
      if (!m) continue; // drops "all?term=..." and any sub-paths
      var name = decodeURIComponent(m[1]);
      if (!seen[name]) { seen[name] = true; out.push(name); }
    }
    return out;
  }

  // Find the value cell of the row whose label cell equals `label`.
  function rowValue(doc, label) {
    var candidates = doc.querySelectorAll("th, td, div");
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el.children.length === 0 && el.textContent.trim() === label) {
        var row = el.closest("tr");
        if (!row) return null;
        var cells = row.children;
        if (!cells.length) return null;
        return cells[cells.length - 1].textContent.trim();
      }
    }
    return null;
  }

  // Locate the row for a given label and return it (for scoped chip queries).
  function rowFor(doc, label) {
    var candidates = doc.querySelectorAll("th, td, div");
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el.children.length === 0 && el.textContent.trim() === label) {
        return el.closest("tr");
      }
    }
    return null;
  }

  function parseTags(doc) {
    var row = rowFor(doc, "Shard Tags");
    var scope = row || doc;
    var chips = scope.querySelectorAll(".MuiChip-label");
    if (!chips.length && row) {
      // fallback: whole document
      chips = doc.querySelectorAll(".MuiChip-label");
    }
    var tags = [];
    for (var i = 0; i < chips.length; i++) {
      var t = chips[i].textContent.trim();
      if (t) tags.push(t);
    }
    return tags;
  }

  // found = the page really is this shard's detail page: it has a "Shard Tags" row, or
  // its "Name" row equals the requested name (a shard with zero tags may hide the tags row).
  function parseShardDetail(html, name) {
    var doc = getDoc(html);
    var state = rowValue(doc, "State") || "";
    var found = !!rowFor(doc, "Shard Tags") || rowValue(doc, "Name") === name;
    return { name: name, state: state, tags: parseTags(doc), found: found };
  }

  var api = {
    parseEnv: parseEnv,
    parseShardList: parseShardList,
    parseShardDetail: parseShardDetail
  };

  root.__STParse = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
