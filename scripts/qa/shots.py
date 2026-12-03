#!/usr/bin/env python3
"""Screenshot and sanity checks for every view. See blueprint QA section.
Usage: python3 scripts/qa/shots.py --out qa-out/baseline [--lang en|fr|both] [--views a,b] [--routes] [--themes light,dark] [--compare DIR]
Serve the site first: python3 -m http.server 8765 -d site
"""
import argparse, json, os, re, sys
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

BASE = "http://localhost:8765"
WIDTHS = [(390, 844), (820, 1180), (1366, 860)]
VIEWS = ["home", "ps-live", "ps-brief", "ps-police", "ps-fire", "ps-para", "ps-bylaw", "ps-place", "ps-sources",
         "soc-overview", "soc-feed", "soc-queue"] + [f"soc-m{i}" for i in range(1, 14)]
ROUTES = VIEWS[:9] + ["about"] + VIEWS[9:]
BAD = re.compile(r"undefined|NaN|\[object")

CHECK_JS = """() => {
  const out = {overflowX: document.documentElement.scrollWidth > window.innerWidth + 1, cut: [], small: 0, sticky: 0};
  for (const el of document.querySelectorAll('button, [role=tab], .chip, .pill, .ui-chip, .ui-pill, .ui-tab')) {
    if (el.offsetParent === null) continue;
    const cs = getComputedStyle(el);
    if (cs.overflow === 'visible' && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) out.cut.push((el.textContent || '').trim().slice(0, 40));
  }
  let h = 0;
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if ((cs.position === 'sticky' || cs.position === 'fixed') && cs.display !== 'none' && cs.visibility !== 'hidden') {
      const r = el.getBoundingClientRect();
      if (r.top <= 1 && r.height > 0 && r.height < 400 && r.width > window.innerWidth * 0.5) h += r.height;
    }
  }
  out.sticky = Math.round(h);
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; while ((n = w.nextNode())) {
    const p = n.parentElement; if (!p || !n.nodeValue.trim()) continue;
    if (['SCRIPT', 'STYLE'].includes(p.tagName) || p.offsetParent === null) continue;
    if (parseFloat(getComputedStyle(p).fontSize) < 12) out.small++;
  }
  out.text = document.body.innerText;
  const h1 = document.querySelector('h1');
  out.h1 = (h1 || {}).textContent || '';
  out.h1count = document.querySelectorAll('h1').length;
  out.h1focus = !!h1 && document.activeElement === h1;
  out.hash = location.hash;
  out.title = document.title;
  return out;
}"""


def pixel_diff(a, b):
    try:
        from PIL import Image, ImageChops
    except ImportError:
        return None
    ia, ib = Image.open(a).convert("RGB"), Image.open(b).convert("RGB")
    if ia.size != ib.size:
        return 1.0
    d = ImageChops.difference(ia, ib).convert("L").point(lambda v: 255 if v > 8 else 0)
    return sum(1 for v in d.getdata() if v) / (ia.size[0] * ia.size[1])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--lang", default="en")
    ap.add_argument("--views")
    ap.add_argument("--routes", action="store_true")
    ap.add_argument("--themes", default="light")
    ap.add_argument("--compare")
    ap.add_argument("--widths")
    ap.add_argument("--debug-i18n", action="store_true")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    langs = ["en", "fr"] if a.lang == "both" else [a.lang]
    views = a.views.split(",") if a.views else (ROUTES if a.routes else VIEWS)
    widths = [w for w in WIDTHS if not a.widths or str(w[0]) in a.widths.split(",")]
    live = json.load(open("site/live.json"))
    fixed = datetime.fromisoformat(live["generatedAt"].replace("Z", "+00:00")) + timedelta(minutes=30)
    report, errors = [], 0
    h1s = {}  # (lang, route) -> (h1 text, final hash, title) from the first width
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        for lang in langs:
            root = BASE + ("/fr/" if lang == "fr" else "/")
            if lang == "fr" and not os.path.exists("site/fr/index.html"):
                print("skip fr: site/fr/index.html does not exist yet")
                continue
            for theme in a.themes.split(","):
                for (w, h) in widths:
                    ctx = br.new_context(viewport={"width": w, "height": h}, color_scheme=theme)
                    page = ctx.new_page()
                    page.clock.set_fixed_time(fixed)
                    errs = []
                    page.on("pageerror", lambda e: errs.append(str(e)))
                    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
                    targets = views + (["nope"] if a.routes else [])
                    for v in targets:
                        url = root + ("?i18n=debug" if a.debug_i18n else "") + "#" + v
                        page.goto(url)
                        page.wait_for_timeout(700)
                        ntabs = page.locator('[role=tab]:not(#pane [role=tab])').count()
                        tab_ids = list(range(max(ntabs, 1)))
                        for ti in tab_ids:
                            if ntabs:
                                try:
                                    page.locator('main [role=tab]').nth(ti).click()
                                    page.wait_for_timeout(250)
                                except Exception:
                                    pass
                            r = page.evaluate(CHECK_JS)
                            name = f"{lang}-{w}-{v}-{ti}" + (f"-{theme}" if theme != "light" else "")
                            path = f"{a.out}/{name}.png"
                            page.screenshot(path=path, full_page=True)
                            problems = []
                            if BAD.search(r["text"]):
                                problems.append("bad text: " + BAD.search(r["text"]).group(0))
                            if r["overflowX"]:
                                problems.append("sideways scroll")
                            if r["cut"]:
                                problems.append("cut text: " + "; ".join(r["cut"][:3]))
                            if r["small"]:
                                problems.append(f"{r['small']} text nodes under 12px")
                            if a.compare:
                                d = pixel_diff(path, f"{a.compare}/{name}.png")
                                if d is None or d > 0.005:
                                    problems.append(f"differs from baseline: {d}")
                            if r["h1count"] != 1:
                                problems.append(f"{r['h1count']} h1 elements")
                            if (lang, v) not in h1s:
                                h1s[(lang, v)] = (r["h1"].strip(), r["hash"], r["title"])
                            report.append({"name": name, "h1": r["h1"].strip(), "sticky": r["sticky"], "problems": problems})
                    if errs:
                        errors += len(errs)
                        report.append({"name": f"{lang}-{w}-console", "problems": errs[:10]})
                    ctx.close()
        br.close()
    json.dump(report, open(f"{a.out}/report.json", "w"), indent=1)
    flagged = [r for r in report if r["problems"]]
    for r in flagged:
        print("FLAG", r["name"], r["problems"])
    if a.routes:
        for (lang, v), (h1, h, title) in h1s.items():
            print(f"H1 {lang}:{v} -> {h1!r}  (hash {h}, title {title!r})")
        print(f"{len(h1s)} routes visited")
    for w in sorted({r["sticky"] for r in report if "sticky" in r}):
        pass
    print("sticky chrome max px by width:", {n.split('-')[1]: max(r["sticky"] for r in report if "sticky" in r and r["name"].split("-")[1] == n.split("-")[1]) for n in {r["name"] for r in report if "sticky" in r}})
    print(f"{len(report)} captures, {errors} errors, {len(flagged)} flagged")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
