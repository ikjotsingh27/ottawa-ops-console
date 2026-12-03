/* Number, percentage, date, time, age, wait and temperature formatting. Everything goes through the page language (i18n/index.js). */
import {locale, t} from "./i18n/index.js";

const TZ = "America/Toronto";
const nf = (opts) => new Intl.NumberFormat(locale, opts);

export const num = (n) => nf().format(Number(n));
/* ratio 0.015 -> "+1.5%" (en) or "+1,5 %" (fr). At most one decimal, a trailing ".0" never shows. */
export const pct = (ratio, {signed = false} = {}) => nf({style: "percent", maximumFractionDigits: 1, signDisplay: signed ? "exceptZero" : "auto"}).format(ratio);
/* One fixed decimal, in the page language. */
export const dec = (n, d = 1) => nf({minimumFractionDigits: d, maximumFractionDigits: d}).format(Number(n));
export const share = (ratio) => pct(ratio);

const toDate = (d) => (d instanceof Date ? d : new Date(d));
/* "20:52 EST" / "20 h 52 HNE"; with {utc:true} "UTC 01:52" / "UTC 01 h 52". */
export function clock(date, {utc = false} = {}) {
  const o = {hourCycle: "h23", hour: "2-digit", minute: "2-digit"};
  if (utc) return "UTC " + new Intl.DateTimeFormat(locale, {...o, timeZone: "UTC"}).format(toDate(date));
  return new Intl.DateTimeFormat(locale, {...o, timeZone: TZ, timeZoneName: "short"}).format(toDate(date));
}
/* "Dec 2, 2026" / "2 déc. 2026" (Toronto calendar day). */
export const day = (date) => new Intl.DateTimeFormat(locale, {timeZone: TZ, day: "numeric", month: "short", year: "numeric"}).format(toDate(date));

export const ageMin = (iso, now = Date.now()) => (iso ? Math.round((now - Date.parse(iso)) / 60000) : null);
/* Minutes under 1 hour, hours under 2 days, then days. Dictionary strings, not Intl.RelativeTimeFormat. */
export function age(iso, now = Date.now()) {
  const m = ageMin(iso, now);
  if (m == null || Number.isNaN(m)) return t("age.never");
  if (m < 1) return t("age.now");
  if (m < 60) return t("age.min", {n: m});
  const h = Math.round(m / 60);
  if (h < 48) return t("age.h", {n: h});
  return t("age.d", {n: Math.round(h / 24)});
}
/* minutes (number), null/undefined, or "closed" */
export function wait(v) {
  if (v == null || (typeof v === "number" && Number.isNaN(v))) return t("wait.unknown");
  if (v === "closed") return t("wait.closed");
  if (v === 0) return t("wait.none");
  if (v < 60) return t("wait.min", {n: v});
  const h = Math.floor(v / 60), m = v % 60;
  return m ? t("wait.hm", {h, m}) : t("wait.h", {h});
}
/* "0.2°C" from the feed: English keeps it, French uses a comma and a no-break space before °C. */
export function temp(text) {
  const m = String(text ?? "").match(/^\s*([-−+]?\d+(?:[.,]\d+)?)\s*°?\s*C\s*$/i);
  if (!m) return String(text ?? "");
  const v = m[1].replace("−", "-");
  return locale === "fr-CA" ? v.replace(".", ",") + " °C" : v.replace(",", ".") + "°C";
}

/* ---- Legacy names, used by views that have not been rebuilt yet ---- */
export const fmt = num;
export const ratio = (cy, py) => (py ? (cy - py) / py : 0);
export const pctTxt = (r) => { const v = Math.round(r * 1000) / 10; return (v > 0 ? "+" : "") + (Number.isInteger(v) ? v : v.toFixed(1)) + "%"; };
export const nextRun = (iso) => { const tm = Date.parse(iso); if (!tm) return t("time.soon"); const n = tm + 2 * 36e5; return Date.now() > n + 10 * 6e4 ? t("time.dueNow") : new Date(n).toLocaleTimeString(locale, {timeZone: TZ, hour: "numeric", minute: "2-digit"}); };
export const ago = (iso) => age(iso);
export const waitTxt = wait;
