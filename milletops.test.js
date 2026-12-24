const test = require("node:test");
const assert = require("node:assert");
const M = require("./milletops.js");

const T = "2026-01-10";
const make = (id, expiry, qty = 10, product = "Ragi flour") => ({ id, product, made: "2025-12-01", expiry, qty });
const list = (...bs) => bs.reduce(M.addBatch, []);

test("sells the earliest expiry first, across batches", () => {
  const r = M.sell(list(make("B", "2026-06-01"), make("A", "2026-03-01")), "Ragi flour", 12.5, T);
  assert.deepStrictEqual(r.picks, [{ id: "A", qty: 10 }, { id: "B", qty: 2.5 }]);
  assert.deepStrictEqual(r.batches.map((b) => b.left), [7.5, 0]);
});
test("never sells expired stock", () => {
  assert.throws(() => M.sell(list(make("A", "2026-01-09")), "Ragi flour", 1, T), /Only 0 kg/);
});
test("refuses to oversell and leaves stock unchanged", () => {
  const b = list(make("A", "2026-03-01"));
  assert.throws(() => M.sell(b, "Ragi flour", 11, T), /Only 10 kg/);
  assert.strictEqual(b[0].left, 10);
});
test("reports status, including on the expiry date", () => {
  const s = (e) => M.status(list(make("A", e))[0], T);
  assert.deepStrictEqual(["2026-01-09", T, "2026-02-09", "2026-02-10"].map(s), ["expired", "expiring soon", "expiring soon", "ok"]);
});
test("rejects bad batches", () => {
  assert.throws(() => list(make("A", "2026-03-01"), make("A", "2026-04-01")), /already exists/);
  assert.throws(() => list(make("A", "2025-11-01")), /Expiry must be after/);
  assert.throws(() => list(make("A", "2026-02-30")), /Invalid date/);
  assert.throws(() => list(make("A", "2026-03-01", 0)), /more than zero/);
});
test("handles decimal quantities without drift", () => {
  let b = list(make("A", "2026-03-01", 0.3));
  for (let i = 0; i < 3; i++) b = M.sell(b, "Ragi flour", 0.1, T).batches;
  assert.strictEqual(b[0].left, 0);
});
test("exports CSV safely", () => {
  const csv = M.toCSV(list(make("A", "2026-03-01", 5, '=x "y"')), T);
  assert.match(csv, /"'=x ""y"""/);
});
