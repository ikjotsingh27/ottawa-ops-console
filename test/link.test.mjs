import test from "node:test";
import assert from "node:assert/strict";
import { makeLink, parseLink } from "../site/assets/js/link.js";
import { ROUTES } from "../site/assets/js/routes.js";

test("a link holds the page, tab, item and filters", () => {
  assert.deepEqual(parseLink("#ps-police?cat=3&ward=12"), { view: "ps-police", tab: "", item: "", query: { cat: "3", ward: "12" } });
  assert.deepEqual(parseLink("#soc-queue/open/INV-01"), { view: "soc-queue", tab: "open", item: "INV-01", query: {} });
  assert.deepEqual(parseLink("#home/-/weather"), { view: "home", tab: "", item: "weather", query: {} });
});
test("every page name opens, unknown names go home, the old place page opens Police", () => {
  for (const r of ROUTES) assert.equal(parseLink("#" + r).view, r);
  for (const old of ["soc-m7", "ps-sources", "about", "soc-feed"]) assert.equal(parseLink("#" + old).view, old);
  assert.equal(parseLink("#nope/x").view, "home"); assert.equal(parseLink("").view, "home"); assert.equal(parseLink("#%E0%A4%A").view, "home");
  assert.equal(parseLink("#ps-place").view, "ps-police");
});
test("making a link and reading it gives the same state", () => {
  for (const l of ["#home", "#ps-police?cat=3&ward=12", "#soc-queue/open/INV-01?sev=high", "#home/-/weather", "#soc-m5/tool"]) assert.equal(makeLink(parseLink(l)), l);
});
