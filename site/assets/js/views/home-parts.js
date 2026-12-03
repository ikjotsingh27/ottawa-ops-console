/* Home pieces: the "Ottawa right now" board, the minute clocks and the "Read it as" roles. */
import {clock, day, num, share, temp, wait} from "../format.js";
import {lang, t, tn} from "../i18n/index.js";
import {CADENCE_MIN} from "../freshness.js";
import {infoBtn} from "../info.js";
import {P, ctx} from "../state.js";
import {L, button, chip, esc, gauge, icon, notice} from "../ui.js";
import {O} from "./shared.js";

export const HOURS = CADENCE_MIN / 60;
export const YEAR = 2025;

/* A live source and the data to show for it: the French copy when the page is French and it is good, otherwise English (flagged so the view can mark it lang="en"). */
export function feed(id) {
  const s = L(id);
  if (!s) return null;
  const fr = lang === "fr" && s.fr && s.fr.ok && s.fr.data ? s.fr.data : null;
  return {source: s, data: fr || s.data, en: lang === "fr" && !fr};
}

/* ---- clocks: updated once a minute, only while Home is on screen ---- */
const clockText = (kind) => {
  const now = new Date();
  return kind === "utc" ? clock(now, {utc: true}) : t("home.clock.ottawa", {time: clock(now)});
};
export const clocksHtml = () => {
  const now = new Date();
  return `<span class="hm-clock" data-clock="ottawa">${esc(clockText("ottawa"))}</span><span class="hm-clock" data-clock="utc">${esc(clockText("utc"))}</span><span class="hm-clock" data-clock="day">${esc(day(now))}</span>`;
};
function tick() {
  for (const el of document.querySelectorAll("[data-clock]")) el.textContent = el.dataset.clock === "day" ? day(new Date()) : clockText(el.dataset.clock);
}
if (typeof window !== "undefined") setTimeout(() => { tick(); setInterval(tick, 60000); }, 60000 - (Date.now() % 60000));

/* ---- the board ---- */
let filled = false; /* the gauges fill in from empty once, on the first load */
const sentence = (s) => { s = String(s || "").trim(); return s ? s.charAt(0).toLocaleUpperCase(lang) + s.slice(1).toLocaleLowerCase(lang) : ""; };
const enSpan = (html, en) => (en ? `<span lang="en">${html}</span>` : html);

function cell(go, label, value, ctxHtml, id, fillIn) {
  const empty = value == null;
  return `<a class="ui-figure is-board hm-cell" href="#${go}" data-go="${go}"><span class="ui-figure-label">${esc(label)}</span><span class="ui-figure-value${empty ? " hm-nodata" : ""}">${empty ? esc(t("home.noData")) : Array.isArray(value) ? `${esc(value[0])} <span class="hm-unit">${esc(value[1])}</span>` : esc(value)}</span><span class="ui-figure-ctx">${ctxHtml || ""}</span>${gauge(L(id), {fillIn})}</a>`;
}
function weatherCell(fillIn) {
  const f = feed("weather"), wd = f && f.data, cur = wd && wd.current;
  const value = cur && cur.temperature ? temp(cur.temperature) : null;
  const cond = sentence(String(cur?.title || "").replace(/^[^:]+:\s*/, "").replace(/,\s*[-−+]?\d[\d.,]*\s*°?\s*C.*$/i, ""));
  let c = "";
  if (wd) {
    const al = wd.alerts || [];
    if (al.length) c = `<span class="hm-alert">${icon("alert")}${enSpan(esc(tn("home.weather.alerts", al.length, {title: al[0].title})), f.en)}</span>`;
    else c = cond ? enSpan(esc(t("home.weather.ctxNone", {cond})), f.en) : esc(t("home.weather.noAlerts"));
  }
  return cell("ps-live", t("home.weather"), value, c, "weather", fillIn);
}
function borderCell(fillIn) {
  const bd = feed("border")?.data;
  const local = (bd?.crossings || []).filter((c) => c.local && typeof c.travellers === "number");
  if (!local.length) return cell("ps-live", t("home.border"), null, "", "border", fillIn);
  const top = [...local].sort((a, b) => b.travellers - a.travellers)[0];
  const c = top.travellers > 0 ? t("home.border.ctx", {name: top.name, wait: wait(top.travellers)}) : tn("home.border.clear", local.length);
  return cell("ps-live", t("home.border"), wait(top.travellers), esc(c), "border", fillIn);
}
function roadsCell(fillIn) {
  const c = feed("traffic")?.data?.counts;
  if (!c) return cell("ps-live", t("home.roads"), null, "", "traffic", fillIn);
  return cell("ps-live", t("home.roads"), [num(c.incidents), tn("home.roads.unit", c.incidents)], esc(t("home.roads.ctx", {high: num(c.highPriority), construction: num(c.construction)})), "traffic", fillIn);
}
function cyberCell(fillIn) {
  const kd = L("kev")?.data;
  if (!kd || typeof kd.added7 !== "number") return cell("soc-feed", t("home.cyber"), null, "", "kev", fillIn);
  return cell("soc-feed", t("home.cyber"), [num(kd.added7), tn("home.cyber.unit", kd.added7)], esc(tn("home.cyber.ctx", kd.added7)), "kev", fillIn);
}
export function board(copyBtn) {
  const head = `<div class="hm-board-head"><p class="hm-clocks">${clocksHtml()}</p>${copyBtn}</div>`;
  if (!ctx.LIVE) return `<section class="hm-board" aria-label="${esc(t("home.boardLabel"))}">${head}${notice({text: t("home.live.missing", {hours: HOURS})})}</section>`;
  const fillIn = !filled; filled = true;
  return `<section class="hm-board" aria-label="${esc(t("home.boardLabel"))}">${head}<div class="ui-figures hm-figures" data-n="4">${weatherCell(fillIn)}${borderCell(fillIn)}${roadsCell(fillIn)}${cyberCell(fillIn)}</div></section>`;
}

