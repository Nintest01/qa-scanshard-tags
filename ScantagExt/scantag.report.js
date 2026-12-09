/*
 * report-canvas.js — draws the Shard Tag Scan Report onto a canvas (PNG export).
 * AND/ANY aware: headline = shards matching ALL (or ANY) queried tags; the matrix
 * shows each tag's presence plus a MATCH column, qualifying rows highlighted.
 */
(function (root) {
  "use strict";

  var C = {
    ink: "#1c2230", muted: "#5b6577", line: "#dfe3ea", accent: "#2f4a7a",
    present: "#0f8a4d", presentBg: "#e7f6ee", absent: "#9aa3b2",
    warn: "#b5451b", warnBg: "#fcefe8", headBg: "#f0f2f5", matchBg: "#eef7f1"
  };
  var SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  var MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  var W = 1000, L = 56, R = W - 56, SCALE = 2;

  function fmtDate() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function roundRect(ctx, x, y, w, h, r) {
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function txt(ctx, x, y, s, font, size, color, weight) {
    ctx.font = (weight || "normal") + " " + size + "px " + font;
    ctx.fillStyle = color; ctx.textBaseline = "top"; ctx.fillText(s, x, y);
  }

  function run(ctx, data, draw) {
    var tags = data.queriedTags;
    var mode = data.matchMode === "any" ? "any" : "all";
    var joiner = mode === "all" ? " AND " : " OR ";
    var modeLabel = data.modeLabel || (mode === "all" ? "ALL (AND)" : "ANY (OR)");
    var filterLabel = data.filterLabel || tags.join(joiner);
    var y = 40;

    if (draw) { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, 6000); }

    if (draw) txt(ctx, L, y, "Shard Tag Scan Report", SANS, 24, C.ink, "bold");
    y += 34;
    if (draw) txt(ctx, L, y, "Kingdom Marker \u00b7 Admin \u2014 shard tag presence check", SANS, 12.5, C.muted);
    y += 22;
    if (draw) { ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke(); }
    y += 20;

    var cols = [L, L + 315, L + 630];
    function meta(cx, yy, k, v) { if (!draw) return; txt(ctx, cx, yy, k, SANS, 11, C.muted); txt(ctx, cx, yy + 16, v, MONO, 13, C.ink); }
    meta(cols[0], y, "ENVIRONMENT", data.env || "\u2014");
    meta(cols[1], y, "SHARDS TOTAL", String(data.total));
    meta(cols[2], y, "MATCH RULE", "EXACT");
    y += 52;
    meta(cols[0], y, "QUERIED TAGS", tags.join(", "));
    meta(cols[1], y, "MATCH MODE", modeLabel);
    meta(cols[2], y, "GENERATED", fmtDate());
    y += 54;
    if (draw) { ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke(); }
    y += 26;

    var matched = data.matchedShards || [];
    if (draw) {
      txt(ctx, L, y, "Result \u2014 shards with ", SANS, 15, C.ink, "bold");
      ctx.font = "bold 15px " + SANS;
      var pfx = ctx.measureText("Result \u2014 shards with ").width;
      txt(ctx, L + pfx, y, filterLabel, MONO, 14, C.accent, "bold");
      ctx.font = "bold 14px " + MONO;
      var tw = ctx.measureText(filterLabel).width;
      txt(ctx, L + pfx + tw + 12, y, "(" + matched.length + ")", MONO, 13, C.muted);
    }
    y += 30;
    var x = L, chH = 26, padX = 13, gap = 9, lineH = 36;
    ctx.font = "12px " + MONO;
    if (!matched.length) {
      if (draw) txt(ctx, L, y, "none", SANS, 12.5, C.muted);
      y += 22;
    } else {
      matched.forEach(function (name) {
        var w = ctx.measureText(name).width + padX * 2;
        if (x + w > R) { x = L; y += lineH; }
        if (draw) {
          ctx.fillStyle = C.presentBg; ctx.strokeStyle = C.present; ctx.lineWidth = 1.1;
          roundRect(ctx, x, y, w, chH, 13); ctx.fill(); ctx.stroke();
          ctx.fillStyle = C.present; ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.font = "12px " + MONO;
          ctx.fillText(name, x + w / 2, y + chH / 2 + 1);
          ctx.textAlign = "left"; ctx.textBaseline = "top";
        }
        x += w + gap;
      });
      y += chH + 8;
    }
    y += 22;

    if (draw) txt(ctx, L, y, "Match matrix \u2014 " + (data.scopeNote ? data.total + " shard(s) \u00b7 " + data.scopeNote : "all " + data.total + " shards"), SANS, 15, C.ink, "bold");
    y += 24;
    var matchW = 86;
    var cShard = L, cState = L + 175, cTag0 = L + 340;
    var avail = (R - matchW) - cTag0;
    var tagColW = Math.min(140, avail / Math.max(1, tags.length));
    var cMatch = R - matchW;
    var rowH = 32;

    if (draw) {
      ctx.fillStyle = C.headBg; ctx.fillRect(L, y, R - L, rowH);
      ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(L, y, R - L, rowH);
      txt(ctx, cShard + 12, y + 9, "Shard", SANS, 11.5, C.muted, "bold");
      txt(ctx, cState + 12, y + 9, "State", SANS, 11.5, C.muted, "bold");
      ctx.textAlign = "center";
      tags.forEach(function (t, i) { ctx.font = "bold 11.5px " + MONO; ctx.fillStyle = C.muted; ctx.fillText(t, cTag0 + tagColW * i + tagColW / 2, y + 9); });
      ctx.font = "bold 11.5px " + SANS; ctx.fillStyle = C.accent; ctx.fillText("MATCH", cMatch + matchW / 2, y + 9);
      ctx.textAlign = "left";
    }
    y += rowH;

    data.matrix.forEach(function (rw) {
      if (draw) {
        ctx.fillStyle = rw.match ? C.matchBg : "#ffffff";
        ctx.fillRect(L, y, R - L, rowH);
        tags.forEach(function (t, i) { if (rw.holds[t]) { ctx.fillStyle = C.presentBg; ctx.fillRect(cTag0 + tagColW * i, y, tagColW, rowH); } });
        ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(L, y, R - L, rowH);
        txt(ctx, cShard + 12, y + 9, rw.shard, MONO, 12.5, C.ink, "bold");
        txt(ctx, cState + 12, y + 10, rw.state, MONO, 11, C.muted);
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        tags.forEach(function (t, i) {
          var has = rw.holds[t]; ctx.font = "bold 13px " + MONO; ctx.fillStyle = has ? C.present : C.absent;
          ctx.fillText(has ? "\u2713" : "\u2013", cTag0 + tagColW * i + tagColW / 2, y + rowH / 2 + 1);
        });
        ctx.font = "bold 13px " + MONO; ctx.fillStyle = rw.match ? C.present : C.absent;
        ctx.fillText(rw.match ? "\u2713" : "\u2013", cMatch + matchW / 2, y + rowH / 2 + 1);
        ctx.textAlign = "left"; ctx.textBaseline = "top";
      }
      y += rowH;
    });

    y += 24;
    if (data.collisions && data.collisions.length) {
      var seen = {}, items = [];
      data.collisions.forEach(function (c) { var k = c.tag + "@" + c.shard; if (!seen[k]) { seen[k] = 1; items.push(c.tag + " (" + c.shard + ")"); } });
      var noteH = 58;
      if (draw) {
        ctx.fillStyle = C.warnBg; ctx.strokeStyle = "#eabfa8"; ctx.lineWidth = 1;
        roundRect(ctx, L, y, R - L, noteH, 4); ctx.fill(); ctx.stroke();
        txt(ctx, L + 16, y + 12, "Note \u2014 EXACT match", SANS, 11.5, C.warn, "bold");
        txt(ctx, L + 16, y + 32, "contains-match would misfire on: " + items.slice(0, 6).join(", "), SANS, 11, C.ink);
      }
      y += noteH + 20;
    }

    if (draw) { ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke(); }
    y += 16;
    if (draw) txt(ctx, L, y, "Scan: /admin -> each /admin/shards/<name> -> Shard Tags -> exact " + modeLabel + " filter.", MONO, 10, C.muted);
    y += 24;
    return y;
  }

  function renderReportCanvas(data) {
    var canvas = document.createElement("canvas");
    var ctx = canvas.getContext("2d");
    var h = run(ctx, data, false);
    canvas.width = Math.round(W * SCALE);
    canvas.height = Math.round(h * SCALE);
    ctx = canvas.getContext("2d");
    ctx.scale(SCALE, SCALE);
    run(ctx, data, true);
    return canvas;
  }

  root.__STReport = { renderReportCanvas: renderReportCanvas };
})(typeof globalThis !== "undefined" ? globalThis : this);
