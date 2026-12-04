// Weight budget: node scripts/qa/check_size.mjs
import fs from "node:fs";
import path from "node:path";
const KB = 1024;
const walk = (d, ext) => fs.readdirSync(d, {withFileTypes: true}).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name), ext) : e.name.endsWith(ext) ? [path.join(d, e.name)] : []);
const sum = (files) => files.reduce((n, f) => n + fs.statSync(f).size, 0);
const checks = [
  ["site/index.html", fs.statSync("site/index.html").size, 6 * KB],
  ["site/fr/index.html", fs.statSync("site/fr/index.html").size, 6 * KB],
  ["all CSS", sum(walk("site/assets/css", ".css")), 45 * KB],
  /* The 170 KB limit covers code. The two string dictionaries (about 1,050 strings each, including 150 info panels) are counted apart: a visitor needs one of them, never both in the same view. */
  ["JavaScript code (no dictionaries)", sum(walk("site/assets/js", ".js").filter((f) => !f.includes("/i18n/en") && !f.includes("/i18n/fr"))), 170 * KB],
  ["English dictionary", sum(walk("site/assets/js/i18n/en", ".js")) + fs.statSync("site/assets/js/i18n/en.js").size, 90 * KB],
  ["French dictionary", sum(walk("site/assets/js/i18n/fr", ".js")) + fs.statSync("site/assets/js/i18n/fr.js").size, 90 * KB],
  ["site/data.fr.json", fs.statSync("site/data.fr.json").size, 350 * KB],
];
let bad = 0;
for (const [name, size, limit] of checks) {
  const ok = size <= limit; if (!ok) bad++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${(size / KB).toFixed(1)} KB of ${limit / KB} KB`);
}
process.exit(bad ? 1 : 0);
