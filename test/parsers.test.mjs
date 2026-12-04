import test from "node:test";
import assert from "node:assert/strict";
import { parseWeather, parseBorder, parseBorderNames, attachFrench, looksFrench, parseTraffic, parseFeed, parseKev, minutes } from "../scripts/fetch-live.mjs";

test("weather: alert, current conditions, forecast", () => {
  const xml = `<feed><entry><title>YELLOW ADVISORY - FOG, Ottawa</title><link type="text/html" href="https://weather.gc.ca/warnings/report_e.html?onrm96"/><updated>2026-11-21T14:58:16Z</updated><category term="Warnings and Watches"/><summary type="html">Persons in or near this area should be on the lookout for adverse weather conditions.</summary></entry>
  <entry><title>Current Conditions: Fog, 5.7&#xB0;C</title><updated>2026-11-21T15:00:00Z</updated><category term="Current Conditions"/><summary type="html"><![CDATA[<b>Observed at:</b> Ottawa Macdonald-Cartier Int'l Airport 10:00 AM EST Saturday 21 November 2026 <br/>
<b>Temperature:</b> 5.7&deg;C <br/><b>Humidity:</b> 99 % <br/><b>Wind:</b> SW 9 km/h<br/><b>Air Quality Health Index:</b> 2 <br/>]]></summary></entry>
  <entry><title>Saturday: Mainly sunny. High 15.</title><category term="Weather Forecasts"/><summary>x</summary></entry></feed>`;
  const w = parseWeather(xml);
  assert.equal(w.alerts.length, 1);
  assert.match(w.alerts[0].title, /FOG/);
  assert.equal(w.current.title, "Fog, 5.7°C");
  assert.equal(w.current.temperature, "5.7°C");
  assert.equal(w.current.humidity, "99 %");
  assert.equal(w.current.aqhi, "2");
  assert.deepEqual(w.forecast, ["Saturday: Mainly sunny. High 15."]);
});
test("weather: no warnings entry is not an alert", () => {
  const w = parseWeather(`<feed><entry><title>No watches or warnings in effect, Ottawa</title><category term="Warnings and Watches"/></entry></feed>`);
  assert.equal(w.alerts.length, 0);
});
test("border: tolerant columns and minute parsing", () => {
  const csv = '﻿CBSA Office,Location,Commercial Flow,Travellers Flow,Updated\r\n"Lansdowne (Thousand Islands Bridge)","Lansdowne, ON",No Delay,15 minutes,2026-11-21 17:00 EST\r\nPrescott,"Prescott, ON",Not Applicable,No Delay,2026-11-21 16:55 EST\r\nAmbassador Bridge,"Windsor, ON",1 hour 10 minutes,Temporarily closed,2026-11-21 17:01 EST\r\n';
  const b = parseBorder(csv);
  assert.equal(b.crossings.length, 3);
  assert.equal(b.crossings[0].travellers, 15);
  assert.equal(b.crossings[0].local, true);
  assert.equal(b.crossings[1].commercial, null);
  assert.equal(b.crossings[2].commercial, 70);
  assert.equal(b.crossings[2].travellers, "closed");
  assert.equal(b.crossings[2].local, false);
  assert.equal(minutes("No Delay"), 0);
});
test("border: real CBSA ';;' format", () => {
  const raw = "Customs Office;; Location;; Last updated;; Commercial Flow - Canada bound;; Commercial Flow - U.S. bound;; Travellers Flow - Canada bound;; Travellers Flow - U.S. bound;;\nPrescott;; Prescott, ON/Ogdensburg, NY;; 2026-11-21 20:50 EST;; Not Applicable;; --;; 10 minutes;; --;; \nAmbassador Bridge;; Windsor, ON/Detroit, MI;; 2026-11-21 20:15 EST;; No Delay;; 5 minutes;; 1 hour 5 minutes;; --;; \n";
  const b = parseBorder(raw);
  assert.equal(b.crossings.length, 2);
  assert.equal(b.crossings[0].name, "Prescott");
  assert.equal(b.crossings[0].travellers, 10);
  assert.equal(b.crossings[0].commercial, null);
  assert.equal(b.crossings[0].local, true);
  assert.equal(b.crossings[1].travellers, 65);
  assert.equal(b.crossings[1].commercialUS, 5);
  assert.equal(b.crossings[1].local, false);
});
test("traffic: active incidents ranked by priority", () => {
  const t = parseTraffic([
    { Id: 1, EventType: "INCIDENT", status: "ACTVE", headline: "Collision", priority: "LOW", mainStreet: "Bank St", Updated: "2026-11-21 16:00" },
    { Id: 2, EventType: "INCIDENT", status: "ACTVE", headline: "Road closed", priority: "HIGH", mainStreet: "Hwy 417", Updated: "2026-11-21 15:00" },
    { Id: 3, EventType: "CONSTRUCTION", status: "ACTVE", headline: "Works", priority: "LOW" },
    { Id: 4, EventType: "INCIDENT", status: "ARCHIVED", headline: "Old" },
  ]);
  assert.equal(t.counts.incidents, 2);
  assert.equal(t.counts.construction, 1);
  assert.equal(t.counts.highPriority, 1);
  assert.equal(t.incidents[0].headline, "Road closed");
});
test("cyber feed: RSS items sorted newest first with alert ids", () => {
  const f = parseFeed(`<rss><channel><item><title>AV26-900 - Microsoft security advisory</title><link>https://www.cyber.gc.ca/en/alerts-advisories/av26-900</link><pubDate>Fri, 20 Nov 2026 12:00:00 EST</pubDate><description>&lt;p&gt;Microsoft published updates&lt;/p&gt;</description></item>
  <item><title>AL26-028 - Help desk voice phishing campaign</title><link>https://www.cyber.gc.ca/en/alerts-advisories/al26-028</link><pubDate>Sat, 21 Nov 2026 09:00:00 EST</pubDate></item></channel></rss>`);
  assert.equal(f.items[0].kind, "alert");
  assert.equal(f.items[1].summary, "Microsoft published updates");
});
test("kev: counts and latest", () => {
  const k = parseKev({ catalogVersion: "2026.11.20", vulnerabilities: [
    { cveID: "CVE-1", vendorProject: "Microsoft", product: "Windows", dateAdded: "2026-11-19", knownRansomwareCampaignUse: "Known" },
    { cveID: "CVE-2", vendorProject: "Apache", product: "Log4j2", dateAdded: "2026-10-01" },
  ] }, new Date("2026-11-21T12:00:00Z"));
  assert.equal(k.total, 2); assert.equal(k.added7, 1); assert.equal(k.latest[0].cve, "CVE-1");
});

