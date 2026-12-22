// Reads both themes from tokens.css and checks every text and control pair used on the site.
import fs from "node:fs";
const css = fs.readFileSync("site/assets/css/tokens.css", "utf8");
function block(re) { const m = css.match(re); return m ? m[1] : ""; }
const vars = (s) => Object.fromEntries([...s.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
const light = vars(block(/:root,\s*\[data-theme="light"\]\s*\{([\s\S]*?)\n\}/));
const dark = vars(block(/:root\[data-theme="dark"\],\s*\[data-theme="dark"\]\s*\{([\s\S]*?)\n\}/));
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
// [foreground, background, minimum]
const text = [["ink", "paper", 4.5], ["ink", "panel", 4.5], ["ink", "panel-2", 4.5], ["ink-2", "panel", 4.5], ["ink-2", "panel-2", 4.5], ["ink-2", "paper", 4.5],
  ["ink-3", "panel", 4.5], ["ink-3", "paper", 4.5], ["ink-3", "panel-2", 4.5], ["signal", "panel", 4.5], ["signal", "paper", 4.5], ["signal", "signal-wash", 4.5],
  ["signal-ink", "signal", 4.5], ["ok", "ok-wash", 4.5], ["ok", "panel", 4.5], ["caution", "caution-wash", 4.5], ["caution", "panel", 4.5], ["warn", "warn-wash", 4.5], ["warn", "panel", 4.5],
  ["sev-critical", "panel", 4.5], ["sev-high", "panel", 4.5], ["sev-medium", "panel", 4.5], ["sev-low", "panel", 4.5],
  ["rule-strong", "panel", 3], ["rule-strong", "paper", 3], ["viz-accent", "panel", 3], ["viz-base", "panel", 3]];
const band = { ...dark, paper: "#0F1C2E", panel: "#16263B", rule: "#2A3B52", "rule-strong": "#67799A", "viz-base": "#67799A" };
let fail = 0;
for (const [name, v] of [["light", light], ["dark", dark], ["dark band", band]]) {
  for (const [f, b, min] of text) {
    if (!v[f] || !v[b]) { console.log(`MISSING ${name} ${f}/${b}`); fail++; continue; }
    const r = ratio(v[f], v[b]);
    if (r < min) { console.log(`FAIL ${name} ${f} on ${b}: ${r.toFixed(2)} < ${min}`); fail++; }
  }
}
console.log(fail ? `${fail} pairs fail` : "all contrast pairs pass");
process.exit(fail ? 1 : 0);
