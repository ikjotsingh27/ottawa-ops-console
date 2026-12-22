// Ottawa Police counts: categories, wards, dates and the check that the data is really Ottawa's. No network code.
export const ORG = "2vhcNzw0NfUwAD3d";
/* The position in this list is the id used everywhere. Never reorder it. */
export const CATS = ["Theft $5000 and Under", "Assaults", "Mischief", "Break and Enter", "Uttering Threats", "Theft of Motor Vehicle", "Robbery", "Indecent or Harassing Communications", "Theft Over $5000", "Criminal Harassment", "Arson", "Homicide", "Attempted Murder"];
export const WARDS = 24;

/* "Ward 12 - Rideau-Vanier" is 12. Anything else is null and counts under ward 0. */
export function wardNo(label) {
  const m = /^Ward (\d{1,2})\b/.exec(String(label ?? "").trim());
  return m && +m[1] >= 1 && +m[1] <= WARDS ? +m[1] : null;
}

const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
/* The same day in another year, as the feed writes dates. February 29 becomes February 28 when the other year has none. */
export function sameDay(asOf, year) {
  const [, m, d] = asOf.split("-");
  return `${year}/${m}/${m === "02" && d === "29" && !leap(year) ? "28" : d}`;
}
export const dayOfYear = (iso) => { const [y, m, d] = iso.split(/[-/]/).map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5) + 1; };

/* Throws unless the address belongs to Ottawa Police and the ward names are Ottawa's. Blank labels are allowed: some reports have no ward. */
export function assertOttawa(url, labels = []) {
  if (!String(url).includes(`/${ORG}/`)) throw new Error("Not an Ottawa Police address: " + url);
  const bad = labels.filter((l) => String(l ?? "").trim() && wardNo(l) == null);
  if (bad.length) throw new Error("Not an Ottawa ward: " + bad.slice(0, 3).join(", "));
}

const zeros = (n) => new Array(n).fill(0);
/* Grouped rows {Ward, Offence_Category, n} to {ward: [13 counts]}. */
export function byWardOf(groups) {
  const out = {};
  for (const g of groups) { const c = CATS.indexOf(g.Offence_Category); if (c < 0) continue; (out[wardNo(g.Ward) ?? 0] ??= zeros(CATS.length))[c] += g.n; }
  return out;
}
/* Single reports to counts by ward, week and hour. hours is [category][weekday, Monday first][hour]. */
export function aggregate(rows) {
  const byWard = {}, weeks = {}, hours = CATS.map(() => Array.from({ length: 7 }, () => zeros(24)));
  let asOf = "", unknown = 0;
  for (const r of rows) {
    const c = CATS.indexOf(r.Offence_Category), date = String(r.Reported_Date_str || "").replaceAll("/", "-");
    if (c < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) { unknown++; continue; }
    if (date > asOf) asOf = date;
    const w = wardNo(r.Ward) ?? 0, wk = Math.floor((dayOfYear(date) - 1) / 7);
    (byWard[w] ??= zeros(CATS.length))[c]++;
    const list = ((weeks[w] ??= {})[c] ??= []);
    while (list.length <= wk) list.push(0);
    list[wk]++;
    const h = Math.floor(Number(r.Reported_Hour) / 100);
    if (h >= 0 && h < 24) hours[c][(new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7][h]++;
  }
  if (unknown > rows.length * 0.01) throw new Error(`${unknown} of ${rows.length} rows have an unknown category or date`);
  return { asOf, byWard, weeks, hours };
}

/* What to write. The feed restarts on January 1, so the finished year stays up until the new one has four weeks of data. */
export function choose({ feedYear, feedDays, archiveYear, fileYear, fileAsOf }) {
  if (!feedYear) return "keep";
  if (feedYear === fileYear) return "feed";
  if (archiveYear >= feedYear - 1) {
    if (feedDays >= 28) return "feed";
    if (fileYear !== feedYear - 1 || fileAsOf !== `${fileYear}-12-31`) return "archive";
  }
  return "keep";
}

/* The short version kept in live.json: city totals by category and by ward. */
export function summary(p) {
  const list = (o) => Object.values(o), at = (o, w, c) => o[w]?.[c] || 0;
  const sum = (o, c) => list(o).reduce((s, a) => s + a[c], 0), all = (a) => (a || []).reduce((s, n) => s + n, 0);
  return {
    year: p.year, asOf: p.asOf,
    totalYtd: list(p.now).reduce((s, a) => s + all(a), 0), totalPrior: list(p.was).reduce((s, a) => s + all(a), 0),
    rows: CATS.map((category, c) => ({ category, ytd: sum(p.now, c), prior: sum(p.was, c) })),
    wards: Array.from({ length: WARDS }, (_, i) => ({ ward: i + 1, ytd: all(p.now[i + 1]), prior: all(p.was[i + 1]) })),
    noWard: { ytd: all(p.now[0]), prior: all(p.was[0]) },
  };
}
