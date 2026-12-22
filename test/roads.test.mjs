import test from "node:test";
import assert from "node:assert/strict";
import { parseRoads } from "../site/assets/js/feeds/roads.js";

const now = new Date("2026-12-22T18:00:00Z");
const ev = (o) => ({ EventType: "INCIDENT", status: "ACTIVE", headline: "x", priority: "LOW", ...o });
const win = (startDateTime, endDateTime) => [{ startDateTime, endDateTime }];
test("roads: incidents first, worst first, archived left out", () => {
  const r = parseRoads([ev({ EventType: "CONSTRUCTION", headline: "Works", priority: "HIGH" }), ev({ headline: "Collision" }), ev({ headline: "Closed", priority: "HIGH" }), ev({ status: "ARCHIVED" })], now);
  assert.deepEqual(r.events.map((e) => e.headline), ["Closed", "Collision", "Works"]);
  assert.deepEqual(r.counts, { incidents: 2, construction: 1, special: 0, highPriority: 2 });
});
test("roads: an event outside its schedule is dropped", () => {
  const r = parseRoads([ev({ schedule: win("2026-12-01T00:00:00Z", "2026-12-22T17:59:00Z") }), ev({ schedule: win("2026-12-23T00:00:00Z", "2026-12-24T00:00:00Z") }), ev({ headline: "on", schedule: win("2026-12-22T00:00:00Z", "2026-12-23T00:00:00Z") })], now);
  assert.deepEqual(r.events.map((e) => e.headline), ["on"]);
});
test("roads: map position, and no position keeps the event", () => {
  const r = parseRoads([ev({ headline: "a", geodata: { coordinates: "[-75.7009, 45.4236]" } }), ev({ headline: "b" }), ev({ headline: "c", geodata: { coordinates: "oops" } })], now);
  assert.deepEqual([r.events[0].x, r.events[0].y], [590, 145]);
  assert.equal(r.events[1].x, null); assert.equal(r.events[2].x, null);
});
test("roads: an unknown reply throws", () => assert.throws(() => parseRoads({ nope: 1 })));
