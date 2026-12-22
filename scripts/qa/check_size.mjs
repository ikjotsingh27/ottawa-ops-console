// Weight budget for what a visitor downloads: node scripts/qa/check_size.mjs (run scripts/build.mjs first)
import fs from "node:fs";
import path from "node:path";
const KB = 1024;
const walk = (d, ext) => fs.readdirSync(d, {withFileTypes: true}).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name), ext) : e.name.endsWith(ext) ? [path.join(d, e.name)] : []);
const sum = (files) => files.reduce((n, f) => n + fs.statSync(f).size, 0);
const js = walk("dist/assets/js", ".js"), dict = (f, word) => fs.readFileSync(f, "utf8").includes(word);
/* The two dictionaries are chunks of their own, and a visitor downloads one of them. */
const en = js.filter((f) => dict(f, '"footer.scope":"Published')), fr = js.filter((f) => dict(f, '"footer.scope":"Chiffres') || dict(f, '"footer.translation":"Version'));
const checks = [
  ["index.html", fs.statSync("dist/index.html").size, 6 * KB],
  ["fr/index.html", fs.statSync("dist/fr/index.html").size, 6 * KB],
  ["all CSS", sum(walk("dist/assets/css", ".css")), 50 * KB],
  ["JavaScript code (no dictionaries)", sum(js.filter((f) => !en.includes(f) && !fr.includes(f))), 170 * KB],
  ["English dictionary", sum(en), 90 * KB],
  ["French dictionary", sum(fr), 90 * KB],
  ["map data", fs.statSync("dist/basemap.json").size, 150 * KB],
  ["French data files", fs.statSync("dist/city.fr.json").size + fs.statSync("dist/lab.fr.json").size, 350 * KB],
];
let bad = 0;
for (const [name, size, limit] of checks) {
  const ok = size <= limit; if (!ok) bad++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${(size / KB).toFixed(1)} KB of ${limit / KB} KB`);
}
process.exit(bad ? 1 : 0);
