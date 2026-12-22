/* Data loading. On /fr/ the French text in *.fr.json is laid over the English data. */
const LISTS = ["BEATS", "WATCH", "FINDINGS", "CAVEATS", "COVERAGE", "SOURCES"];
const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);

/* Merge French strings into a copy of the English value. Only strings are taken; numbers, booleans and shape mismatches are ignored. */
function merge(base, fr, path) {
  if (typeof base === "string") return typeof fr === "string" ? fr : base;
  if (Array.isArray(base)) {
    if (Array.isArray(fr)) {
      if (fr.length !== base.length) { console.warn(`overlay: ${path} has ${fr.length} items, English has ${base.length}; skipped`); return base.map((x) => clone(x)); }
      return base.map((x, i) => merge(x, fr[i], `${path}[${i}]`));
    }
    if (isObj(fr)) return base.map((x, i) => (isObj(x) && x.id != null && fr[x.id] != null ? merge(x, fr[x.id], `${path}.${x.id}`) : clone(x)));
    return base.map((x) => clone(x));
  }
  if (isObj(base)) {
    const out = {};
    for (const k of Object.keys(base)) out[k] = isObj(fr) && fr[k] !== undefined ? merge(base[k], fr[k], `${path}.${k}`) : clone(base[k]);
    return out;
  }
  return base;
}
const clone = (x) => (x == null || typeof x !== "object" ? x : JSON.parse(JSON.stringify(x)));

/* overlay(base, fr): pure; returns new {soc, ott}, each only when the base has it. SOC modules are keyed by number and findings by code. */
export function overlay(base, fr) {
  const out = {};
  if (base.ott) {
    out.ott = merge(base.ott, fr?.ott, "ott");
    /* lists that stay English (missing in the overlay, or a different length); the views tag them */
    out.ott.enLists = LISTS.filter((k) => Array.isArray(base.ott[k]) && !(Array.isArray(fr?.ott?.[k]) && fr.ott[k].length === base.ott[k].length));
  }
  if (base.soc) {
    const mods = fr?.soc?.modules || {}, finds = fr?.soc?.findings || {};
    out.soc = clone(base.soc).map((m) => {
      const {items, ...rest} = m, fm = mods[m.num];
      const merged = fm ? merge(rest, fm, `soc.modules.${m.num}`) : rest;
      /* writeup keys with no French text stay English; the view tags them */
      if (m.writeup && typeof m.writeup === "object") { const have = fm?.writeup || {}; merged.enWriteup = Object.keys(m.writeup).filter((k) => typeof m.writeup[k] === "string" && typeof have[k] !== "string"); }
      merged.items = items.map((i) => (finds[i.code] ? merge(i, finds[i.code], `soc.findings.${i.code}`) : i));
      return merged;
    });
  }
  return out;
}

async function get(root, file, opts) { const r = await fetch(new URL(file, root), opts); if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`); return r.json(); }
/* name: "city" (published figures) or "lab" (the 13 modules). */
async function load(root, name, lang) {
  const [base, fr] = await Promise.all([get(root, name + ".json", {cache: "no-cache"}), lang === "fr" ? get(root, name + ".fr.json", {cache: "no-cache"}).catch((e) => { console.warn("French text not applied, showing English:", e.message || e); return {}; }) : null]);
  return fr ? overlay(base, fr) : base;
}
export const loadCity = (root, lang) => load(root, "city", lang);
let lab = null;
/* The lab file is large, so it loads once, on the first cyber page or the first search. */
export const loadLab = (root, lang) => (lab ??= load(root, "lab", lang).catch((e) => { lab = null; throw e; }));
/* These two are extras: without them the pages still work and leave the police or map parts out. */
export const loadPolice = async (root) => { const [now, history] = await Promise.all(["police.json", "police-history.json"].map((f) => get(root, f, {cache: "no-cache"}).catch(() => null))); return now && {...now, history}; };
export const loadWards = (root) => get(root, "wards.json").catch(() => null);
/* Rivers, roads and place names for the map, then the small streets once someone moves in close. */
export const loadBase = (root) => get(root, "basemap.json").catch(() => null);
export const loadStreets = (root) => get(root, "streets.json").catch(() => null);
