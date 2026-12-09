/*
 * scantag.report.js — draws the Shard Tag Report (PNG) onto a canvas.
 * renderReportCanvas({ scan, view }) prints exactly the shards visible in the popup:
 * Shard | State | Tags | one ✓/✗ column per check | Shard Tags (when view.showTags).
 * Depends on globalThis.__STMatch (scantag.match.js).
 */
(function (root) {
  "use strict";

  var C = {
    ink: "#1c2230", muted: "#5b6577", line: "#dfe3ea", accent: "#2f4a7a",
    ok: "#0f8a4d", okBg: "#e7f6ee", bad: "#c0392b", badBg: "#fdece9", warn: "#b5451b", warnBg: "#fcefe8",
    head: "#f0f2f5", chip: "#eef0f4", missBg: "#fafafa", greyBg: "#eceef2", grey: "#6b7383"
  };
  var SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  var MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  var W = 1000, L = 56, R = W - 56, MIN_W = 480, SCALE = 2;
  var maxX = 0; // right-most drawn content, used to trim the canvas width
  var CHIP_H = 20, CHIP_PAD = 8, CHIP_GAP = 5, CHIP_LINE = 25, CELL_PAD = 10, MIN_ROW = 32;

  function fmtDate() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function font(ctx, f, size, weight) { ctx.font = (weight || "normal") + " " + size + "px " + f; }
  function txt(ctx, x, y, s, f, size, color, weight, align) {
    font(ctx, f, size, weight); ctx.fillStyle = color; ctx.textBaseline = "middle"; ctx.textAlign = align || "left";
    ctx.fillText(String(s), x, y); ctx.textAlign = "left";
    var w = ctx.measureText(String(s)).width;
    maxX = Math.max(maxX, align === "center" ? x + w / 2 : align === "right" ? x : x + w);
  }
  // shorten to maxW with an ellipsis (font must already be set)
  function fit(ctx, s, maxW) {
    s = String(s);
    if (ctx.measureText(s).width <= maxW) return s;
    while (s.length > 1 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1);
    return s + "…";
  }
  function stateColors(st) {
    st = String(st || "").toLowerCase();
    if (st === "open") return [C.ok, C.okBg];
    if (st === "maintenance") return [C.warn, C.warnBg];
    return [C.grey, C.greyBg];
  }
  // chip positions inside a cell of width w: [{t, x, line, w}], lines
  function layoutChips(ctx, tags, w) {
    font(ctx, MONO, 12);
    var x = 0, line = 0, out = [];
    tags.forEach(function (t) {
      var cw = Math.min(ctx.measureText(t).width + CHIP_PAD * 2, w);
      if (x > 0 && x + cw > w) { x = 0; line++; }
      out.push({ t: t, x: x, line: line, w: cw });
      x += cw + CHIP_GAP;
    });
    return { chips: out, lines: tags.length ? line + 1 : 1 };
  }

  function pass(ctx, data, lineRight) {
    var M = root.__STMatch, scan = data.scan, view = data.view;
    var lv = M.cur(view), scope = M.scopeAt(scan.shards, view.levels, lv), checks = view.levels[lv].checks;
    var list = M.visible(scan, view), focus = M.focusTags(view.levels), only = M.onlyMatch(scan, view);
    var y = 40;

    { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, 100000); }
    txt(ctx, L, y + 11, "Shard Tag Report · " + (scan.env || "env"), SANS, 22, C.ink, "bold");
    y += 30;
    txt(ctx, L, y + 8, fmtDate() + " · " + (scan.scopeType === "picked" ? scan.shards.length + " specific shards" : "all shards (" + scan.shards.length + ")") + " · EXACT · ScanTag", MONO, 12.5, C.muted);
    y += 30;

    if (lv > 0) {
      var prev = [];
      for (var i = 0; i < lv; i++) prev = prev.concat(view.levels[i].checks);
      {
        font(ctx, SANS, 14); var pre = "Scope: shards that ", pw = ctx.measureText(pre).width;
        txt(ctx, L, y + 9, pre, SANS, 14, C.ink);
        font(ctx, MONO, 13.5, "bold");
        var lab = fit(ctx, prev.map(M.label).join(" and "), R - L - pw - 60);
        txt(ctx, L + pw, y + 9, lab, MONO, 13.5, C.accent, "bold");
        font(ctx, MONO, 13.5, "bold");
        txt(ctx, L + pw + ctx.measureText(lab).width + 8, y + 9, "(" + scope.length + ")", MONO, 13, C.muted);
      }
      y += 24;
    }
    if (checks.length) {
      txt(ctx, L, y + 9, "Checks:", SANS, 14, C.ink);
      y += 22;
      checks.forEach(function (c) {
        {
          font(ctx, MONO, 13);
          var s = fit(ctx, "• " + M.label(c), R - L - 160);
          txt(ctx, L + 8, y + 9, s, MONO, 13, C.ink);
          font(ctx, MONO, 13); var sw = ctx.measureText(s).width;
          txt(ctx, L + 8 + sw, y + 9, ": " + M.countPass(scope, c) + "/" + scope.length + " shards", MONO, 13, C.ink, "bold");
        }
        y += 20;
      });
      if (only) { txt(ctx, L + 8, y + 9, "Matching shards only (" + list.length + ").", MONO, 12.5, C.muted); y += 20; }
    }
    y += 12;

    // ---- table columns ----
    var cShard = 110, cState = 110, cTags = 56, n = checks.length;
    var fixed = cShard + cState + cTags, rest = R - L - fixed;
    var cCheck = n ? Math.max(56, Math.min(view.showTags ? 100 : 140, Math.floor((view.showTags ? rest - 300 : rest) / n))) : 0;
    var cAll = view.showTags ? Math.max(200, rest - n * cCheck) : 0;
    var tableW = fixed + n * cCheck + cAll;
    maxX = Math.max(maxX, L + tableW);
    var xState = L + cShard, xTags = xState + cState, xCheck0 = xTags + cTags, xAll = xCheck0 + n * cCheck;

    // header
    var hh = 30;
    {
      ctx.fillStyle = C.head; ctx.fillRect(L, y, tableW, hh);
      ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(L, y, tableW, hh);
      txt(ctx, L + CELL_PAD, y + hh / 2, "Shard", SANS, 11.5, C.muted, "bold");
      txt(ctx, xState + CELL_PAD, y + hh / 2, "State", SANS, 11.5, C.muted, "bold");
      txt(ctx, xTags + cTags / 2, y + hh / 2, "Tags", SANS, 11.5, C.muted, "bold", "center");
      checks.forEach(function (c, k) {
        font(ctx, MONO, 11.5, "bold");
        txt(ctx, xCheck0 + cCheck * k + cCheck / 2, y + hh / 2, fit(ctx, M.head(c), cCheck - 8), MONO, 11.5, C.muted, "bold", "center");
      });
      if (view.showTags) txt(ctx, xAll + CELL_PAD, y + hh / 2, "Shard Tags", SANS, 11.5, C.muted, "bold");
    }
    y += hh;

    list.forEach(function (s) {
      var lay = (view.showTags && s.found) ? layoutChips(ctx, s.tags, cAll - CELL_PAD * 2) : null;
      var rh = Math.max(MIN_ROW, lay ? CELL_PAD * 2 + lay.lines * CHIP_LINE - (CHIP_LINE - CHIP_H) : 0);
      {
        var mid = y + Math.min(rh, MIN_ROW) / 2 + (rh > MIN_ROW ? (CELL_PAD + CHIP_H / 2) - MIN_ROW / 2 : 0);
        ctx.fillStyle = s.found ? "#ffffff" : C.missBg; ctx.fillRect(L, y, tableW, rh);
        ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(L, y, tableW, rh);
        font(ctx, MONO, 12.5, "bold");
        txt(ctx, L + CELL_PAD, mid, fit(ctx, s.name, cShard - CELL_PAD * 2), MONO, 12.5, s.found ? C.ink : C.muted, "bold");
        if (!s.found) {
          font(ctx, SANS, 12);
          txt(ctx, xState + CELL_PAD, mid, fit(ctx, s.reason && s.reason !== "HTTP 404" ? "could not read (" + s.reason + ")" : "not found in env", tableW - cShard - CELL_PAD * 2), SANS, 12, C.muted);
        } else {
          var sc = stateColors(s.state);
          font(ctx, MONO, 11); var sl = fit(ctx, s.state || "—", cState - CELL_PAD * 2 - 12), bw = ctx.measureText(sl).width + 12;
          ctx.fillStyle = sc[1]; rr(ctx, xState + CELL_PAD, mid - 9, bw, 18, 4); ctx.fill();
          txt(ctx, xState + CELL_PAD + 6, mid, sl, MONO, 11, sc[0]);
          txt(ctx, xTags + cTags / 2, mid, s.tags.length, MONO, 12.5, C.ink, "bold", "center");
          checks.forEach(function (c, k) {
            var okc = M.pass(s, c);
            txt(ctx, xCheck0 + cCheck * k + cCheck / 2, mid, okc ? "✓" : "✗", MONO, 14, okc ? C.ok : C.bad, "bold", "center");
          });
          if (lay) {
            if (!s.tags.length) txt(ctx, xAll + CELL_PAD, mid, "—", SANS, 12, C.muted);
            lay.chips.forEach(function (ch) {
              var cx = xAll + CELL_PAD + ch.x, cy = y + CELL_PAD + ch.line * CHIP_LINE;
              var isOk = focus.ok.indexOf(ch.t) >= 0, isBad = focus.bad.indexOf(ch.t) >= 0;
              ctx.fillStyle = isOk ? C.okBg : isBad ? C.badBg : C.chip;
              rr(ctx, cx, cy, ch.w, CHIP_H, 10); ctx.fill();
              if (isOk || isBad) { ctx.strokeStyle = isOk ? C.ok : C.bad; ctx.lineWidth = 1.2; ctx.stroke(); }
              font(ctx, MONO, 12);
              txt(ctx, cx + CHIP_PAD, cy + CHIP_H / 2 + 0.5, fit(ctx, ch.t, ch.w - CHIP_PAD * 2), MONO, 12, isOk ? C.ok : isBad ? C.bad : C.ink);
            });
          }
        }
      }
      y += rh;
    });
    if (!list.length) { y += 10; txt(ctx, L, y + 8, "No shard matches.", SANS, 13, C.muted); y += 16; }

    y += 20;
    { ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(lineRight || R, y); ctx.stroke(); }
    y += 14;
    txt(ctx, L, y + 6, 'green = tag in a check · red = "must NOT have" tag still on the shard', MONO, 10.5, C.muted);
    y += 26;
    return y;
  }

  function renderReportCanvas(data) {
    // measuring pass: draw on a scratch canvas to get the height and the right-most content edge
    maxX = 0;
    var h = pass(document.createElement("canvas").getContext("2d"), data);
    var w = Math.min(W, Math.max(MIN_W, Math.ceil(maxX) + L)); // right margin = left margin
    var canvas = document.createElement("canvas");
    canvas.width = Math.round(w * SCALE);
    canvas.height = Math.round(h * SCALE);
    var ctx = canvas.getContext("2d");
    ctx.scale(SCALE, SCALE);
    pass(ctx, data, w - L);
    return canvas;
  }

  root.__STReport = { renderReportCanvas: renderReportCanvas };
})(typeof globalThis !== "undefined" ? globalThis : this);