import { downFeeds, healthMarkdown } from "../scripts/health.mjs";
import { shouldSkip } from "../scripts/guard.mjs";

const H = 36e5;
test("health: feed down 6 hours or more is reported, shorter outages are not", () => {
  const now = Date.parse("2026-11-23T12:00:00Z");
  const live = { sources: {
    weather: { name: "Weather", ok: true },
    border: { name: "Border", ok: false, failingSince: "2026-11-23T05:00:00Z", error: "HTTP 503", page: "https://example.test/b" },
    traffic: { name: "Traffic", ok: false, failingSince: "2026-11-23T09:00:00Z", error: "timeout" },
  } };
  const d = downFeeds(live, now, 6);
  assert.deepEqual(d.map((x) => x.id), ["border"]);
  assert.equal(Math.round(d[0].hours), 7);
  assert.match(healthMarkdown(d), /Border/);
  assert.match(healthMarkdown(d), /HTTP 503/);
});
test("health: nothing down gives an empty list", () => {
  assert.deepEqual(downFeeds({ sources: { a: { ok: true } } }, Date.now(), 6), []);
  assert.deepEqual(downFeeds({}, Date.now(), 6), []);
});
test("guard: scheduled run skips when data is under 90 minutes old, manual and push runs never skip", () => {
  const now = Date.parse("2026-11-23T12:00:00Z");
  const iso = (mins) => new Date(now - mins * 6e4).toISOString();
  assert.equal(shouldSkip("schedule", iso(30), now, 90), true);
  assert.equal(shouldSkip("schedule", iso(89), now, 90), true);
  assert.equal(shouldSkip("schedule", iso(91), now, 90), false);
  assert.equal(shouldSkip("schedule", undefined, now, 90), false);
  assert.equal(shouldSkip("workflow_dispatch", iso(5), now, 90), false);
  assert.equal(shouldSkip("push", iso(5), now, 90), false);
});
test("fetch: a failing feed records when it started failing and keeps it", async () => {
  const { markFailure } = await import("../scripts/fetch-live.mjs");
  const t0 = "2026-11-23T10:00:00Z", t1 = "2026-11-23T12:00:00Z";
  const first = markFailure({ ok: true, fetchedAt: "2026-11-23T08:00:00Z", data: { x: 1 } }, "boom", t0);
  assert.equal(first.ok, false);
  assert.equal(first.failingSince, t0);
  assert.deepEqual(first.data, { x: 1 });
  const second = markFailure({ ...first }, "boom again", t1);
  assert.equal(second.failingSince, t0);
  assert.equal(second.checkedAt, t1);
  assert.equal(second.fetchedAt, "2026-11-23T08:00:00Z");
});

