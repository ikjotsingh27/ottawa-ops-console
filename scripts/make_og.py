"""Sharing images: python3 scripts/make_og.py  (server on 8765 serving site/). Renders each Home at 1200 by 630."""
import json
from datetime import datetime, timedelta
from playwright.sync_api import sync_playwright
live = json.load(open("site/live.json"))
fixed = datetime.fromisoformat(live["generatedAt"].replace("Z", "+00:00")) + timedelta(minutes=30)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for path, out in (("", "site/og.png"), ("fr/", "site/og-fr.png")):
        pg = b.new_page(viewport={"width": 1200, "height": 630}); pg.clock.set_fixed_time(fixed)
        pg.goto(f"http://localhost:8765/{path}#home"); pg.wait_for_selector("main h1"); pg.wait_for_timeout(1500)
        pg.screenshot(path=out); pg.close()
    b.close()
