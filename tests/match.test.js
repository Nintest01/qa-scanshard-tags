// node tests/match.test.js — self-check for ScantagExt/scantag.match.js (fake data from demo C)
const assert = require("assert");
const M = require("../ScantagExt/scantag.match.js");

const DATA = [
  ["kvk001", "open", ["titans", "bp-global", "season-3"]],
  ["kvk002", "open", ["titans", "slb-mapv4", "bp-global"]],
  ["kvk003", "open", ["pre-titans", "season-3"]],
  ["kvk004", "closed", ["titans"]],
  ["kvk005", "open", ["titans", "bp-global", "event-halloween", "season-3", "slb-mapv4"]],
  ["kvk006", "maintenance", []],
  ["kvk007", "open", ["pre-titans", "bp-global"]],
  ["kvk008", "open", ["titans", "season-3"]],
  ["kvk009", "closed", ["titans", "slb-mapv4"]],
  ["kvk010", "open", ["titans", "bp-global", "titans-test"]],
  ["kvk011", "open", ["season-3"]],
  ["kvk012", "maintenance", ["titans", "bp-global"]],
  ["kvk013", "open", ["titans", "bp-global", "slb-mapv4", "season-3"]],
  ["kvk014", "open", ["pre-titans"]]
].map(([name, state, tags]) => ({ name, state, tags, found: true }));

const all = { env: "design4", scopeType: "all", shards: DATA };
const picked = (names) => ({
  env: "design4", scopeType: "picked",
  shards: names.map((n) => DATA.find((s) => s.name === n) || { name: n, state: "", tags: [], found: false, reason: "not found" })
});
const view = (...levels) => ({ levels: levels.map((checks) => ({ checks })), onlyMatch: null, showTags: true });
const has = (...tags) => ({ type: "all", tags });

// T3: specific shards, tag count, not-found row
const t3 = picked(["kvk001", "kvk006", "kvk010", "kvk099"]);
const v3 = M.visible(t3, view([]));
assert.strictEqual(v3.length, 4);
assert.deepStrictEqual(v3.map((s) => s.tags.length), [3, 0, 3, 0]);
assert.strictEqual(v3[3].found, false);

// T4: specific + check -> 2/3, nothing hidden
const t4 = picked(["kvk001", "kvk003", "kvk010"]);
const v4 = view([has("titans")]);
assert.strictEqual(M.countPass(M.scopeAt(t4.shards, v4.levels, 0), has("titans")), 2);
assert.strictEqual(M.visible(t4, v4).length, 3);

// T5: all + check -> only matches shown
assert.strictEqual(M.visible(all, view([has("titans")])).length, 9);
assert.strictEqual(M.visible(all, Object.assign(view([has("titans")]), { onlyMatch: false })).length, 14);

// T6: refine -> 9 shards, 6 have bp-global, all 9 visible
const v6 = view([has("titans")], [has("bp-global")]);
assert.strictEqual(M.scopeAt(all.shards, v6.levels, 1).length, 9);
assert.strictEqual(M.countPass(M.scopeAt(all.shards, v6.levels, 1), has("bp-global")), 6);
assert.strictEqual(M.visible(all, v6).length, 9);

// NOT, ANY, State
const titans9 = M.scopeAt(all.shards, v6.levels, 1);
assert.strictEqual(M.countPass(titans9, { type: "not", tags: ["slb-mapv4"] }), 5);
assert.strictEqual(M.countPass(DATA, { type: "any", tags: ["pre-titans", "season-3"] }), 8);
assert.strictEqual(M.countPass(DATA, { type: "state", values: ["open"] }), 10);
assert.deepStrictEqual(M.states(DATA), [{ state: "open", n: 10 }, { state: "closed", n: 2 }, { state: "maintenance", n: 2 }]);

// not-found never passes, even NOT
const nf = { name: "x", state: "", tags: [], found: false };
assert.strictEqual(M.pass(nf, { type: "not", tags: ["a"] }), false);
assert.strictEqual(M.matchAll(nf, []), false);

// labels, heads, focus, file names
assert.strictEqual(M.label(has("a", "b")), "has a and b");
assert.strictEqual(M.label({ type: "any", tags: ["a", "b"] }), "has a or b");
assert.strictEqual(M.label({ type: "not", tags: ["a", "b"] }), "NOT has a, b");
assert.strictEqual(M.label({ type: "state", values: ["open", "closed"] }), "State = open / closed");
assert.strictEqual(M.head(has("a", "b")), "a+b");
assert.strictEqual(M.head({ type: "any", tags: ["a", "b"] }), "a|b");
assert.strictEqual(M.head({ type: "not", tags: ["a"] }), "¬a");
assert.strictEqual(M.head({ type: "state", values: ["open"] }), "open");
assert.deepStrictEqual(M.focusTags(view([has("t"), { type: "not", tags: ["s"] }], [has("t", "b")]).levels), { ok: ["t", "b"], bad: ["s"] });
assert.strictEqual(M.reportFileName("design4", M.allTags(v6.levels), "all"), "design4_titans+bp-global.png");
assert.strictEqual(M.reportFileName("design4", [], "all"), "design4_tags.png");
assert.strictEqual(M.defaultOnlyMatch("all", 0), true);
assert.strictEqual(M.defaultOnlyMatch("all", 1), false);
assert.strictEqual(M.defaultOnlyMatch("picked", 0), false);

// version compare (update check)
assert.strictEqual(M.cmpVersion("4.0", "4.1"), -1);
assert.strictEqual(M.cmpVersion("4.10", "4.9"), 1);
assert.strictEqual(M.cmpVersion("4.1", "4.1.0"), 0);
assert.strictEqual(M.cmpVersion("4.1", "4.0.9"), 1);
assert.strictEqual(M.cmpVersion("", "4.0"), -1);

console.log("ok");
