# Writes plain HTML versions of the public safety sections so search engines and
# no-JavaScript readers get real text. All figures come from site/data.json.
import json, html, os
SITE = "site"
D = json.load(open(os.path.join(SITE, "data.json")))["ott"]
BASE = "https://ikjotsingh27.github.io/ottawa-ops-console/"
n = lambda v: f"{v:,}"

PAGES = [("fire.html", "Ottawa Fire Services demand, 2022 to 2025"),
         ("paramedics.html", "Ottawa Paramedic Service performance, 2025"),
         ("bylaw.html", "Ottawa By-law and Regulatory Services, 2025")]

def rows_html(rows):
    return "\n".join(f"<tr><th scope=\"row\">{html.escape(a)}</th><td>{html.escape(b)}</td></tr>" for a, b in rows)

def section(heading, paras=(), items=(), rows=()):
    # A plain text section: a heading, then paragraphs, an optional list and an optional table.
    out = f"<h2>{html.escape(heading)}</h2>\n" + "".join(f"<p>{html.escape(p)}</p>\n" for p in paras)
    if items:
        out += "<ul>" + "".join(f"<li>{html.escape(i)}</li>" for i in items) + "</ul>\n"
    if rows:
        out += f"<table>\n{rows_html(rows)}\n</table>\n"
    return out

def related(slug, anchor):
    # Links to the other plain text pages, so no page sits on its own.
    links = "".join(f"<li><a href=\"{p}\">{html.escape(name)}</a></li>" for p, name in PAGES if p != slug)
    links += f"<li><a href=\"index.html#{anchor}\">Interactive version of this page, with charts</a></li>"
    links += "<li><a href=\"index.html\">Unified Operations Console home</a></li>"
    return f"<h2>Other pages in this console</h2>\n<ul>{links}</ul>\n"

def page(slug, title, desc, h1, intro, rows, notes, source, source_url, anchor, extra=""):
    trs = rows_html(rows)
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
{extra}<h2>Source</h2>
<p class="src">{html.escape(source)}<br><a href="{html.escape(source_url)}">Read the original coverage</a></p>
<p class="src">Figures were copied from the published reports listed above. They are not live data. Open the <a href="index.html#{anchor}">interactive version</a> for charts.</p>
{related(slug, anchor)}</body>
</html>
"""
    open(os.path.join(SITE, slug), "w").write(body)

F = D["Y2025"]["fire"]
F24 = D["FIRE"]
pc = lambda v: f"{v / F24['incidents']:.0%}"
other24 = F24["incidents"] - F24["falseAlarms"] - F24["medical"] - F24["fires"]
fire_extra = "".join((
    section("What this page covers",
        ["This is the plain text version of the Fire section of the Unified Operations Console. "
         "It shows how much work Ottawa Fire Services handled each year from 2022 to 2025, using the numbers the service "
         "publishes in its annual reports to the City of Ottawa's Emergency Preparedness and Protective Services Committee.",
         "The reports come out once a year, so these figures change once a year. Nothing on this page is live, "
         "and it does not show where trucks are or what is happening right now.",
         "The interactive Fire section in the console shows:"],
        ["Four headline figures for 2025: incidents, calls to the fire communications centre, false alarms, and the change in fire responses, each compared with 2024.",
         "Incidents per year from 2022 to 2025, to show the trend.",
         "What the 2024 incidents were, by type. 2024 is the latest year with a full public split.",
         "Notes on how to count, and an info button on each panel of the interactive version that explains the source and how often it updates."]),
    section("What the incidents were, 2024",
        [f"Ottawa Fire Services responded to {n(F24['incidents'])} incidents in 2024. "
         "False alarms were the largest single type. Actual fires were a small share of the total."],
        rows=[("False alarms", f"{n(F24['falseAlarms'])} ({pc(F24['falseAlarms'])})"),
              ("Medical responses", f"{n(F24['medical'])} ({pc(F24['medical'])})"),
              ("Actual fires", f"{n(F24['fires'])} ({pc(F24['fires'])})"),
              ("Other, such as rescues and hazards", f"{n(other24)} ({pc(other24)})")]),
    section("How to read the counts",
        ["The reports use three different counts. A call is a call received by the fire communications centre. "
         "An incident is the event crews respond to, and one incident can bring in many calls. "
         f"An apparatus response counts each truck sent, so one incident can add several. There were {n(F24['apparatus'])} apparatus responses in 2024.",
         "These counts measure different things, so adding them together would count the same event more than once.",
         f"The 2025 report revises the 2024 call count to {n(F['callsPrior'])}. The 2024 report said {n(F24['calls'])}. This page uses the newer figure.",
         "Incident growth slowed after Ottawa Fire Services started its false alarm strategy in July 2024."]),
    section("About this project",
        ["The Unified Operations Console was built by Ikjot Singh, a Bachelor of Public Safety student at Algonquin College in Ottawa, as a portfolio project. "
         "It is not an official City of Ottawa or Ottawa Fire Services tool, and it is not a dispatch feed.",
         "The fire figures were copied from the published reports, and the source is listed below. Other parts of the console, "
         "like weather alerts, border wait times and City road incidents, refresh from public feeds every two hours."])))
page("fire.html",
     "Ottawa Fire Services demand, 2022 to 2025 | Unified Operations Console",
     "Ottawa Fire Services calls, incidents, false alarms and fire responses for 2022 to 2025, from the published annual reports. A student portfolio project.",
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
     F["url"], "ps-fire", fire_extra)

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
