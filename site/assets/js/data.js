/* Data loading: window.DATA (standalone builds) wins, otherwise data.json from the site root. On /fr/ the French text in data.fr.json is laid over the English data. Returns {soc, ott}. */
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

/* overlay(base, fr): pure; returns a new {soc, ott}. SOC modules are keyed by number and findings by code. */
export function overlay(base, fr) {
  const out = {ott: merge(base.ott, fr?.ott, "ott"), soc: clone(base.soc)};
  /* lists that stay English (missing in the overlay, or a different length); the views tag them */
  out.ott.enLists = LISTS.filter((k) => Array.isArray(base.ott?.[k]) && !(Array.isArray(fr?.ott?.[k]) && fr.ott[k].length === base.ott[k].length));
  const mods = fr?.soc?.modules || {}, finds = fr?.soc?.findings || {};
  out.soc = out.soc.map((m) => {
    const {items, ...rest} = m, fm = mods[m.num];
    const merged = fm ? merge(rest, fm, `soc.modules.${m.num}`) : rest;
    /* writeup keys with no French text stay English; the view tags them */
    if (m.writeup && typeof m.writeup === "object") { const have = fm?.writeup || {}; merged.enWriteup = Object.keys(m.writeup).filter((k) => typeof m.writeup[k] === "string" && typeof have[k] !== "string"); }
    merged.items = items.map((i) => (finds[i.code] ? merge(i, finds[i.code], `soc.findings.${i.code}`) : i));
    return merged;
  });
  return out;
}

export async function loadData(root, lang = "en") {
  let data = window.DATA;
  if (!data) { const r = await fetch(new URL("data.json", root), {cache: "no-cache"}); data = await r.json(); }
  if (lang === "fr") {
    try {
      const r = await fetch(new URL("data.fr.json", root), {cache: "no-cache"});
      if (!r.ok) throw new Error("HTTP " + r.status);
      data = overlay(data, await r.json());
    } catch (e) { console.warn("data.fr.json not applied, showing English:", e.message || e); }
  }
  return data;
}

/* Ward names and shapes. Without them the pages still work and leave out the ward parts. */
export async function loadWards(root){
  try{const r=await fetch(new URL("wards.json",root));return r.ok?await r.json():null}catch{return null}
}
