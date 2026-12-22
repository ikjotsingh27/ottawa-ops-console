import test from "node:test";
import assert from "node:assert/strict";
import { ORG, aggregate, assertOttawa, choose, sameDay, summary, wardNo } from "../scripts/lib/police.mjs";

test("ward numbers", () => { assert.equal(wardNo("Ward 12 - Rideau-Vanier"), 12); assert.equal(wardNo(""), null); assert.equal(wardNo("Vaughan"), null); assert.equal(wardNo("Ward 99 - X"), null); });
test("same day in another year", () => { assert.equal(sameDay("2026-12-21", 2025), "2025/12/21"); assert.equal(sameDay("2028-02-29", 2027), "2027/02/28"); });
test("only Ottawa data is accepted", () => {
  assert.throws(() => assertOttawa("https://services8.arcgis.com/lYI034SQcOoxRC" + "R7/x"));
  assert.throws(() => assertOttawa(`https://x/${ORG}/y`, ["Vaughan"]));
  assert.doesNotThrow(() => assertOttawa(`https://x/${ORG}/y`, ["Ward 1 - Orléans East-Cumberland", ""]));
});
test("reports are counted by ward, week and hour", () => {
  const r = (Offence_Category, Reported_Date_str, Reported_Hour, Ward) => ({ Offence_Category, Reported_Date_str, Reported_Hour, Ward });
  const a = aggregate([r("Assaults", "2026/01/01", 0, "Ward 12 - Rideau-Vanier"), r("Assaults", "2026/01/08", 2300, "Ward 12 - Rideau-Vanier"), r("Robbery", "2026/12/21", 900, "Ward 1 - X"), r("Mischief", "2026/03/02", 1300, "")]);
  assert.equal(a.asOf, "2026-12-21");
  assert.equal(a.byWard[12][1], 2); assert.equal(a.byWard[1][6], 1); assert.equal(a.byWard[0][2], 1);
  assert.deepEqual(a.weeks[12][1], [1, 1]); assert.equal(a.weeks[1][6].length, 51);
  assert.equal(a.hours[1][3][0], 1, "January 1, 2026 is a Thursday"); assert.equal(a.hours[6][0][9], 1, "December 21, 2026 is a Monday");
  const s = summary({ year: 2026, asOf: a.asOf, now: a.byWard, was: {} });
  assert.equal(s.totalYtd, 4); assert.equal(s.wards[11].ytd, 2); assert.equal(s.noWard.ytd, 1);
});
test("new year: the finished year stays up until the new one has four weeks", () => {
  assert.equal(choose({ feedYear: 2026, feedDays: 355, archiveYear: 2025, fileYear: 2026, fileAsOf: "2026-12-20" }), "feed");
  assert.equal(choose({ feedYear: 2027, feedDays: 1, archiveYear: 2025, fileYear: 2026, fileAsOf: "2026-12-30" }), "keep");
  assert.equal(choose({ feedYear: 2027, feedDays: 3, archiveYear: 2026, fileYear: 2026, fileAsOf: "2026-12-30" }), "archive");
  assert.equal(choose({ feedYear: 2027, feedDays: 10, archiveYear: 2026, fileYear: 2026, fileAsOf: "2026-12-31" }), "keep");
  assert.equal(choose({ feedYear: 2027, feedDays: 28, archiveYear: 2026, fileYear: 2026, fileAsOf: "2026-12-31" }), "feed");
  assert.equal(choose({ feedYear: null, feedDays: 0, archiveYear: 2026, fileYear: 2026, fileAsOf: "2026-12-31" }), "keep");
});
