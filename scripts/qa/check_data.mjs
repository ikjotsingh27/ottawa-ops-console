// Data integrity: fingerprints every number, boolean, date and link in site/city.json and site/lab.json.
// node scripts/qa/check_data.mjs --write   (save once)
// node scripts/qa/check_data.mjs           (compare; also validates the French files)
import fs from "node:fs";
import crypto from "node:crypto";
const FP = "scripts/qa/data-fingerprint.json";
const DATE = /^\d{4}-\d{2}-\d{2}/;
function facts(node, path, out) {
  if (Array.isArray(node)) node.forEach((v, i) => facts(v, `${path}[${i}]`, out));
  else if (node && typeof node === "object") for (const k of Object.keys(node).sort()) facts(node[k], `${path}.${k}`, out);
  else if (typeof node === "number" || typeof node === "boolean") out.push(`${path}=${node}`);
  else if (typeof node === "string" && (/^https?:\/\//.test(node) || DATE.test(node) || /^[A-Z]+-\d+$/.test(node))) out.push(`${path}=${node}`);
}
const both = (ext) => Object.assign({}, ...["city", "lab"].map((n) => JSON.parse(fs.readFileSync(`site/${n}${ext}`, "utf8"))));
const data = both(".json");
const out = []; facts(data, "$", out);
const hash = crypto.createHash("sha256").update(out.join("\n")).digest("hex");
if (process.argv.includes("--write")) {
  fs.writeFileSync(FP, JSON.stringify({ count: out.length, hash, facts: out }, null, 0));
  console.log(`fingerprint saved: ${out.length} facts`); process.exit(0);
}
const saved = JSON.parse(fs.readFileSync(FP, "utf8"));
let bad = 0;
if (saved.hash !== hash) {
  const s = new Set(saved.facts), c = new Set(out);
  for (const f of saved.facts) if (!c.has(f)) { console.log("CHANGED/REMOVED", f); if (++bad > 20) break; }
  for (const f of out) if (!s.has(f)) { console.log("ADDED", f); if (++bad > 40) break; }
  console.log("figures CHANGED"); process.exitCode = 1;
} else console.log("figures unchanged");

{
  const fr = both(".fr.json");
  const problems = [];
  (function walk(n, p) {
    if (typeof n === "number" || typeof n === "boolean") problems.push(`number or boolean in overlay at ${p}`);
    else if (Array.isArray(n)) n.forEach((v, i) => walk(v, `${p}[${i}]`));
    else if (n && typeof n === "object") for (const k of Object.keys(n)) walk(n[k], `${p}.${k}`);
  })(fr, "$");
  for (const k of ["BEATS", "WATCH", "FINDINGS", "CAVEATS", "COVERAGE", "SOURCES"]) {
    const f = fr.ott?.[k], e = data.ott?.[k];
    if (Array.isArray(f) && Array.isArray(e) && f.length !== e.length) problems.push(`ott.${k} length ${f.length} != ${e.length}`);
  }
  const codes = new Set(), mods = new Set();
  for (const m of data.soc) { mods.add(String(m.num)); for (const i of m.items || []) codes.add(i.k || i.code); }
  for (const c of Object.keys(fr.soc?.findings || {})) if (!codes.has(c)) problems.push(`unknown finding code ${c}`);
  for (const m of Object.keys(fr.soc?.modules || {})) if (!mods.has(m)) problems.push(`unknown module ${m}`);
  if (problems.length) { problems.slice(0, 30).forEach(x => console.log("FR", x)); process.exitCode = 1; }
  else console.log("French files valid");
}
