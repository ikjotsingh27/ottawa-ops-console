// Live data job for the Unified Operations Console (runs through the day).
// Runs on GitHub Actions (Node 22, no dependencies). Each source is fetched on its own;
// a failing source keeps its last good data and is marked stale instead of breaking the page.
import { readFile, writeFile } from "node:fs/promises";
import { AIR_URL, WEATHER_URL, parseAir, parseWeather } from "../site/assets/js/feeds/weather.js";
import { FEED as POLICE_URL, updatePolice } from "./fetch-police.mjs";

const OUT = process.env.LIVE_OUT || "site/live.json";
const HIST = process.env.HIST_OUT || "site/history.json";
const UA = { "user-agent": "ottawa-ops-console/1.0 (+https://github.com/ikjotsingh27/ottawa-ops-console)" };
const now = new Date();
const NOW = now.toISOString();

export const SOURCES = {
  weather: { name: "Environment Canada: Ottawa weather and alerts", url: WEATHER_URL, page: "https://weather.gc.ca/en/location/index.html?coords=45.403,-75.687", cadence: "Alerts as issued, conditions hourly" },
  border: { name: "CBSA: border wait times", url: "https://www.cbsa-asfc.gc.ca/bwt-taf/bwt-eng.csv", page: "https://www.cbsa-asfc.gc.ca/bwt-taf/menu-eng.html", cadence: "At least hourly" },
  traffic: { name: "City of Ottawa: traffic events", url: "https://traffic.ottawa.ca/map/service/events?accept-language=en", page: "https://traffic.ottawa.ca/en/", cadence: "Live" },
  cyber: { name: "Canadian Centre for Cyber Security: alerts and advisories", url: "https://www.cyber.gc.ca/api/cccs/rss/v1/get?feed=alerts_advisories&lang=en", page: "https://www.cyber.gc.ca/en/alerts-advisories", cadence: "Several times a day" },
  kev: { name: "CISA: Known Exploited Vulnerabilities", url: "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json", page: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog", cadence: "When CISA updates the catalog" },
  ops: { name: "Ottawa Police: crime map, year to date", url: POLICE_URL, page: "https://data.ottawapolice.ca", cadence: "Daily, about 7:30 a.m." },
};

async function get(url, type = "text", ms = 25000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { headers: UA, signal: c.signal, redirect: "follow" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return type === "json" ? await r.json() : await r.text();
  } finally {
    clearTimeout(t);
  }
}

/* ---------- small text helpers ---------- */
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", deg: "°" };
export function decode(s = "") {
  return String(s)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
}
export function plain(html = "") {
  return decode(decode(html))
    .replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|li|div)>/gi, "\n")
    .replace(/<[^>]+>/g, "").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
}
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i")); return m ? m[1] : ""; };
const attr = (xml, name, a) => { const m = xml.match(new RegExp(`<${name}\\b[^>]*\\b${a}="([^"]*)"`, "i")); return m ? decode(m[1]) : ""; };

/* ---------- parsers (exported for tests) ---------- */
export function parseCSV(text) {
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}
export const minutes = (v = "") => {
  const s = v.trim().toLowerCase();
  if (!s || /not applicable|n\/a/.test(s)) return null;
  if (/no delay/.test(s)) return 0;
  if (/closed/.test(s)) return "closed";
  let m = 0; const h = s.match(/(\d+)\s*h/); const mm = s.match(/(\d+)\s*min/);
  if (h) m += +h[1] * 60; if (mm) m += +mm[1];
  if (!h && !mm) { const n = s.match(/\d+/); if (n) m = +n[0]; else return null; }
  return m;
};
const LOCAL = /cornwall|prescott|lansdowne|thousand islands|ogdensburg|massena|alexandria bay/i;
export function parseBorder(csv) {
  const text = csv.replace(/^﻿/, "");
  const first = text.split(/\r?\n/)[0] || "";
  const rows = first.includes(";;")
    ? text.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(";;").map((x) => x.trim())).map((r) => (r[r.length - 1] === "" ? r.slice(0, -1) : r))
    : parseCSV(text);
  if (rows.length < 2) throw new Error("Border file is empty");
  const h = rows[0].map((x) => x.trim().toLowerCase());
  const col = (re, not) => h.findIndex((x) => re.test(x) && !(not && not.test(x)));
  const iName = col(/office|crossing|name|port/), iLoc = col(/location|province|region/), iUpd = col(/updated|date|time/);
  const iCom = col(/commercial.*canada/) >= 0 ? col(/commercial.*canada/) : col(/commercial/, /u\.?s\.? bound/);
  const iTrav = col(/travel.*canada/) >= 0 ? col(/travel.*canada/) : col(/travel/, /u\.?s\.? bound/);
  const iComUS = col(/commercial.*u\.?s\.? bound/), iTravUS = col(/travel.*u\.?s\.? bound/);
  if (iName < 0 || iTrav < 0 || new Set([iName, iTrav]).size < 2) throw new Error("Border columns not recognised: " + rows[0].join(" | "));
  const cell = (r, i) => (i >= 0 ? (r[i] || "").trim() : "");
  const val = (r, i) => { const t = cell(r, i); return !t || t === "--" ? null : minutes(t); };
  const list = rows.slice(1).map((r) => ({
    name: cell(r, iName), location: cell(r, iLoc), updated: cell(r, iUpd),
    commercialText: cell(r, iCom), travellersText: cell(r, iTrav),
    commercial: val(r, iCom), travellers: val(r, iTrav), commercialUS: val(r, iComUS), travellersUS: val(r, iTravUS),
  })).filter((x) => x.name);
  list.forEach((x) => (x.local = LOCAL.test(x.name + " " + x.location)));
  return { crossings: list };
}

