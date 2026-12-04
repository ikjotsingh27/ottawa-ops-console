import test from "node:test";
import assert from "node:assert/strict";
import {setLang, t, tn} from "../site/assets/js/i18n/index.js";
import {num, pct, share, clock, day, age, wait, temp} from "../site/assets/js/format.js";
import {freshness, CADENCE_MIN, FRESH_MAX, AGEING_MAX} from "../site/assets/js/live.js";

/* Browsers and Node print French spaces differently (U+00A0 or U+202F). Compare after turning both into a plain space. */
const sp = (s) => s.replace(/[  ]/g, " ");
const both = (fn) => ({ en: (setLang("en"), fn()), fr: (setLang("fr"), sp(fn())) });

test("num groups thousands per language", () => {
  const r = both(() => num(51360));
  assert.equal(r.en, "51,360");
  assert.equal(r.fr, "51 360");
});

test("pct signed and unsigned, one decimal at most", () => {
  const r = both(() => pct(0.015, { signed: true }));
  assert.equal(r.en, "+1.5%");
  assert.equal(r.fr, "+1,5 %");
  setLang("en");
  assert.equal(pct(0.02, { signed: true }), "+2%");
  assert.equal(pct(0), "0%");
  assert.equal(pct(0, { signed: true }), "0%");
  assert.equal(pct(-0.026, { signed: true }).replace("−", "-"), "-2.6%");
});

test("share has no sign", () => {
  const r = both(() => share(0.34));
  assert.equal(r.en, "34%");
  assert.equal(r.fr, "34 %");
});

test("wait builds text from minutes", () => {
  const r0 = both(() => wait(0));
  assert.equal(r0.en, "No delay");
  assert.equal(r0.fr, "Aucun délai");
  const rc = both(() => wait("closed"));
  assert.equal(rc.en, "Closed");
  assert.equal(rc.fr, "Fermé");
  for (const l of ["en", "fr"]) {
    setLang(l);
    assert.equal(sp(wait(70)), "1 h 10 min");
    assert.equal(sp(wait(15)), "15 min");
    assert.equal(sp(wait(120)), "2 h");
  }
  setLang("en");
  assert.equal(wait(null), "n/a");
});

test("tn plurals: French treats 0 and 1 as singular", () => {
  setLang("fr");
  assert.equal(tn("findings.open", 0), "0 constat ouvert");
  assert.equal(tn("findings.open", 1), "1 constat ouvert");
  assert.equal(tn("findings.open", 2), "2 constats ouverts");
  setLang("en");
  assert.equal(tn("findings.open", 0), "0 open findings");
  assert.equal(tn("findings.open", 1), "1 open finding");
  assert.equal(tn("findings.open", 2), "2 open findings");
});

test("t fills placeholders and falls back to English", () => {
  setLang("en");
  assert.equal(t("age.h", { n: 4 }), "4 h ago");
  setLang("fr");
  assert.equal(t("age.h", { n: 4 }), "il y a 4 h");
  assert.equal(t("no.such.key.anywhere"), "no.such.key.anywhere");
  setLang("en");
});

test("age uses dictionary strings: minutes, hours, days", () => {
  const now = Date.parse("2026-12-03T02:00:00Z");
  const ago = (min) => new Date(now - min * 60000).toISOString();
  setLang("en");
  assert.equal(age(ago(0), now), "just now");
  assert.equal(age(ago(15), now), "15 min ago");
  assert.equal(age(ago(240), now), "4 h ago");
  assert.equal(age(ago(3 * 1440), now), "3 d ago");
  assert.equal(age(null, now), "never");
  setLang("fr");
  assert.equal(age(ago(15), now), "il y a 15 min");
  assert.equal(age(ago(240), now), "il y a 4 h");
  assert.equal(age(ago(3 * 1440), now), "il y a 3 j");
  setLang("en");
});

test("clock and day use Toronto time, UTC on request", () => {
  const d = new Date("2026-12-03T01:52:00Z");
  let r = both(() => clock(d));
  assert.equal(r.en, "20:52 EST");
  assert.equal(r.fr, "20 h 52 HNE");
  r = both(() => clock(d, { utc: true }));
  assert.equal(r.en, "UTC 01:52");
  assert.equal(r.fr, "UTC 01 h 52");
  r = both(() => day(d));
  assert.equal(r.en, "Dec 2, 2026");
  assert.equal(r.fr, "2 déc. 2026");
});

test("temp keeps the feed value, French gets a comma and a space before the unit", () => {
  const r = both(() => temp("0.2°C"));
  assert.equal(r.en, "0.2°C");
  assert.equal(r.fr, "0,2 °C");
  setLang("fr");
  assert.equal(sp(temp("-0.7°C")), "-0,7 °C");
  setLang("en");
  assert.equal(temp("n/a"), "n/a");
});

