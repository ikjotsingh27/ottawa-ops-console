// Ottawa Police crime map data: writes site/police.json (this year and the same days last year)
// and site/police-history.json (yearly counts). Node 22, no dependencies.
import { readFile, writeFile } from "node:fs/promises";
import { ORG, aggregate, assertOttawa, byWardOf, CATS, choose, dayOfYear, sameDay, summary } from "./lib/police.mjs";

const BASE = `https://services7.arcgis.com/${ORG}/arcgis/rest/services`;
export const FEED = `${BASE}/CrimeMap_YTD/FeatureServer/8`;
export const ARCHIVE = `${BASE}/CrimeMap_YE/FeatureServer/16`;
const FILE = process.env.POLICE_OUT || "site/police.json", HIST = process.env.POLICE_HIST_OUT || "site/police-history.json";
const FIELDS = "Offence_Category,Reported_Date_str,Reported_Hour,Ward";

async function get(url) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(40000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      if (j.error) throw new Error(`ArcGIS: ${j.error.message || j.error.code}`);
      return j;
    } catch (e) { if (i >= 2) throw e; await new Promise((ok) => setTimeout(ok, 1500 * (i + 1))); }
  }
}
const query = async (layer, params) => (await get(`${layer}/query?${new URLSearchParams({ returnGeometry: "false", f: "json", ...params })}`));
const stats = (name, type, field) => JSON.stringify([{ statisticType: type, onStatisticField: field, outStatisticFieldName: name }]);
const grouped = async (where) => (await query(ARCHIVE, { where, groupByFieldsForStatistics: "Ward,Offence_Category", outStatistics: stats("n", "count", "OBJECTID") })).features.map((f) => f.attributes);

async function rowsOf(layer, where) {
  const rows = [], { count } = await query(layer, { where, returnCountOnly: "true" });
  while (rows.length < count) {
    const page = (await query(layer, { where, outFields: FIELDS, orderByFields: "OBJECTID", resultOffset: rows.length, resultRecordCount: 2000 })).features;
    if (!page.length) throw new Error(`Got ${rows.length} of ${count} rows`);
    for (const f of page) rows.push(f.attributes);
  }
  assertOttawa(layer, [...new Set(rows.map((r) => r.Ward))]);
  return rows;
}
const read = async (p) => { try { return JSON.parse(await readFile(p, "utf8")); } catch { return null; } };

async function buildHistory(lastYear) {
  const years = []; for (let y = 2018; y <= lastYear; y++) years.push(y);
  const byWard = {};
  for (const [i, y] of years.entries()) {
    for (const [w, counts] of Object.entries(byWardOf(await grouped(`Reported_Year=${y}`)))) counts.forEach((n, c) => { (byWard[w] ??= CATS.map(() => years.map(() => 0)))[c][i] = n; });
  }
  return { years, byWard };
}

/* Brings both files up to date and returns the summary for live.json. Keeps the old files on any error. */
export async function updatePolice() {
  const old = await read(FILE), edited = new Date((await get(`${FEED}?f=json`)).editingInfo?.dataLastEditDate || 0).toISOString();
  if (old?.edited === edited) return summary(old);
  const last = (await query(FEED, { where: "1=1", outStatistics: stats("d", "max", "Reported_Date_str") })).features[0]?.attributes.d;
  const archiveYear = (await query(ARCHIVE, { where: "1=1", outStatistics: stats("y", "max", "Reported_Year") })).features[0].attributes.y;
  const plan = choose({ feedYear: last ? +last.slice(0, 4) : null, feedDays: last ? dayOfYear(last) : 0, archiveYear, fileYear: old?.year ?? null, fileAsOf: old?.asOf });
  if (plan === "keep") { if (!old) throw new Error("No police data yet"); return summary(old); }
  const year = plan === "feed" ? +last.slice(0, 4) : archiveYear;
  const now = aggregate(plan === "feed" ? await rowsOf(FEED, `Reported_Year=${year}`) : await rowsOf(ARCHIVE, `Reported_Year=${year}`));
  const was = byWardOf(await grouped(`Reported_Year=${year - 1} AND Reported_Date_str<='${sameDay(now.asOf, year - 1)}'`));
  /* Last year's weeks do not change, so they are read once. */
  const weeksWas = old?.year === year ? old.weeks.was : aggregate(await rowsOf(ARCHIVE, `Reported_Year=${year - 1}`)).weeks;
  const out = { year, asOf: now.asOf, edited, now: now.byWard, was, weeks: { now: now.weeks, was: weeksWas }, hours: now.hours };
  const hist = await read(HIST);
  if (hist?.years.at(-1) !== archiveYear) await writeFile(HIST, JSON.stringify(await buildHistory(archiveYear)));
  await writeFile(FILE, JSON.stringify(out));
  return summary(out);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const s = await updatePolice();
  console.log(`Ottawa Police ${s.year} to ${s.asOf}: ${s.totalYtd} reports, ${s.totalPrior} in the same days of ${s.year - 1}`);
}
