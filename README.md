# Unified Operations Console

![Home screen of the console](site/og.png)

**Live site:** https://ikjotsingh27.github.io/ottawa-ops-console/

**En français :** https://ikjotsingh27.github.io/ottawa-ops-console/fr/ (use the language link in the top bar to switch, the page you are on stays open)

Open Home and one sentence says whether anything unusual is happening in Ottawa. Everything under it opens into more detail.

- **Public safety.** Live weather, border waits and road events. Crimes reported to Ottawa Police this year, on a map of Ottawa with its rivers, main roads and neighbourhoods, and filters for 13 offences and 24 wards. The published picture for fire, paramedics, 9-1-1 and by-law. A briefing written from the figures, and the sources behind them.
- **Cyber defence.** A practice lab built around one simulated break-in: 13 modules with working tools (detection rule tester, log search, YARA scanner, hunts, indicator lookup, sandbox and forensic timelines, phishing classifier), a triage queue with the evidence beside it, and a live threat feed.

One search covers pages, numbers, wards, live events and lab findings. Filters, tabs and open items are kept in the link, so any view can be shared. Every chart has a table and a CSV download. There are day and night colours.

Every section has an **info button** explaining what it shows, where the data comes from, how often it updates and how to read it.

Built by Ikjot Singh as a portfolio project (Bachelor of Public Safety, Algonquin College).

## How the live data updates

Two ways, so one outage never empties the page:

1. **Straight from the publisher.** The browser reads the weather, air quality and City road events itself, at load and every 10 minutes.
2. **A scheduled copy.** `.github/workflows/live-data.yml` runs `scripts/fetch-live.mjs` through the day for the feeds that do not answer browsers (CBSA, the Cyber Centre and CISA), and keeps a backup of the rest. There are four schedule slots an hour because GitHub delays or drops many scheduled runs. A guard step skips a run when the data is under 100 minutes old.

A failing feed keeps its last good data and shows its real age. If a feed fails for 6 hours or more, the job opens a GitHub issue and closes it when the feed recovers.

**The map** is drawn from three small files with no map library or outside tiles. `scripts/build_map.py` makes them from open data: ward limits from Ottawa Police, land and roads from Statistics Canada, rivers and neighbourhoods from the City of Ottawa. Small streets load only when someone zooms in.

**Police figures** come from the Ottawa Police crime map through `scripts/fetch-police.mjs`, which counts reports by offence, ward, week and hour into `site/police.json`. It checks that the data really is Ottawa's. In January, when the feed restarts, the finished year stays up until the new one has four weeks of data.

A separate workflow opens a reminder issue every 1 April to refresh the yearly figures.

You can also run it on demand: **Actions → Live data and deploy → Run workflow**.

| Feed | Publisher | Publisher updates |
|---|---|---|
| Ottawa weather and alerts | Environment and Climate Change Canada | Alerts as issued, conditions hourly |
| Border wait times | Canada Border Services Agency | At least hourly |
| Traffic events | City of Ottawa | Live |
| Alerts and advisories | Canadian Centre for Cyber Security | Several times a day |
| Known Exploited Vulnerabilities | CISA | When the catalog changes |
| Crime map, year to date and past years | Ottawa Police Service | Each morning, about 7:30 |

Plain-text versions of the published figures for search engines and readers without JavaScript: [Fire](site/fire.html), [Paramedics](site/paramedics.html), [By-law](site/bylaw.html). They are generated from `site/city.json` by `scripts/static_pages.py`.

Published figures (2025 annual reports released in 2026, Statistics Canada July 2026) live in `site/city.json` with their sources.

## French version

The French site lives at `/fr/` and uses the same pages and code as the English one. Three things make it work:

- **Screen text** is in `site/assets/js/i18n/en/` and `site/assets/js/i18n/fr/`, one file per area. A visitor downloads one language.
- **Published content** (the notes, readings and findings in `site/city.json` and `site/lab.json`) has its French in `city.fr.json` and `lab.fr.json`. The page loads the English file first and lays the French words over it. The file holds words only. A number in it is treated as a mistake and ignored, so the French page cannot show a different figure from the English one.
- **Live feeds** carry a French copy where the source publishes one (weather, border names, road incidents, Cyber Centre alerts). If a French copy fails, the page shows the English one with a small EN marker.

Anything still in English on the French pages carries that EN marker. The long write-ups on the lab module pages are the main part not yet translated.

To check the French side: `python3 scripts/qa/check_i18n.py` (missing keys, hard-coded text), `python3 scripts/qa/check_i18n.py --untranslated` (walks every `/fr/` page with the server running), and `node scripts/qa/check_data.mjs` (checks the figures are unchanged and the French files hold no numbers). Add `?i18n=debug` to a page address to see which text fell back to English.

## Run locally

```bash
node --test test/*.test.mjs                  # unit tests
node scripts/fetch-live.mjs                  # refresh the live and police files (needs internet)
python3 -m http.server 8765 -d site          # open http://localhost:8765 (French at /fr/)
python3 scripts/qa/smoke.py                  # browser checks, also check_a11y.py and check_focus.py
npx --yes --package=esbuild@0.28.2 -- node scripts/build.mjs   # the bundled site, in dist/
```

## Notes

- Not a dispatch or SIEM feed. Police counts for the current year are preliminary and change as late reports arrive.
- Ottawa Police cautions against relying on the crime map feed to compare periods. The site prints that caution beside the numbers, and never puts homicide on the map.
- SOC content is lab material; triage states and timings are stored only in your browser.
- GitHub may delay scheduled runs at busy times, and pauses schedules on repos with no activity for 60 days. Each run turns the schedule back on, so the pause never starts.
- Live readings are saved to the `data` branch, which always holds one commit. The copies of `live.json`, `history.json`, `police.json` and `police-history.json` on `main` are only a starting point.

## Licence

Code is MIT licensed (see `LICENSE`). Data keeps the licences below.

## Data licences

Contains information licensed under the Open Government Licence – Canada, the Open Government Licence – City of Ottawa, and the Open Government Licence – Ontario. CISA KEV data is public domain (U.S. Government work). Ottawa Police Service data is provided under its open data terms.