/* ---- "Read it as": five role paths. Route targets (and tab ids) as before; words live in i18n/en/roles.js and fr/roles.js ---- */
export const ROLE_PATHS = {
  em: [["ps-live"], ["ps-para"], ["ps-fire"], ["ps-sources"]],
  board: [["ps-police", "ytd"], ["ps-police", "explore"], ["ps-brief"], ["ps-sources", "cav"]],
  para: [["ps-para"], ["ps-fire"], ["ps-live"]],
  ciso: [["soc-feed"], ["soc-queue"], ["soc-overview"], ["soc-m11"]],
  hire: [["ps-sources"], ["ps-live"], ["soc-m5"], ["ps-brief"]],
};
export function rolesSection() {
  const r = ROLE_PATHS[P.role] ? P.role : null, f = O().Y2025.fire;
  const vars = {pct: share(Math.round((f.calls - f.callsPrior) / f.callsPrior * 100) / 100), hours: HOURS, modules: ctx.D.soc.length};
  const chips = Object.keys(ROLE_PATHS).map((k) => chip({label: t(`role.${k}.label`), pressed: r === k, attrs: {"data-role": k}})).join("") + (r ? chip({label: t("home.roles.clear"), attrs: {"data-role": ""}}) : "");
  const path = r
    ? `<ol class="hm-steps" aria-label="${esc(t("home.roles.pathLabel", {role: t(`role.${r}.label`)}))}">${ROLE_PATHS[r].map(([v, tab], i) => `<li><a class="hm-step" href="#${v}" data-go="${v}"${tab ? ` data-gotab="${tab}"` : ""}><span class="hm-step-title">${esc(t(`role.${r}.${i}.t`))}</span><span class="hm-step-desc">${esc(t(`role.${r}.${i}.d`, vars))}</span></a></li>`).join("")}</ol>`
    : "";
  return `<section class="hm-roles"><div class="ui-h1-line"><h2>${esc(t("home.roles.title"))}</h2>${infoBtn("roles")}</div><div class="hm-chips">${chips}</div>${r ? `<p class="hm-why">${esc(t(`role.${r}.why`))}</p>${path}` : `<p class="hm-why">${esc(t("home.roles.pick"))}</p>`}</section>`;
}
export const aboutLine = () => `<section class="hm-about"><h2>${esc(t("nav.about"))}</h2><p>${esc(t("home.about.line"))}</p>${button({label: t("home.about.button"), href: "#about", attrs: {"data-go": "about"}})}</section>`;
