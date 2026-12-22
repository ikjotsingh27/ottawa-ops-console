import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { band, breaks, legend } from "../site/assets/js/map.js";
import { labels } from "../site/assets/js/map-view.js";
import { project } from "../site/assets/js/geo.js";
import { biggestMove, slice, weekly } from "../site/assets/js/police-data.js";

const zero = () => new Array(13).fill(0);
const put = (o) => { const a = zero(); for (const [k, v] of Object.entries(o)) a[k] = v; return a; };
const P = () => ({ year: 2026, asOf: "2026-12-21", now: { 12: put({ 3: 303, 11: 5 }), 14: put({ 3: 1628, 0: 60, 11: 8 }), 22: put({ 3: 4 }) }, was: { 12: put({ 3: 370, 11: 9 }), 14: put({ 3: 1965, 0: 40, 11: 10 }), 22: put({ 3: 6 }) },
  weeks: { now: { 12: { 3: new Array(51).fill(2) } }, was: { 12: { 3: [...new Array(52).fill(3), 1] } } }, hours: Array.from({ length: 13 }, (_, c) => Array.from({ length: 7 }, () => new Array(24).fill(c === 3 ? 1 : 0))) });
const H = { years: [2024, 2025], byWard: { 12: Array.from({ length: 13 }, (_, c) => (c === 3 ? [400, 380] : [0, 0])) } };

test("map position of Parliament Hill", () => { const [x, y] = project(-75.7009, 45.4236); assert.ok(Math.abs(x - 590.4) < 0.1 && Math.abs(y - 145.4) < 0.1); });
test("change bands", () => { assert.equal(band(306, 465), "down2"); assert.equal(band(109, 100), "up1"); assert.equal(band(100, 100), "same"); assert.equal(band(4, 6), "few"); assert.equal(band(130, 100), "up2"); });
test("cut points are round and in order", () => { const b = breaks([5, 12, 40, 80, 160, 320, 640, 1280]); assert.deepEqual([...b].sort((x, y) => x - y), b); assert.ok(b.length <= 4); });
test("the change legend names all six states", () => assert.equal(legend("change").match(/<span>/g).length, 6));
test("one offence for the whole city", () => { const s = slice(P(), H, { cat: 3 }); assert.deepEqual([s.now, s.was], [1935, 2341]); assert.equal(Math.round(s.change * 1000) / 10, -17.3); assert.equal(s.hours[0][0], 1); });
test("homicide ignores the ward", () => { const s = slice(P(), H, { cat: 11, ward: 12 }); assert.equal(s.cityOnly, true); assert.equal(s.now, 13); assert.equal(s.change, null); });
test("tiny counts are not compared", () => assert.equal(slice(P(), H, { cat: 3, ward: 22 }).change, null));
test("only whole weeks are drawn", () => { assert.equal(weekly(P(), "was", 3, 12).length, 52); assert.equal(weekly(P(), "now", 3, 12).length, 50); });
test("years come from the history file", () => assert.deepEqual(slice(P(), H, { cat: 3, ward: 12 }).years, [[2024, 400], [2025, 380]]));
test("biggest move by reports added or removed", () => { assert.equal(biggestMove(P(), -1).cat, 3); assert.equal(biggestMove(P(), 1).cat, 0); });
test("no two names overlap, and Nepean and Gatineau are named on a phone", () => {
  const base = JSON.parse(fs.readFileSync("site/basemap.json", "utf8"));
  globalThis.innerWidth = 390;
  const names = (view, px) => [...labels(base, view, px).matchAll(/<text class="pl[^"]*" transform="translate\(([-\d.]+) ([-\d.]+)\)[^>]*>([^<]+)/g)].map((m) => ({ x: +m[1] * px, y: +m[2] * px, n: m[3] }));
  for (const [view, px] of [[[500, 364, 1016], 358 / 1016], [[603, 166, 175], 358 / 175], [[560, 260, 400], 358 / 400]]) {
    const l = names(view, px);
    for (const a of l) for (const b of l) if (a !== b) assert.ok(Math.abs(a.y - b.y) >= 12 || Math.abs(a.x - b.x) >= (a.n.length + b.n.length) * 2.7, `${a.n} and ${b.n}`);
  }
  const city = names([500, 364, 1016], 358 / 1016).map((x) => x.n);
  for (const n of ["Nepean", "Gatineau", "Kanata", "Barrhaven", "Stittsville"]) assert.ok(city.includes(n), n);
});
test("every place in Ottawa points to a ward", () => {
  const { places } = JSON.parse(fs.readFileSync("site/basemap.json", "utf8"));
  for (const n of ["Nepean", "Gloucester", "Vanier", "Orléans", "Westboro", "Manotick"]) assert.ok(places.find((p) => p.n === n).w.length, n);
  assert.ok(places.every((p) => !p.w || p.w.length));
});
