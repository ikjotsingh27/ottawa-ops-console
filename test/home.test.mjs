import test from "node:test";
import assert from "node:assert/strict";
import { statusLine } from "../site/assets/js/views/status.js";

const now = new Date("2026-12-22T18:00:00Z"), warn = { title: "SNOWFALL WARNING", expires: "2026-12-23T00:00:00Z" };
test("a warning comes before a border wait", () => {
  const s = statusLine({ warnings: [warn], border: [{ name: "Cornwall", travellers: 35 }, { name: "Prescott", travellers: 0 }], roads: [] }, now);
  assert.equal(s.level, "watch"); assert.equal(s.alerts.length, 2);
  assert.match(s.alerts[0], /^Snowfall warning/); assert.match(s.alerts[1], /35 min.*Cornwall/); assert.match(s.calm, /road/);
});
test("a calm day says so", () => assert.deepEqual(statusLine({ warnings: [], border: [{ name: "Prescott", travellers: 5 }], roads: [{ kind: "construction", priority: "HIGH", headline: "Works" }] }, now), { level: "calm", alerts: [], calm: "Nothing unusual in Ottawa right now." }));
test("an expired warning never shows", () => assert.equal(statusLine({ warnings: [{ ...warn, expires: "2026-12-22T17:00:00Z" }], border: null, roads: null }, now).level, "calm"));
test("no feeds at all is not called calm", () => assert.equal(statusLine({ warnings: null, border: null, roads: null }, now).level, "none"));
