import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { setLang } from "../site/assets/js/i18n/index.js";
import { buildIndex, find } from "../site/assets/js/find.js";
import { briefing } from "../site/assets/js/views/brief-text.js";

const read = (f) => JSON.parse(fs.readFileSync("site/" + f, "utf8"));
const city = read("city.json").ott, police = read("police.json"), wards = read("wards.json"), places = read("basemap.json").places;
const lab = read("lab.json").soc.map((m) => ({ ...m, items: m.items.map((i, ix) => ({ ...i, k: m.num + ":" + ix })) }));
const live = { weather: { temp: -2, condition: "Cloudy" }, traffic: { events: [{ kind: "construction", headline: "Walkley between Bank and Heron", main: "Walkley", area: "OTTAWA" }] }, kev: { latest: [{ cve: "CVE-2026-1111", vendor: "Apple", product: "Multiple Products", name: "Apple flaw" }] }, cyber: { items: [{ title: "Fortinet security advisory" }] } };
const make = (lang) => { setLang(lang); return buildIndex({ city, police, wards, places, lab, live, lang, names: [{ name: "Cornwall", travellers: 0 }] }); };

test("everyday searches find something", () => {
  const ix = make("en"), first = (q) => find(q, ix)[0];
  const want = { ambulance: "ps-para", "false alarm": "ps-fire", parking: "ps-bylaw", 911: "ps-police", "crime severity": "ps-police", "level zero": "ps-para" };
  for (const [q, view] of Object.entries(want)) assert.equal(first(q)?.to.view, view, q);
  for (const [q, panel] of Object.entries({ cornwall: "border", walkley: "roads" })) assert.equal(first(q)?.to.panel, panel, q);
  for (const q of ["apple", "cve-2026", "weather", "robbery", "198.51.100.23", "INV-01"]) assert.ok(find(q, ix).length, q);
  assert.equal(first("kanata").kind, "place"); assert.ok(find("kanata", ix).some((x) => x.kind === "ward"));
  assert.equal(first("nepean").to.query.at, "nepean"); assert.match(first("nepean").sub, /Knoxdale-Merivale/); assert.equal(first("westboro").to.query.ward, "15");
  assert.equal(find("zzzz", ix).length, 0);
});
test("accents do not matter in French", () => { const ix = make("fr"); assert.match(find("meteo", ix)[0].title, /Météo/i); assert.ok(find("ambulance", ix).length); setLang("en"); });
test("the briefing follows the figures", () => {
  setLang("en");
  const para = (v) => briefing({ city: { ...city, Y2025: { ...city.Y2025, para: { ...city.Y2025.para, ctas1: v } } }, police }).find((x) => x.svc === "para").title;
  assert.match(para(70.4), /missed/i); assert.match(para(76), /\bmet\b/i);
  assert.equal(briefing({ city, police: null }).length, 2);
});
