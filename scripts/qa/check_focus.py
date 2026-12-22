#!/usr/bin/env python3
"""Keyboard focus stays on the control that was pressed. Serve the site first: python3 -m http.server 8765 -d site"""
import sys
from playwright.sync_api import sync_playwright

CASES = [("soc-queue", "[data-qsev=critical]"), ("soc-queue", "[data-qst=open]"), ("ps-live", "[data-tpri=HIGH]"), ("ps-police/explore", "[data-ind=robbery]"),
         ("home", "#role-em"), ("ps-police", "[data-tab=explore]"), ("ps-sources", "[data-srcg=police]"), ("home", '[data-set="map:count"]'), ("ps-police", "#wr-12")]
bad = 0
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = br.new_page(viewport={"width": 1366, "height": 860})
    for route, sel in CASES:
        pg.goto("about:blank"); pg.goto("http://localhost:8765/#" + route); pg.wait_for_selector("#main " + sel); pg.wait_for_timeout(900)
        pg.locator("#main " + sel).first.focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(200)
        ok = pg.evaluate("s=>document.activeElement.matches(s)", sel); bad += not ok
        print("PASS" if ok else "FAIL", route, sel)
    br.close()
print(f"{len(CASES) - bad}/{len(CASES)} kept focus"); sys.exit(1 if bad else 0)
