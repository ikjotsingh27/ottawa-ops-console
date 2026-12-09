# Writes plain HTML versions of the public safety sections so search engines and
# no-JavaScript readers get real text. All figures come from site/data.json.
import json, html, os
SITE = "site"
D = json.load(open(os.path.join(SITE, "data.json")))["ott"]
BASE = "https://ikjotsingh27.github.io/ottawa-ops-console/"
n = lambda v: f"{v:,}"

def page(slug, title, desc, h1, intro, rows, notes, source, source_url, anchor):
    trs = "\n".join(f"<tr><th scope=\"row\">{html.escape(a)}</th><td>{html.escape(b)}</td></tr>" for a, b in rows)
    nts = "".join(f"<li>{html.escape(x)}</li>" for x in notes)
    body = f"""<!DOCTYPE html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{BASE}{slug}">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{BASE}{slug}">
<style>
body{{font:17px/1.6 system-ui,Arial,sans-serif;max-width:760px;margin:0 auto;padding:24px 18px;color:#111;background:#fff}}
h1{{font-size:28px;margin:0 0 8px}}h2{{font-size:20px;margin:28px 0 8px}}
table{{border-collapse:collapse;width:100%;margin:8px 0}}th,td{{text-align:left;padding:8px;border-bottom:1px solid #ddd;vertical-align:top}}
th{{font-weight:600;width:55%}}td{{text-align:right;white-space:nowrap}}
.src{{font-size:14px;color:#444}}a{{color:#1d4ed8}}
@media(prefers-color-scheme:dark){{body{{background:#0f1419;color:#e6e9ef}}th,td{{border-color:#2c3640}}a{{color:#7aa2ff}}.src{{color:#aab}}}}
</style>
</head>
<body>
<p class="src"><a href="index.html#{anchor}">Unified Operations Console</a> &rsaquo; {html.escape(h1)}</p>
<h1>{html.escape(h1)}</h1>
<p>{html.escape(intro)}</p>
<h2>Key figures</h2>
<table>
{trs}
</table>
<h2>Things to keep in mind</h2>
<ul>{nts}</ul>
<h2>Source</h2>
<p class="src">{html.escape(source)}<br><a href="{html.escape(source_url)}">Read the original coverage</a></p>
<p class="src">Figures were copied from the published reports listed above. They are not live data. Open the <a href="index.html#{anchor}">interactive version</a> for charts.</p>
</body>
</html>
"""
    open(os.path.join(SITE, slug), "w").write(body)

F = D["Y2025"]["fire"]
page("fire.html",
     "Ottawa Fire Services demand, 2022 to 2025 | Unified Operations Console",
     "Ottawa Fire Services calls, incidents, false alarms and fire responses from the published annual reports, 2022 to 2025.",
     "Ottawa Fire Services demand, 2022 to 2025",
     "How busy Ottawa Fire Services was, using the figures in its published annual reports. Calls, incidents and apparatus responses are different counts, so they should not be added together.",
     [("Calls to the fire communications centre, 2025", n(F["calls"])),
      ("Calls, 2024", n(F["callsPrior"])),
      ("Incidents, 2025", n(F["incidents"])),
      ("Incidents, 2024", n(F["incidentsPrior"])),
      ("Incidents, 2023", n(D["FIRE"]["incidents2023"])),
      ("Incidents, 2022", n(D["FIRE"]["incidents2022"])),
      ("False alarms, 2025", n(F["falseAlarms"])),
      ("False alarms, 2024", n(F["falseAlarmsPrior"])),
      ("Change in fire responses, 2025", f"+{F['fireResponsesChange']}%"),
      ("Change in fire medical calls, 2025", f"{F['medicalChange']}%")],
     ["Calls to the communications centre rose in 2025. Incidents rose slightly.",
      "Fire medical calls fell 12% in 2025.",
      "One incident can involve many calls and several trucks."],
     "Ottawa Fire Services 2025 Annual Report (EPPS Committee, May 28, 2026), with earlier annual reports for 2022 to 2024.",
     F["url"], "ps-fire")

P = D["Y2025"]["para"]
page("paramedics.html",
     "Ottawa Paramedic Service performance, 2025 | Unified Operations Console",
     "Ottawa Paramedic Service 2025 response times, Level Zero time, and hospital offload delay from its published annual reports.",
     "Ottawa Paramedic Service performance, 2025",
     "How quickly paramedics reached patients in 2025, how often no ambulance was free, and how long crews waited at hospitals. Figures come from the Paramedic Service annual report.",
     [("Priority 1 (CTAS 1) calls reached on time, 2025", f"{P['ctas1']}%"),
      ("Priority 1 calls reached on time, 2024", f"{P['ctas1Prior']}%"),
      ("Target for CTAS 1", f"{P['ctas1Target']}%"),
      ("Level Zero minutes, 2025 (no ambulance free)", n(P["levelZero"])),
      ("Level Zero minutes, 2024", n(D["PARA"]["levelZero"][3]["minutes"])),
      ("Level Zero minutes, 2022 (highest in the series)", n(D["PARA"]["levelZero"][1]["minutes"])),
      ("Hospital offload delay hours, 2023 (latest total)", n(D["Y2025"]["offload"]["rows"][-1]["hours"])),
      ("Offload target per handover", f"{D['Y2025']['offload']['targetMin']} minutes, 9 times out of 10")],
     ["The 2025 Priority 1 result was below the 75% target.",
      "Level Zero is time with no ambulance available to respond. It fell sharply in 2025.",
      "Offload delay is when crews wait at hospitals to hand over patients, and it is the main driver of Level Zero.",
      "The offload total shown is the latest year with a published figure in this console."],
     "Ottawa Paramedic Service 2025 Annual Report (EPPS Committee, June 15, 2026), with earlier annual reports for 2019 to 2023.",
     P["url"], "ps-para")

B = D["Y2025"]["bylaw"]
page("bylaw.html",
     "Ottawa By-law and Regulatory Services, 2025 | Unified Operations Console",
     "Ottawa By-law and Regulatory Services 2025 requests, parking requests and tickets from the department's annual report.",
     "Ottawa By-law and Regulatory Services, 2025",
     "The volume of by-law requests, parking requests and tickets in 2025, from the department's annual report to committee.",
     [("Service requests, 2025", n(B["requests"])),
      ("Change in requests from 2024", f"+{B['requestsChange']}%"),
      ("Parking requests, 2025", n(B["parkingRequests"])),
      ("Parking requests, 2024", n(B["parkingRequestsPrior"])),
      ("Tickets issued, 2025", n(B["tickets"])),
      ("Tickets issued, 2024", n(B["ticketsPrior"])),
      ("Taxi trips, 2025", n(B["taxiTrips"]))],
     ["Requests are complaints and service calls. Tickets are enforcement. They measure different things.",
      "Parking requests were 50,786 of 108,000 requests, about 47%."],
     "By-law and Regulatory Services 2025 Annual Report (EPPS Committee, April 16, 2026).",
     B["url"], "ps-bylaw")

open(os.path.join(SITE, "sitemap.xml"), "w").write(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    "".join(f"  <url><loc>{BASE}{p}</loc></url>\n" for p in ["", "fire.html", "paramedics.html", "bylaw.html"]) +
    "</urlset>\n")
print("pages written")