export function parseTraffic(json) {
  const arr = Array.isArray(json) ? json : json.events || json.features?.map((f) => f.properties) || [];
  if (!Array.isArray(arr)) throw new Error("Traffic feed shape not recognised");
  const g = (o, k) => o[k] ?? o[k[0].toLowerCase() + k.slice(1)] ?? o[k.toLowerCase()];
  const ev = arr.map((o) => ({
    id: g(o, "Id"), type: String(g(o, "EventType") || ""), sub: String(g(o, "eventSubType") || ""), status: String(g(o, "status") || ""),
    headline: plain(g(o, "headline") || ""), message: plain(g(o, "message") || "").slice(0, 260),
    main: g(o, "mainStreet") || "", cross1: g(o, "crossStreet1") || "", cross2: g(o, "crossStreet2") || "",
    priority: String(g(o, "priority") || g(o, "Priority") || "UNKNOWN").toUpperCase(), closure: g(o, "closureType") || "", area: g(o, "area") || "",
    updated: g(o, "Updated") || "", created: g(o, "Created") || "",
  }));
  const active = ev.filter((e) => /^act/i.test(e.status) || !e.status);
  const isInc = (e) => /incident/i.test(e.type);
  const counts = { incidents: active.filter(isInc).length, construction: active.filter((e) => /construct/i.test(e.type)).length, special: active.filter((e) => /special/i.test(e.type)).length, highPriority: active.filter((e) => isInc(e) && e.priority === "HIGH").length };
  const rank = { HIGH: 0, MEDIUM: 1, LOW: 2, UNKNOWN: 3 };
  const incidents = active.filter(isInc).sort((a, b) => (rank[a.priority] ?? 3) - (rank[b.priority] ?? 3) || String(b.updated).localeCompare(String(a.updated))).slice(0, 30);
  return { counts, incidents, total: ev.length };
}

/* French border file: names and places only, matched to the English rows by position. Null when the row counts differ. */
export function parseBorderNames(csv, englishCount) {
  const rows = parseCSV(csv.replace(/^\ufeff/, ""));
  if (rows.length < 2) return null;
  const h = rows[0].map((x) => x.trim().toLowerCase());
  const iName = h.findIndex((x) => /bureau|office|passage|nom|port/.test(x));
  const iLoc = h.findIndex((x) => /endroit|lieu|location|emplacement|r[ée]gion|province/.test(x));
  if (iName < 0) return null;
  const list = rows.slice(1).map((r) => ({ name: (r[iName] || "").trim(), location: iLoc >= 0 ? (r[iLoc] || "").trim() : "" })).filter((x) => x.name);
  return list.length === englishCount ? list : null;
}

export function parseFeed(xml) {
  const items = [...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => m[2]).map((e) => ({
    title: plain(tag(e, "title")),
    link: plain(tag(e, "link")) || attr(e, "link", "href"),
    date: plain(tag(e, "pubDate") || tag(e, "updated") || tag(e, "published") || tag(e, "dc:date")),
    summary: plain(tag(e, "description") || tag(e, "summary")).slice(0, 400),
  })).filter((x) => x.title);
  if (!items.length) throw new Error("No items in advisory feed");
  items.forEach((x) => { const d = Date.parse(x.date); x.iso = isNaN(d) ? null : new Date(d).toISOString(); const id = x.title.match(/\b(AL|AV)\d{2}-\d{3,4}\b/); x.id = id ? id[0] : ""; x.kind = id ? (id[1] === "AL" ? "alert" : "advisory") : ""; });
  items.sort((a, b) => (b.iso || "").localeCompare(a.iso || ""));
  return { items: items.slice(0, 15) };
}

export function parseKev(json, ref = now) {
  const v = json.vulnerabilities;
  if (!Array.isArray(v)) throw new Error("KEV feed shape not recognised");
  const day = 864e5, t = ref.getTime();
  const within = (d, n) => t - Date.parse(d + "T00:00:00Z") <= n * day;
  const sorted = [...v].sort((a, b) => String(b.dateAdded).localeCompare(String(a.dateAdded)));
  return {
    catalogVersion: json.catalogVersion, total: v.length,
    added7: v.filter((x) => within(x.dateAdded, 7)).length, added30: v.filter((x) => within(x.dateAdded, 30)).length,
    latest: sorted.slice(0, 15).map((x) => ({ cve: x.cveID, vendor: x.vendorProject, product: x.product, name: x.vulnerabilityName, added: x.dateAdded, due: x.dueDate, ransomware: x.knownRansomwareCampaignUse, action: String(x.requiredAction || "").slice(0, 200) })),
  };
}

