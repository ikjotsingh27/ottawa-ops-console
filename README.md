# Unified Operations Console

![Home screen of the console](site/og.png)

**Live site:** https://ikjotsingh27.github.io/ottawa-ops-console/

**En français :** https://ikjotsingh27.github.io/ottawa-ops-console/fr/ (use the language link in the top bar to switch, the page you are on stays open)

One console with two desks:

- **Public safety (Ottawa).** Live conditions (weather alerts, border waits, City road incidents), Ottawa Police year to date, and the 2025 published picture for police, fire, paramedics, 9-1-1 and by-law, with sources and caveats on every number.
- **Cyber defence (SOC).** A 13 module SOC and Blue Team lab built around one intrusion, with working tools (detection rule tester, log search, YARA scanner, hunts, indicator enrichment, sandbox and forensic timelines, phishing classifier), a triage queue, and a live threat feed of Canadian Cyber Centre alerts and CISA known exploited vulnerabilities.

Every section has an **info button** explaining what it shows, where the data comes from, how often it updates and how to read it.

Built by Ikjot Singh as a portfolio project (Bachelor of Public Safety, Algonquin College).

## How the two-hour refresh works

A browser page cannot pull data from government sites directly, so a GitHub Actions job does it:

1. Every two hours, `.github/workflows/live-data.yml` runs `scripts/fetch-live.mjs` (Node 22, no dependencies). Two backup schedule slots exist because GitHub sometimes drops scheduled runs; a guard step skips a backup when the data is already under 90 minutes old.
2. The script fetches each feed on its own. A failing feed keeps its last good data and is marked stale, so one outage never breaks the page. If a feed fails for 6 hours or more, the job opens a GitHub issue and closes it when the feed recovers.
3. Results are written to `site/live.json` and `site/history.json` (7 days of border wait history) and committed. A second job deploys the `site/` folder to GitHub Pages and retries once if the first attempt fails.
4. The page reloads `live.json` every 10 minutes and shows how old each feed is and when the next update is expected.

A separate workflow opens a reminder issue every 1 April to refresh the yearly figures.

You can also run it on demand: **Actions → Live data and deploy → Run workflow**.

| Feed | Publisher | Publisher updates |
|---|---|---|
| Ottawa weather and alerts | Environment and Climate Change Canada | Alerts as issued, conditions hourly |
| Border wait times | Canada Border Services Agency | At least hourly |
| Traffic events | City of Ottawa | Live |
| Alerts and advisories | Canadian Centre for Cyber Security | Several times a day |
| Known Exploited Vulnerabilities | CISA | When the catalog changes |
| Occurrences year to date (experimental) | Ottawa Police Service | Daily, 7:30 a.m. |

Plain-text versions of the published figures for search engines and readers without JavaScript: [Fire](site/fire.html), [Paramedics](site/paramedics.html), [By-law](site/bylaw.html). They are generated from `site/data.json` by `scripts/static_pages.py`.

Published figures (2025 annual reports released in 2026, Statistics Canada July 2026) live in `site/data.json` with their sources.

## French version

The French site lives at `/fr/` and uses the same pages and code as the English one. Three things make it work:

- **Screen text** is in `site/assets/js/i18n/en/` and `site/assets/js/i18n/fr/`, one file per area. If a French key is missing the English text shows, so nothing goes blank.
- **Published content** (the notes, readings and findings in `site/data.json`) has its French in `site/data.fr.json`. The page loads `data.json` first and lays the French words over it. The file holds words only. A number in it is treated as a mistake and ignored, so the French page cannot show a different figure from the English one.
- **Live feeds** carry a French copy where the source publishes one (weather, border names, road incidents, Cyber Centre alerts). If a French copy fails, the page shows the English one with a small EN marker.

Anything still in English on the French pages carries that EN marker. The long write-ups on the lab module pages are the main part not yet translated.

To check the French side: `python3 scripts/qa/check_i18n.py` (missing keys, hard-coded text), `python3 scripts/qa/check_i18n.py --untranslated` (walks every `/fr/` page with the server running), and `node scripts/qa/check_data.mjs` (checks `data.json` is unchanged and `data.fr.json` holds no numbers). Add `?i18n=debug` to a page address to see which text fell back to English.

## Run locally

```bash
node --test test/*.test.mjs         # parser, overlay and formatting tests
node scripts/fetch-live.mjs         # refresh site/live.json (needs internet)
cd site && python3 -m http.server   # open http://localhost:8000 (French at /fr/)
```

## Notes

- Not a dispatch or SIEM feed. Police counts for the current year are preliminary and change as late reports arrive.
- SOC content is lab material; triage states and timings are stored only in your browser.
- GitHub may delay scheduled runs at busy times, and pauses schedules on repos with no activity for 60 days. The data commits keep this repo active.

## Licence

Code is MIT licensed (see `LICENSE`). Data keeps the licences below.

## Data licences

Contains information licensed under the Open Government Licence – Canada, the Open Government Licence – City of Ottawa, and the Open Government Licence – Ontario. CISA KEV data is public domain (U.S. Government work). Ottawa Police Service data is provided under its open data terms.
