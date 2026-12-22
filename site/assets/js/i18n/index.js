/* Language, translation and plurals. Works in the browser and in Node (no `document` needed). */
const hasDoc = typeof document !== "undefined";
const debug = typeof location !== "undefined" && /[?&]i18n=debug\b/.test(location.search || "");

export let lang = "en";
export let locale = "en-CA";
export function setLang(l) {
  lang = l === "fr" ? "fr" : "en";
  locale = lang === "fr" ? "fr-CA" : "en-CA";
  rules = new Intl.PluralRules(locale);
  return lang;
}
let rules = new Intl.PluralRules(locale);
const DICT = {};
if (hasDoc) setLang(/^fr/i.test(document.documentElement.lang || "") ? "fr" : "en");

/* A visitor downloads one dictionary. Node (the tests) and ?i18n=debug load both. */
const both = !hasDoc || debug;
await Promise.all([both || lang === "en" ? import("./en.js").then((m) => { DICT.en = m.default; }) : 0, both || lang === "fr" ? import("./fr.js").then((m) => { DICT.fr = m.default; }) : 0]);

const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] == null ? m : String(vars[k]))) : s);

/* t(key, vars): plain text, {name} placeholders filled. Falls back to English when it is loaded, then to the key. */
export function t(key, vars) {
  let s = DICT[lang][key];
  if (s == null) {
    s = DICT.en?.[key];
    if (lang !== "en" || s == null) {
      if (debug) console.warn("i18n missing", key);
      if (s == null) return key;
      return debug ? "⟦" + fill(s, vars) + "⟧" : fill(s, vars);
    }
  }
  return fill(s, vars);
}
/* tn(key, n, vars): picks key.one or key.other with Intl.PluralRules (French: 0 and 1 are singular). {n} is filled with the formatted count. */
export function tn(key, n, vars) {
  const cat = rules.select(n) === "one" ? "one" : "other";
  return t(key + "." + cat, { n: new Intl.NumberFormat(locale).format(n), ...vars });
}