/* Weather and the air quality index come from two addresses. Air quality is a bonus: without it the weather still shows. */
async function fetchWeather(lang) {
  const [w, air] = await Promise.all([get(WEATHER_URL, "json"), get(AIR_URL, "json").then(parseAir).catch(() => null)]);
  return { ...parseWeather(w, lang), aqhi: air };
}

const JOBS = {
  weather: () => fetchWeather("en"),
  border: async () => parseBorder(await get(SOURCES.border.url)),
  traffic: async () => parseTraffic(await get(SOURCES.traffic.url, "json")),
  cyber: async () => parseFeed(await get(SOURCES.cyber.url)),
  kev: async () => parseKev(await get(SOURCES.kev.url, "json")),
  ops: updatePolice,
};

/* ---------- French copies of the feeds (never change the English fields) ---------- */
export const FR_URLS = {
  border: "https://www.cbsa-asfc.gc.ca/bwt-taf/bwt-fra.csv",
  traffic: "https://traffic.ottawa.ca/map/service/events?accept-language=fr",
  cyber: "https://www.cyber.gc.ca/api/cccs/rss/v1/get?feed=alerts_advisories&lang=fr",
};
export const looksFrench = (data) => /ferm[ée]e?s?\b|\bvoies?\b|travaux|chauss[ée]e/i.test(JSON.stringify(data || {}));
export const FR_JOBS = {
  weather: () => fetchWeather("fr"),
  border: async (en) => {
    const names = parseBorderNames(await get(FR_URLS.border), en.data.crossings.length);
    if (!names) throw new Error("French border rows do not match English rows");
    return { names };
  },
  traffic: async () => {
    const data = parseTraffic(await get(FR_URLS.traffic, "json"));
    if (!looksFrench(data)) throw new Error("not French");
    return data;
  },
  cyber: async () => parseFeed(await get(FR_URLS.cyber)),
};
/* Attach entry.fr = {ok, fetchedAt, data, error}. A French failure keeps the last good French data and never touches ok, fetchedAt or failingSince. */
export async function attachFrench(entry, job, prevFr, at = NOW) {
  try {
    const data = await job(entry);
    entry.fr = { ok: true, fetchedAt: at, data, error: null };
  } catch (e) {
    entry.fr = { ok: false, fetchedAt: prevFr?.fetchedAt || null, data: prevFr?.data || null, error: String(e.message || e).slice(0, 300) };
  }
  return entry;
}

export function markFailure(old, message, at) {
  return { ok: false, checkedAt: at, fetchedAt: old?.fetchedAt || null, failingSince: old?.failingSince || at, error: String(message).slice(0, 500), data: old?.data || null };
}

async function readJSON(p, fallback) { try { return JSON.parse(await readFile(p, "utf8")); } catch { return fallback; } }

export async function run() {
  const prev = await readJSON(OUT, { sources: {} });
  const hist = await readJSON(HIST, { border: [] });
  const out = { generatedAt: NOW, sources: {} };
  await Promise.all(Object.entries(JOBS).map(async ([id, job]) => {
    const meta = SOURCES[id];
    try {
      const data = await job();
      out.sources[id] = { ...meta, ok: true, fetchedAt: NOW, checkedAt: NOW, data };
      console.log(`ok   ${id}`);
    } catch (e) {
      out.sources[id] = { ...meta, ...markFailure(prev.sources?.[id], e.message || e, NOW) };
      console.log(`FAIL ${id}: ${e.message || e}`);
    }
  }));
  await Promise.all(Object.entries(FR_JOBS).map(async ([id, job]) => {
    const e = out.sources[id];
    if (e?.ok && e.data) await attachFrench(e, job, prev.sources?.[id]?.fr);
    else if (e) e.fr = prev.sources?.[id]?.fr || { ok: false, fetchedAt: null, data: null, error: "English source not ok" };
    console.log(`${e?.fr?.ok ? "ok  " : "FAIL"} ${id} (fr)${e?.fr?.ok ? "" : ": " + e?.fr?.error}`);
  }));
  const b = out.sources.border;
  if (b?.ok) {
    const snap = { t: NOW, w: {} };
    for (const c of b.data.crossings.filter((x) => x.local)) snap.w[c.name] = c.travellers;
    hist.border = [...(hist.border || []), snap].filter((s) => Date.parse(s.t) > now.getTime() - 7 * 864e5).slice(-200);
  }
  await writeFile(OUT, JSON.stringify(out));
  await writeFile(HIST, JSON.stringify(hist));
  const okN = Object.values(out.sources).filter((s) => s.ok).length;
  console.log(`${okN}/${Object.keys(JOBS).length} sources fresh at ${NOW}`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) await run();