test("freshness states", () => {
  assert.equal([CADENCE_MIN, FRESH_MAX, AGEING_MAX].join(), "120,150,360");
  const now = Date.parse("2026-12-03T02:00:00Z");
  const src = (min, ok = true) => ({ ok, fetchedAt: new Date(now - min * 60000).toISOString() });
  assert.equal(freshness(src(150), now).state, "fresh");
  assert.equal(freshness(src(151), now).state, "ageing");
  assert.equal(freshness(src(360), now).state, "ageing");
  assert.equal(freshness(src(361), now).state, "stale");
  assert.equal(freshness(src(10, false), now).state, "stale");
  const f = freshness(src(30), now);
  assert.equal(f.ageMin, 30);
  assert.equal(f.fetchedAt, src(30).fetchedAt);
  assert.equal(Date.parse(f.nextDue) - Date.parse(f.fetchedAt), 120 * 60000);
  assert.equal(freshness(null, now).state, "stale");
});

/* ---- overlay (French text laid over data.json) ---- */
import {overlay} from "../site/assets/js/data.js";
const base = () => ({
  ott: {
    INDICATORS: [{id: "a", name: "A", cy: 5, note: "n"}, {id: "b", name: "B", cy: 7, note: "m"}],
    BEATS: [{title: "t1", text: "x1"}, {title: "t2", text: "x2"}],
    PARA: {targets: [{id: "life", label: "Life", value: 75}]},
    SITREP: "report",
  },
  soc: [{num: 1, title: "Lab", steps: ["s1", "s2"], items: [{code: "DET-01", title: "T", tech: "T1110", triage: "tr"}], writeup: {problem: "p", findings: "f"}}],
});
test("overlay merges id-keyed arrays by id and leaves numbers alone", () => {
  const out = overlay(base(), {ott: {INDICATORS: {b: {name: "Be", note: "mm"}}}});
  assert.equal(out.ott.INDICATORS[1].name, "Be");
  assert.equal(out.ott.INDICATORS[1].cy, 7);
  assert.equal(out.ott.INDICATORS[0].name, "A");
});
test("overlay merges plain arrays by position", () => {
  const out = overlay(base(), {ott: {BEATS: [{title: "u1"}, {text: "y2"}], SITREP: "rapport"}});
  assert.equal(out.ott.BEATS[0].title, "u1");
  assert.equal(out.ott.BEATS[0].text, "x1");
  assert.equal(out.ott.BEATS[1].text, "y2");
  assert.equal(out.ott.SITREP, "rapport");
});
test("overlay skips an array with the wrong length and warns", () => {
  const warns = [], w = console.warn; console.warn = (...a) => warns.push(a.join(" "));
  const out = overlay(base(), {ott: {BEATS: [{title: "only one"}]}});
  console.warn = w;
  assert.equal(out.ott.BEATS[0].title, "t1");
  assert.equal(warns.length, 1);
});
test("overlay ignores numbers and does not change the base", () => {
  const b = base(), out = overlay(b, {ott: {INDICATORS: {a: {cy: 999, name: "Ae"}}}});
  assert.equal(out.ott.INDICATORS[0].cy, 5);
  assert.equal(out.ott.INDICATORS[0].name, "Ae");
  assert.equal(b.ott.INDICATORS[0].name, "A");
});
test("overlay maps SOC modules by number and findings by code", () => {
  const out = overlay(base(), {soc: {modules: {1: {title: "Labo", steps: ["e1", "e2"], writeup: {problem: "pb"}}}, findings: {"DET-01": {title: "Titre", triage: "tri"}, "NOPE-9": {title: "x"}}}});
  assert.equal(out.soc[0].title, "Labo");
  assert.deepEqual(out.soc[0].steps, ["e1", "e2"]);
  assert.equal(out.soc[0].writeup.problem, "pb");
  assert.equal(out.soc[0].writeup.findings, "f");
  assert.equal(out.soc[0].items[0].title, "Titre");
  assert.equal(out.soc[0].items[0].tech, "T1110");
});
test("overlay lists write-up sections still in English", () => {
  const out = overlay(base(), {soc: {modules: {1: {writeup: {problem: "pb"}}}}});
  assert.deepEqual(out.soc[0].enWriteup, ["findings"]);
});
test("overlay lists the arrays that stay English", () => {
  const warn = console.warn; console.warn = () => {};
  const out = overlay(base(), {ott: {BEATS: [{title: "only one"}]}});
  console.warn = warn;
  assert.ok(out.ott.enLists.includes("BEATS"));
  const ok = overlay(base(), {ott: {BEATS: [{title: "a"}, {title: "b"}]}});
  assert.ok(!ok.ott.enLists.includes("BEATS"));
});
