/* About view: what the console is, how the live data moves, how figures are checked, what the lab is, who built it. */
import {num} from "../format.js";
import {t} from "../i18n/index.js";
import {CADENCE_MIN} from "../freshness.js";
import {ctx} from "../state.js";
import {button, columns, esc, pageHeader, panel} from "../ui.js";

const SITE = "https://ikjotsingh.ca", CODE = "https://github.com/ikjotsingh27/ottawa-ops-console";
const section = (key, body) => panel({title: t(`about.${key}.title`), cls: "ab-panel", body});

export function vAbout() {
  const vars = {hours: CADENCE_MIN / 60, feeds: ctx.LIVE ? Object.keys(ctx.LIVE.sources || {}).length : 6, modules: num(ctx.D.soc.length), findings: num(ctx.ITEMS.length)};
  const flow = `<ol class="ab-steps">${[1, 2, 3, 4].map((n) => `<li>${esc(t("about.flow." + n, vars))}</li>`).join("")}</ol>`;
  const links = `<div class="ab-links">${button({label: t("about.link.portfolio"), href: SITE, attrs: {target: "_blank", rel: "noopener"}})}${button({label: t("about.link.code"), href: CODE, attrs: {target: "_blank", rel: "noopener"}})}</div>`;
  const main = [
    section("what", `<p>${esc(t("about.what"))}</p>`),
    section("flow", flow),
    section("checked", `<p>${esc(t("about.checked"))}</p>`),
    section("lab", `<p>${esc(t("about.lab", vars))}</p>`),
    section("who", `<p>${esc(t("about.who"))}</p>${links}`),
  ].join("");
  const fact = (n, key) => `<div class="ab-fact"><dt>${esc(t(key))}</dt><dd>${esc(num(n))}</dd></div>`;
  const facts = panel({title: t("about.facts.title"), cls: "ab-panel", body: `<dl class="ab-facts">${fact(vars.hours, "about.fact.hours")}${fact(vars.feeds, "about.fact.feeds")}${fact(ctx.D.soc.length, "about.fact.modules")}${fact(ctx.ITEMS.length, "about.fact.findings")}</dl>`});
  return `<div class="ab">${pageHeader({title: t("view.about.title"), bottom: t("about.bottom")})}${columns([[8, `<div class="ab-stack">${main}</div>`], [4, facts]])}</div>`;
}
