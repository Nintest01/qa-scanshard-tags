/*
 * scantag.vreport.js — draws the Verify reports onto a canvas (service worker: OffscreenCanvas).
 *   renderShard(data, opts)   one shard: verdict, checklist, extra / must-not, evidence screenshot
 *   renderSummary(data, opts) all shards of a run: overall verdict, per-shard table, issues
 * opts.makeCanvas(w,h) -> Canvas/OffscreenCanvas ; opts.evidence = ImageBitmap | null
 */
(function (root) {
  "use strict";
  var C = {
    ink: "#1c2230", muted: "#5b6577", line: "#dfe3ea", accent: "#2f4a7a",
    ok: "#0f8a4d", okBg: "#e7f6ee", bad: "#c0392b", badBg: "#fdece9", warn: "#b5451b", warnBg: "#fcefe8", warnLine: "#eabfa8",
    head: "#f0f2f5", grey: "#eef0f4"
  };
  var SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, "DejaVu Sans", sans-serif';
  var MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace';
  var W = 1000, L = 56, R = W - 56, S = 2, MAX_EVID_H = 1500;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function T(ctx, x, y, s, font, size, color, weight, align, base) {
    ctx.font = (weight || "normal") + " " + size + "px " + font;
    ctx.fillStyle = color; ctx.textAlign = align || "left"; ctx.textBaseline = base || "top";
    ctx.fillText(String(s), x, y);
  }
  function hline(ctx, y, color, w) { ctx.strokeStyle = color || C.line; ctx.lineWidth = w || 1; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke(); }
  function box(ctx, x, y, w, h, fill, stroke, r, lw) {
    rr(ctx, x, y, w, h, r || 3); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function wrapLines(ctx, text, font, size, weight, maxW) {
    ctx.font = (weight || "normal") + " " + size + "px " + font;
    var words = String(text).split(/\s+/), lines = [], cur = "";
    words.forEach(function (w) {
      var t = cur ? cur + " " + w : w;
      if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t;
    });
    if (cur) lines.push(cur);
    return lines;
  }
  function meta(ctx, draw, x, y, k, v) { if (!draw) return; T(ctx, x, y, k, SANS, 11, C.muted); T(ctx, x, y + 16, v, MONO, 13, C.ink); }

  function header(ctx, draw, title, sub) {
    var y = 40;
    if (draw) T(ctx, L, y, title, SANS, 24, C.ink, "bold");
    y += 34; if (draw) T(ctx, L, y, sub, SANS, 12.5, C.muted);
    y += 24; if (draw) hline(ctx, y, C.ink, 2);
    return y + 20;
  }
  function banner(ctx, draw, y, pass, headText, subText) {
    var vc = pass ? C.ok : C.bad;
    if (draw) {
      box(ctx, L, y, R - L, 74, pass ? C.okBg : C.badBg, vc, 6, 2);
      T(ctx, L + 22, y + 12, pass ? "PASS" : "FAIL", SANS, 30, vc, "bold");
      T(ctx, L + 130, y + 14, headText, SANS, 16, C.ink, "bold");
      T(ctx, L + 130, y + 42, subText, SANS, 12, C.muted);
    }
    return y + 74 + 22;
  }
  function footer(ctx, draw, y, text) {
    if (draw) hline(ctx, y);
    y += 16; if (draw) T(ctx, L, y, text, SANS, 10.5, C.muted);
    return y + 30;
  }

  // ---------------- one shard ----------------
  function shardPass(ctx, data, ev, draw) {
    var r = data.result, env = data.env, y = header(ctx, draw, "Shard Tag Verify Report", "Kingdom Marker \u00b7 Admin \u2014 required shard tags check");
    var nReq = r.required.length;
    var head, sub;
    if (!r.found) { head = r.shard + " was not found in " + env; sub = r.reason || "shard page missing or Shard Tags not readable"; }
    else if (r.pass) {
      head = nReq ? (r.shard + " has all " + nReq + " required shard tags") : (r.shard + ": none of the removed tags is present");
      sub = "Required " + nReq + "/" + nReq + " present  \u00b7  Missing 0  \u00b7  Extra 0  \u00b7  Must-not-have " + r.mustNot.length + "/" + r.mustNot.length + " removed";
    } else {
      head = r.shard + " does not match the ticket";
      sub = "Required " + r.present.length + "/" + nReq + " present  \u00b7  Missing " + r.missing.length + "  \u00b7  Extra " + r.extra.length + "  \u00b7  Still present " + r.still.length;
    }
    y = banner(ctx, draw, y, r.found && r.pass, head, sub);

    var cols = [L, L + 315, L + 630];
    meta(ctx, draw, cols[0], y, "ENVIRONMENT", env || "\u2014"); meta(ctx, draw, cols[1], y, "SHARD", r.shard); meta(ctx, draw, cols[2], y, "STATE", r.found ? (r.state || "\u2014") : "not found");
    y += 52;
    meta(ctx, draw, cols[0], y, "SOURCE", "Ticket list"); meta(ctx, draw, cols[1], y, "MATCH RULE", "EXACT, set must be equal"); meta(ctx, draw, cols[2], y, "GENERATED", data.generated || "");
    y += 54; if (draw) hline(ctx, y); y += 24;

    function sectionTitle(s) { if (draw) T(ctx, L, y, s, SANS, 15, C.ink, "bold"); y += 28; }
    function rowBox(label, state, okColor) { // full-width status row
      if (draw) {
        var good = state === "ok", warn = state === "warn";
        box(ctx, L, y, R - L, 30, good ? C.okBg : warn ? C.warnBg : C.badBg, warn ? C.warnLine : C.line, 3);
        T(ctx, L + 12, y + 15, good ? "\u2713" : warn ? "!" : "\u2717", MONO, 13, good ? C.ok : warn ? C.warn : C.bad, "bold", "left", "middle");
        T(ctx, L + 34, y + 15, label.tag, MONO, 12.5, C.ink, "normal", "left", "middle");
        T(ctx, R - 14, y + 15, label.status, SANS, 11, good ? C.ok : warn ? C.warn : C.bad, good ? "normal" : "bold", "right", "middle");
      }
      y += 34;
    }

    if (!r.found) {
      sectionTitle("Required tags (" + nReq + ") \u2014 not verified");
      if (draw) T(ctx, L, y, r.required.join(", ") || "none", MONO, 12, C.muted);
      y += 26;
    } else {
      if (nReq) {
        sectionTitle("Required tags (" + nReq + ")");
        var colw = (R - L) / 2, rh = 30, rows = Math.ceil(nReq / 2), have = {};
        r.present.forEach(function (t) { have[t] = 1; });
        r.required.forEach(function (t, i) {
          if (!draw) return;
          var cx = L + Math.floor(i / rows) * colw, cy = y + (i % rows) * rh, ok = !!have[t];
          box(ctx, cx, cy, colw - 8, rh - 4, ok ? C.okBg : C.badBg, C.line, 3);
          T(ctx, cx + 12, cy + (rh - 4) / 2, ok ? "\u2713" : "\u2717", MONO, 13, ok ? C.ok : C.bad, "bold", "left", "middle");
          T(ctx, cx + 34, cy + (rh - 4) / 2, t, MONO, 12.5, C.ink, "normal", "left", "middle");
          T(ctx, cx + colw - 20, cy + (rh - 4) / 2, ok ? "found" : "MISSING", SANS, 11, ok ? C.ok : C.bad, ok ? "normal" : "bold", "right", "middle");
        });
        y += rows * rh + 20;
      }
      if (r.mustNot.length) {
        sectionTitle("Must NOT have (" + r.mustNot.length + ")");
        r.mustNot.forEach(function (t) { var gone = r.still.indexOf(t) < 0; rowBox({ tag: t, status: gone ? "removed (not on shard)" : "STILL PRESENT" }, gone ? "ok" : "bad"); });
        y += 14;
      }
      sectionTitle("Extra tags on the shard (not in the ticket)");
      if (!r.extra.length) { if (draw) T(ctx, L, y, "none", SANS, 12.5, C.muted); y += 26; }
      else { r.extra.forEach(function (t) { rowBox({ tag: t, status: "EXTRA \u2192 FAIL" }, "warn"); }); }
      if (r.caseHints.length) {
        y += 6;
        var hint = "Case mismatch: " + r.caseHints.map(function (h) { return 'ticket "' + h.want + '" vs shard "' + h.have + '"'; }).join("; ");
        var hl = wrapLines(ctx, hint, SANS, 11.5, "normal", R - L - 32), bh = 18 + hl.length * 17;
        if (draw) { box(ctx, L, y, R - L, bh, C.warnBg, C.warnLine, 4); hl.forEach(function (ln, i) { T(ctx, L + 16, y + 9 + i * 17, ln, SANS, 11.5, C.ink); }); }
        y += bh + 8;
      }
    }
    y += 18; if (draw) hline(ctx, y); y += 22;

    // evidence
    if (draw) T(ctx, L, y, "Evidence \u2014 /admin/shards/" + r.shard, SANS, 15, C.ink, "bold");
    y += 24;
    if (ev && ev.width && ev.height) {
      if (draw) T(ctx, L, y, "green = required & present   \u00b7   red = must-not-have still present / extra tag", SANS, 11, C.muted);
      y += 24;
      var maxW = R - L, sc = Math.min(maxW / ev.width, MAX_EVID_H / ev.height, 1.0 * (maxW / ev.width)), w = ev.width * sc, h = ev.height * sc;
      if (draw) {
        ctx.drawImage(ev, L, y, w, h);
        ctx.strokeStyle = "#bec4ce"; ctx.lineWidth = 1; ctx.strokeRect(L, y, w, h);
      }
      y += h + 22;
    } else {
      var note = data.evidenceNote || "No evidence screenshot for this shard.";
      var nl = wrapLines(ctx, note, SANS, 12, "normal", R - L - 32), nh = 20 + nl.length * 18;
      if (draw) { box(ctx, L, y, R - L, nh, C.grey, C.line, 4); nl.forEach(function (ln, i) { T(ctx, L + 16, y + 11 + i * 18, ln, SANS, 12, C.muted); }); }
      y += nh + 22;
    }
    return footer(ctx, draw, y, "Generated by ScanTag \u00b7 " + (data.generated || "") + " \u00b7 exact, case-sensitive tag comparison");
  }

  // ---------------- summary ----------------
  function summaryPass(ctx, data, draw) {
    var v = data.verdict, env = data.env, y = header(ctx, draw, "Shard Tag Verify \u2014 Summary", "Kingdom Marker \u00b7 Admin \u2014 required shard tags check");
    var head = v.pass ? ("All " + v.total + " shard" + (v.total === 1 ? "" : "s") + " match the ticket") : (v.failN + " of " + v.total + " shard" + (v.total === 1 ? "" : "s") + " do not match the ticket");
    y = banner(ctx, draw, y, v.pass, head, "PASS " + v.passN + "  \u00b7  FAIL " + v.failN + "  \u00b7  Shards " + v.total);
    var cols = [L, L + 315, L + 630];
    meta(ctx, draw, cols[0], y, "ENVIRONMENT", env || "\u2014"); meta(ctx, draw, cols[1], y, "SHARDS", String(v.total)); meta(ctx, draw, cols[2], y, "GENERATED", data.generated || "");
    y += 54; if (draw) hline(ctx, y); y += 24;
    if (draw) T(ctx, L, y, "Per-shard result", SANS, 15, C.ink, "bold"); y += 28;

    var cx = { shard: L + 12, state: L + 190, req: L + 330, miss: L + 440, extra: L + 540, still: L + 640, verdict: R - 14 }, rh = 32;
    if (draw) {
      box(ctx, L, y, R - L, rh, C.head, C.line, 0);
      T(ctx, cx.shard, y + rh / 2, "Shard", SANS, 11.5, C.muted, "bold", "left", "middle"); T(ctx, cx.state, y + rh / 2, "State", SANS, 11.5, C.muted, "bold", "left", "middle");
      ["req:Required", "miss:Missing", "extra:Extra", "still:Still present"].forEach(function (p) { var a = p.split(":"); T(ctx, cx[a[0]], y + rh / 2, a[1], SANS, 11.5, C.muted, "bold", "center", "middle"); });
      T(ctx, cx.verdict, y + rh / 2, "Verdict", SANS, 11.5, C.muted, "bold", "right", "middle");
    }
    y += rh;
    data.results.forEach(function (r) {
      if (draw) {
        box(ctx, L, y, R - L, rh, r.pass ? "#ffffff" : C.badBg, C.line, 0);
        T(ctx, cx.shard, y + rh / 2, r.shard, MONO, 12.5, C.ink, "bold", "left", "middle");
        T(ctx, cx.state, y + rh / 2, r.found ? (r.state || "\u2014") : "not found", MONO, 11, C.muted, "normal", "left", "middle");
        var nums = r.found ? [r.present.length + "/" + r.required.length, r.missing.length, r.extra.length, r.still.length] : ["\u2014", "\u2014", "\u2014", "\u2014"];
        ["req", "miss", "extra", "still"].forEach(function (k, i) {
          var bad = r.found && i > 0 && nums[i] > 0 || (r.found && i === 0 && r.missing.length > 0);
          T(ctx, cx[k], y + rh / 2, nums[i], MONO, 12.5, bad ? C.bad : C.ink, bad ? "bold" : "normal", "center", "middle");
        });
        T(ctx, cx.verdict, y + rh / 2, r.pass ? "PASS" : "FAIL", SANS, 12, r.pass ? C.ok : C.bad, "bold", "right", "middle");
      }
      y += rh;
    });
    y += 26;

    var bad = data.results.filter(function (r) { return !r.pass; });
    if (bad.length) {
      if (draw) T(ctx, L, y, "Issues", SANS, 15, C.ink, "bold"); y += 28;
      bad.forEach(function (r) {
        var lines = [];
        if (!r.found) lines.push({ k: "Not found", v: r.reason || "shard not found" });
        else {
          if (r.missing.length) lines.push({ k: "Missing", v: r.missing.join(", ") });
          if (r.extra.length) lines.push({ k: "Extra", v: r.extra.join(", ") });
          if (r.still.length) lines.push({ k: "Still present", v: r.still.join(", ") });
          if (r.caseHints.length) lines.push({ k: "Case", v: r.caseHints.map(function (h) { return h.want + " \u2260 " + h.have; }).join(", ") });
        }
        var wrapped = lines.map(function (l) { return { k: l.k, ls: wrapLines(ctx, l.v, MONO, 11.5, "normal", R - L - 170) }; });
        var bh = 16 + 26 + wrapped.reduce(function (a, w) { return a + w.ls.length * 17 + 4; }, 0);
        if (draw) {
          box(ctx, L, y, R - L, bh, "#ffffff", C.line, 4); box(ctx, L, y, 5, bh, C.bad, null, 0);
          T(ctx, L + 18, y + 10, r.shard, MONO, 13, C.ink, "bold");
          var yy = y + 34;
          wrapped.forEach(function (w) { T(ctx, L + 18, yy, w.k, SANS, 11.5, C.bad, "bold"); w.ls.forEach(function (ln, i) { T(ctx, L + 150, yy + i * 17, ln, MONO, 11.5, C.ink); }); yy += w.ls.length * 17 + 4; });
        }
        y += bh + 10;
      });
      y += 8;
    }
    return footer(ctx, draw, y, "Generated by ScanTag \u00b7 " + (data.generated || "") + " \u00b7 one detailed report with evidence per shard is saved next to this file");
  }

  function build(passFn, data, opts) {
    var m = opts.makeCanvas(10, 10).getContext("2d");
    var h = passFn(m, data, opts.evidence, false);
    var canvas = opts.makeCanvas(Math.round(W * S), Math.round(h * S)), ctx = canvas.getContext("2d");
    ctx.scale(S, S); ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, h);
    passFn(ctx, data, opts.evidence, true);
    return canvas;
  }
  function renderShard(data, opts) { return build(shardPass, data, opts); }
  function renderSummary(data, opts) { return build(function (ctx, d, ev, draw) { return summaryPass(ctx, d, draw); }, data, opts); }

  root.__STVReport = { renderShard: renderShard, renderSummary: renderSummary };
})(typeof globalThis !== "undefined" ? globalThis : this);