test("cyber feed: four-digit advisory ids get a kind", () => {
  const f = parseFeed(`<rss><channel><item><title>Fortinet security advisory (AV26-1223)</title><link>https://www.cyber.gc.ca/en/alerts-advisories/av26-1223</link><pubDate>Fri, 20 Nov 2026 12:00:00 EST</pubDate></item>
  <item><title>AL26-015 - Active exploitation</title><link>https://www.cyber.gc.ca/en/alerts-advisories/al26-015</link><pubDate>Thu, 19 Nov 2026 12:00:00 EST</pubDate></item></channel></rss>`);
  assert.equal(f.items[0].kind, "advisory");
  assert.equal(f.items[1].kind, "alert");
  assert.equal(f.items[0].id, "AV26-1223");
});
test("weather (fr): alerts, conditions, wind and forecast", () => {
  const xml = `<feed><entry><title>Aucune veille ou alerte en vigueur, Ottawa</title><category term="Veilles et avertissements"/><summary>x</summary></entry>
  <entry><title>Conditions actuelles: Généralement nuageux, -0,7&#xB0;C</title><updated>2026-12-02T15:00:00Z</updated><category term="Conditions actuelles"/><summary type="html"><![CDATA[<b>Enregistrées à:</b> Aéroport international Macdonald-Cartier d'Ottawa 10:00 HNE mercredi 2 décembre 2026 <br/>
<b>Température:</b> -0,7&deg;C <br/><b>Humidité:</b> 80 % <br/><b>Vents:</b> O 9 km/h<br/><b>Visibilité:</b> 16 km<br/><b>Cote air santé:</b> 2 <br/>]]></summary></entry>
  <entry><title>Jeudi: Possibilité d'averses. Maximum plus 4. PdP 40%</title><category term="Prévisions météo"/><summary>x</summary></entry></feed>`;
  const w = parseWeather(xml, "fr");
  assert.equal(w.alerts.length, 0);
  assert.equal(w.current.title, "Généralement nuageux, -0,7°C");
  assert.equal(w.current.temperature, "-0,7°C");
  assert.equal(w.current.wind, "O 9 km/h");
  assert.equal(w.current.aqhi, "2");
  assert.equal(w.forecast.length, 1);
});
test("border names (fr): by row position, null when row counts differ", () => {
  const fr = '\ufeffBureau de l\'ASFC,Endroit,Flux commercial,Flux de voyageurs,Mis à jour\r\nLansdowne (pont des Mille-Îles),"Lansdowne, ON",Aucun délai,15 minutes,2026-11-21\r\nPrescott,"Prescott, ON",s.o.,Aucun délai,2026-11-21\r\n';
  const n = parseBorderNames(fr, 2);
  assert.deepEqual(n, [{ name: "Lansdowne (pont des Mille-Îles)", location: "Lansdowne, ON" }, { name: "Prescott", location: "Prescott, ON" }]);
  assert.equal(parseBorderNames(fr, 3), null);
});

test("french feeds: a French failure leaves the English fields untouched", async () => {
  const entry = { ok: true, fetchedAt: "2026-12-02T20:08:00Z", failingSince: undefined, data: { crossings: [] } };
  const before = JSON.stringify({ ok: entry.ok, fetchedAt: entry.fetchedAt, failingSince: entry.failingSince });
  await attachFrench(entry, async () => { throw new Error("HTTP 500"); }, { fetchedAt: "2026-12-02T18:00:00Z", data: { x: 1 } });
  assert.equal(JSON.stringify({ ok: entry.ok, fetchedAt: entry.fetchedAt, failingSince: entry.failingSince }), before);
  assert.equal(entry.fr.ok, false);
  assert.deepEqual(entry.fr.data, { x: 1 });
  await attachFrench(entry, async () => ({ y: 2 }), null, "2026-12-02T22:00:00Z");
  assert.equal(entry.fr.ok, true);
  assert.equal(entry.fr.fetchedAt, "2026-12-02T22:00:00Z");
});
test("french traffic is kept only if the headlines are French", () => {
  assert.equal(looksFrench({ incidents: [{ title: "Voie fermée sur la rue Bank" }] }), true);
  assert.equal(looksFrench({ incidents: [{ title: "Lane closed on Bank Street" }] }), false);
});
