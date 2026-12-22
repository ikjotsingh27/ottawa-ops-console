// Ward shapes for the map: writes site/wards.json. Run once, and again if the city redraws its wards.
import { writeFile } from "node:fs/promises";
import { ORG } from "./lib/police.mjs";
import { project } from "../site/assets/js/geo.js";

const url = `https://services7.arcgis.com/${ORG}/arcgis/rest/services/Wards_2022_2026/FeatureServer/2/query?` + new URLSearchParams({ where: "1=1", outFields: "WARD,NAME,NAME_FR", outSR: "4326", geometryPrecision: "4", maxAllowableOffset: "0.0015", f: "geojson" });
const { features } = await (await fetch(url)).json();
if (features?.length !== 24) throw new Error("Expected 24 wards");
const area = (r) => r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * y; }, 0) / 2;
/* Where the label goes: the centre of the largest ring. */
const centre = (r) => { const A = area(r) * 6; let cx = 0, cy = 0; r.forEach(([x, y], i) => { const [a, b] = r[(i + 1) % r.length], k = x * b - a * y; cx += (x + a) * k; cy += (y + b) * k; }); return [Math.round(cx / A), Math.round(cy / A)]; };
const out = {};
for (const f of features) {
  const p = f.properties, polys = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates];
  const rings = polys.flat().map((r) => r.map(([lon, lat]) => project(lon, lat).map((v) => Math.round(v * 10) / 10)));
  const big = [...rings].sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0];
  out[parseInt(p.WARD, 10)] = { name: p.NAME, nameFr: p.NAME_FR, label: centre(big), d: rings.map((r) => "M" + r.slice(0, -1).map((q) => q.join(" ")).join("L") + "Z").join("") };
}
await writeFile("site/wards.json", JSON.stringify(out));
console.log(Object.entries(out).map(([k, v]) => `${k} ${v.name} / ${v.nameFr} ${v.label}`).join("\n"));
