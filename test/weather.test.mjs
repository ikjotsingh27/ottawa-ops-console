import test from "node:test";
import assert from "node:assert/strict";
import { liveWarnings, parseAir, parseWeather } from "../site/assets/js/feeds/weather.js";
import { statusLine } from "../site/assets/js/views/status.js";

const v = (en, fr = en) => ({ value: { en, fr } });
const now = new Date("2026-12-22T18:00:00Z");
const reply = (over = {}, warnings = []) => ({ properties: {
  currentConditions: { temperature: v(-2.2), condition: { en: "Mostly Cloudy", fr: "Généralement nuageux" }, windChill: v(-12), wind: { speed: v(19), direction: v("NW", "NO") }, relativeHumidity: v(68), timestamp: { en: "2026-12-22T18:00:00Z" }, ...over },
  forecastGroup: { forecasts: [{ period: { textForecastName: { en: "Today", fr: "Aujourd'hui" } }, textSummary: { en: "Sunny.", fr: "Ensoleillé." } }] }, warnings } });
const warn = (expires) => ({ description: { en: "SNOWFALL WARNING", fr: "AVERTISSEMENT DE NEIGE" }, url: { en: "https://weather.gc.ca/x" }, expiryTime: { en: expires, fr: expires } });

test("weather: wind and wind chill stay apart", () => {
  const w = parseWeather(reply(), "en", now);
  assert.equal(w.wind, "NW 19 km/h"); assert.equal(w.windChill, -12); assert.equal(w.temp, -2.2);
  assert.deepEqual(w.forecast, [{ name: "Today", text: "Sunny." }]);
});
test("weather: French comes from the same reply", () => {
  const w = parseWeather(reply({}, [warn("2026-12-23T00:00:00Z")]), "fr", now);
  assert.equal(w.condition, "Généralement nuageux"); assert.equal(w.wind, "NO 19 km/h"); assert.equal(w.warnings[0].title, "AVERTISSEMENT DE NEIGE");
});
test("weather: expired warnings are left out", () => {
  const w = parseWeather(reply({}, [warn("2026-12-22T17:59:00Z"), warn("2026-12-22T18:01:00Z")]), "en", now);
  assert.equal(w.warnings.length, 1);
  assert.equal(liveWarnings(w.warnings, new Date("2026-12-22T18:02:00Z")).length, 0);
});
test("weather: no wind chill is null, not 0", () => assert.equal(parseWeather(reply({ windChill: undefined }), "en", now).windChill, null));
test("weather: an unknown reply throws", () => assert.throws(() => parseWeather({})));
test("air quality: rounded, and null when missing", () => { assert.equal(parseAir({ features: [{ properties: { aqhi: 1.57 } }] }), 2); assert.equal(parseAir({}), null); });
test("weather: the A and B labels are dropped, and the headline names a kind once", () => {
  const list = [{ title: "A - SPECIAL WEATHER STATEMENT" }, { title: "B - SPECIAL WEATHER STATEMENT" }];
  assert.deepEqual(liveWarnings(list).map((w) => w.title), ["SPECIAL WEATHER STATEMENT", "SPECIAL WEATHER STATEMENT"]);
  assert.deepEqual(statusLine({ warnings: list }).alerts, ["Special weather statement in effect."]);
});
