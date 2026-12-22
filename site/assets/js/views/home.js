/* Home view: the "Ottawa right now" board, the bottom lines for both desks, the "Read it as" roles and the hourly situation report. */
import {age, clock, day, num, temp, wait} from "../format.js";
import {t, tn} from "../i18n/index.js";
import {liveWarnings} from "../feeds/weather.js";
import {infoBtn} from "../info.js";
import {statusOf, ctx} from "../state.js";
import {L, SEVS, button, change, chartFrame, columnChart, columns, copy, esc, figureRow, findingRow, meterList, pageHeader, panel, sevBadge, table} from "../ui.js";
import {aboutLine, board, feed, reportYear, rolesSection} from "./home-parts.js";
import {O, ind} from "./shared.js";

function publicSafety() {
  const lz = O().PARA.levelZero, last = lz[lz.length - 1], first = lz[0];
  const sh = ind("shootings"), rb = ind("robbery");
  const rows = lz.map((r) => ({label: r.year, v: r.minutes}));
  const chart = chartFrame({
    title: t("home.ps.chartTitle", {n: num(last.minutes), year: last.year}),
    sub: t("home.ps.chartSub"),
    label: t("home.ps.chartLabel", {first: first.year, last: last.year, a: num(first.minutes), b: num(last.minutes)}),
    chart: columnChart(rows),
    table: table([{label: t("home.ps.colYear")}, {label: t("home.ps.colMinutes"), num: true}], lz.map((r) => [esc(r.year), esc(num(r.minutes))])),
    source: t("home.ps.source"),
  });
  const fig = (i, key) => ({label: t(key, {year: reportYear()}), value: num(i.cy), change: change((i.cy - i.py) / i.py, {polarity: i.polarity, year: reportYear() - 1})});
  return panel({title: t("desk.ps"), level: 3, cls: "hm-panel", body: `${chart}${figureRow([fig(sh, "home.ps.shootings"), fig(rb, "home.ps.robbery")])}<div class="hm-act">${button({label: t("home.ps.open"), attrs: {"data-go": "ps-brief"}})}</div>`});
}
function cyber() {
  const items = ctx.ITEMS, open = items.filter((i) => statusOf(i.k) === "open");
  const rows = SEVS.map((s) => {
    const n = items.filter((i) => i.sev === s).length, o = open.filter((i) => i.sev === s).length;
    return {label: t("ui.openOf", {open: num(o), total: num(n)}), v: n ? o / n : 0, sev: s, right: sevBadge(s)};
  });
  const crit = open.filter((i) => i.sev === "critical");
  const body = `<p class="hm-line">${esc(t("home.soc.line", {open: num(open.length), total: num(items.length), modules: num(ctx.D.soc.length)}))}</p>
   <div class="ui-chart-title">${esc(t("home.soc.bySev"))}</div>${meterList(rows)}
   <p class="hm-crit"><b>${esc(tn("home.soc.critOpen", crit.length))}</b></p><div class="hm-rows">${crit.slice(0, 3).map(findingRow).join("")}</div>
   <div class="hm-act">${button({label: t("home.soc.open"), attrs: {"data-go": "soc-queue"}})}</div>`;
  return panel({title: t("desk.soc"), level: 3, cls: "hm-panel", body});
}
export function vHome() {
  const copyBtn = button({label: t("home.copySitrep"), attrs: {"data-act": "copy-hourly"}});
  return `<div class="hm">${pageHeader({title: t("view.home.title"), info: infoBtn("home")})}<p class="hm-lead">${esc(t("home.lead"))}</p>
  ${board(copyBtn)}
  <section class="hm-bottom"><h2>${esc(t("ui.bottomLine"))}</h2>${columns([[6, publicSafety()], [6, cyber()]])}</section>
  ${rolesSection()}${aboutLine()}</div>`;
}
/* The text behind "Copy sitrep", built from dictionary templates so it comes out in the page language. */
export function hourlySitrep() {
  const now = new Date();
  const wd = feed("weather")?.data, bd = feed("border")?.data, td = feed("traffic")?.data, kd = L("kev")?.data, cd = feed("cyber")?.data;
  const when = `${day(now)}, ${clock(now)}`;
  const out = [t("home.sitrep.head", {time: when, age: age(ctx.LIVE?.generatedAt)})];
  if (wd) out.push(t("home.sitrep.weather", {alerts: liveWarnings(wd.warnings).map((a) => a.title).join("; ") || t("home.sitrep.noAlerts")}) + (wd.temp != null ? " " + t("home.sitrep.now", {cond: `${wd.condition}, ${temp(wd.temp)}`}) : ""));
  if (bd) out.push(t("home.sitrep.border", {list: (bd.crossings || []).filter((c) => c.local).map((c) => `${c.name} ${wait(c.travellers)}`).join("; ") || t("home.sitrep.noData")}));
  if (td) out.push(t("home.sitrep.roads", {a: tn("home.sitrep.incidents", td.counts.incidents), b: t("home.sitrep.high", {n: td.counts.highPriority}), c: tn("home.sitrep.construction", td.counts.construction)}));
  if (kd) out.push(tn("home.sitrep.cyber", kd.added7) + (cd?.items?.[0] ? " " + t("home.sitrep.cyberLatest", {title: cd.items[0].title}) : ""));
  const y = O().Y2025;
  out.push(t("home.sitrep.context", {lz: num(y.para.levelZero), year: reportYear(), ctas1: num(y.para.ctas1), target: num(y.para.ctas1Target), fire: num(y.fire.incidents), csi: num(y.statcan.ottawaCsi)}));
  return out.join("\n");
}
