#!/usr/bin/env python3
"""Functional smoke test for the 13 SOC lab tools and the saved triage state.
Usage: python3 scripts/qa/smoke.py [--base http://localhost:8765]
Serve the site first: python3 -m http.server 8765 -d site
Prints PASS or FAIL per check and exits non-zero if anything failed or the page logged a console error.
"""
import argparse, json, sys
from datetime import datetime, timedelta
from playwright.sync_api import sync_playwright

KEY = "ops-console-v1"
results = []


def check(name, fn):
    try:
        detail = fn()
        results.append((name, True, detail or ""))
    except Exception as e:  # noqa: BLE001
        results.append((name, False, str(e).strip().splitlines()[0][:200] if str(e).strip() else repr(e)))


def need(cond, msg):
    if not cond:
        raise AssertionError(msg)


def phone_checks(br, base):
    """Taps, on a phone sized screen: search results and the map."""
    ctx = br.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page = ctx.new_page()
    box = lambda: [float(v) for v in page.get_attribute("main .map", "viewBox").split()]

    def search():
        page.goto(base + "/#home"); page.wait_for_selector("main .lb .pl", state="attached")
        page.locator("#qbtn").tap(); page.fill("#qs", "nepean"); page.wait_for_selector("#results-s [role=option]"); page.wait_for_timeout(800)
        page.locator("#results-s [role=option]").first.tap(); page.wait_for_selector(".px-map .mc")
        need("at=nepean" in page.url and "Nepean" in page.inner_text(".mc"), "the place did not open: " + page.url)
        page.locator(".mc [data-ward]").first.tap(); page.wait_for_timeout(300)
        need("ward=" in page.url, "the ward button did not filter")

    def moving():
        page.goto(base + "/#home"); page.reload(); page.wait_for_selector("main .lb .pl", state="attached"); page.wait_for_timeout(800)
        page.locator("main .map").evaluate("e => e.scrollIntoView({block: 'center'})")
        b = page.locator("main .map").bounding_box(); x, y = b["x"] + 200, b["y"] + 120; cdp = ctx.new_cdp_session(page)
        touch = lambda kind, pts: cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": i, "y": j, "id": n} for n, (i, j) in enumerate(pts)]})
        whole, top = box(), page.evaluate("scrollY")
        touch("touchStart", [(x - 20, y), (x + 20, y)])
        for i in range(1, 11): touch("touchMove", [(x - 20 - i * 8, y), (x + 20 + i * 8, y)])
        touch("touchEnd", []); page.wait_for_timeout(300); near = box()
        need(near[2] < whole[2] / 3, "a pinch did not zoom in")
        touch("touchStart", [(x, y)])
        for i in range(1, 11): touch("touchMove", [(x - i * 8, y)])
        touch("touchEnd", []); page.wait_for_timeout(300)
        need(box()[0] > near[0] and abs(page.evaluate("scrollY") - top) < 2, "a drag did not move the map, or it moved the page")
        need(not page.locator(".mc").count(), "a drag chose something")
        page.locator('[data-zoom="city"]').tap(); page.wait_for_timeout(700)
        need(abs(box()[2] - whole[2]) < 1, "Whole city did not go back")

    check("phone: a tapped search result opens", search)
    check("phone: pinch, drag and Whole city on the map", moving)
    ctx.close()


def faults(a, base):
    """Each case loads the page with something broken and expects no page errors, a readable page and, where noted, a notice or an EN tag."""
    live = json.load(open(a.live))
    fixed = datetime.fromisoformat(live["generatedAt"].replace("Z", "+00:00")) + timedelta(minutes=30)
    out = []
    def run(name, url, setup=None, expect=None, warn=None, init=None):
        errs, warns = [], []
        with sync_playwright() as p:
            br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
            ctx = br.new_context(viewport={"width": 1366, "height": 860}); page = ctx.new_page()
            page.clock.set_fixed_time(fixed)
            page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
            def on_console(m):
                if m.type == "error" and "Failed to load resource" not in m.text: errs.append(m.text)
                if m.type == "warning": warns.append(m.text)
            page.on("console", on_console)
            if init: page.add_init_script(init)
            if setup: setup(page)
            page.goto(base + url); page.wait_for_selector("main h1", timeout=8000); page.wait_for_timeout(600)
            text = page.inner_text("main"); problems = list(errs)
            if expect and not expect(page, text): problems.append("expectation failed")
            if warn is not None and len(warns) != warn: problems.append(f"{len(warns)} console warnings, expected {warn}")
            br.close()
        out.append((name, not problems, "; ".join(problems[:3]) or "ok"))
    def route_live(mutate):
        def setup(page):
            def h(route):
                if mutate is None: return route.fulfill(status=404, body="not found")
                d = json.loads(json.dumps(live)); mutate(d); route.fulfill(status=200, content_type="application/json", body=json.dumps(d))
            page.route("**/live.json*", h)
        return setup
    def stale(d):
        w = d["sources"]["weather"]; w["ok"] = False; w["failingSince"] = (datetime.fromisoformat(live["generatedAt"].replace("Z", "+00:00")) - timedelta(hours=8)).isoformat().replace("+00:00", "Z")
    def nofr(d):
        for s_ in d["sources"].values(): s_.pop("fr", None)
    if a.live_faults:
        run("live.json 404 (en home)", "", route_live(None), lambda pg, t: len(t) > 200)
        run("weather failing 8 h (en home)", "", route_live(stale), lambda pg, t: len(t) > 200)
        def blocked(page):
            route_live(stale)(page)
            for host in ("**/api.weather.gc.ca/**", "**/traffic.ottawa.ca/**"): page.route(host, lambda r: r.abort())
        run("publishers blocked (en home)", "", blocked, lambda pg, t: "°C" in t and "incident" in t)
        run("no police or ward files (en home)", "", lambda pg: [pg.route(f"**/{f}*", lambda r: r.fulfill(status=404, body="x")) for f in ("police.json", "wards.json")], lambda pg, t: "What changed" in t)
        run("no police file (police page)", "#ps-police", lambda pg: pg.route("**/police.json*", lambda r: r.fulfill(status=404, body="x")), lambda pg, t: "data.ottawapolice.ca" in t)
        run("no fr objects (fr home)", "fr/", route_live(nofr), lambda pg, t: len(t) > 200 and pg.locator('main [lang="en"]').count() > 0)
    if a.storage:
        for label, val in (("broken json", "{bad"), ("unknown finding code", json.dumps({"states": {"NOPE-99": {"status": "acknowledged"}}, "activity": [{"k": "NOPE-99", "t": 1}], "vulnOrder": ["x"], "role": "zzz"}))):
            init = f"try{{localStorage.setItem('{KEY}', {json.dumps(val)})}}catch(e){{}}"
            run(f"saved triage: {label} (home)", "", init=init, expect=lambda pg, t: len(t) > 200)
            run(f"saved triage: {label} (queue)", "#soc-queue", init=init, expect=lambda pg, t: pg.locator("main .ui-row[data-open]").count() > 5)
    if a.overlay_faults:
        def short(page):
            def h(route):
                r = route.fetch(); d = json.loads(r.text()); d["ott"]["FINDINGS"] = d["ott"]["FINDINGS"][:1]; route.fulfill(response=r, body=json.dumps(d))
            page.route("**/city.fr.json*", h)
        run("short FINDINGS list (fr briefing)", "fr/#ps-brief/findings", short, lambda pg, t: len(t) > 200 and pg.locator('main [lang="en"]').count() > 0, warn=1)
    for name, ok, d in out: print(("PASS " if ok else "FAIL ") + name + f"  [{d}]")
    bad = [o for o in out if not o[1]]; print(f"{len(out) - len(bad)}/{len(out)} fault checks passed"); return 1 if bad else 0


def site_checks(page, base):
    """Links, Back, filters, search, theme and layout."""
    at = lambda: page.evaluate("location.hash")
    def visit(h, wait="main h1"): page.goto("about:blank"); page.goto(base + h); page.wait_for_selector(wait, timeout=8000); page.wait_for_timeout(500)

    def back_from_finding():
        visit("#soc-m2", "main [data-open]")
        page.locator("main .ui-row[data-open]").first.click(); page.wait_for_selector("#drawer.is-open")
        need("INV-" in at(), "the finding is not in the link: " + at())
        page.go_back(); page.wait_for_timeout(300)
        need(at() == "#soc-m2" and not page.locator("#drawer.is-open").count(), "Back did not just close the finding: " + at())
        page.locator("main .ui-row[data-open]").first.click(); page.keyboard.press("Escape"); page.wait_for_timeout(300)
        need(at() == "#soc-m2", "Escape left the finding in the link: " + at())
    def linked_items():
        visit("#home/-/weather", "#drawer.is-open"); visit("#soc-m2/-/INV-03", "#drawer.is-open")
        need("INV-03" in page.inner_text("#pane"), "wrong finding opened")
        visit("#soc-queue/open/INV-01", ".q-pane"); need("INV-01" in page.inner_text(".q-pane"), "the queue did not open INV-01")
        visit("#ps-place"); need(at().startswith("#ps-police/place"), "old place link went to " + at())
    def explorer():
        visit("#ps-police", "#f-cat")
        lede = lambda: page.inner_text("main .ui-lede"); a = lede()
        page.select_option("#f-cat", "3"); page.wait_for_timeout(200); b = lede()
        page.locator("#w-12").dispatch_event("click"); page.wait_for_timeout(200); c = lede()
        need(a != b != c and "Rideau-Vanier" in c, "the sentence did not follow the filters")
        need(page.get_attribute("#wr-12", "aria-pressed") == "true", "the list does not show the ward picked on the map")
        need("cat=3" in at() and "ward=12" in at(), "filters are not in the link: " + at())
        page.reload(); page.wait_for_selector("#f-cat"); need(lede() == c, "a reload lost the filters")
        page.select_option("#f-cat", "11"); page.wait_for_timeout(200)
        need(not page.locator("main .map").count() and "Rideau" not in lede(), "homicide is shown by ward")
        page.click('.ui-sub [data-go="ps-fire"]'); page.wait_for_timeout(400); page.go_back(); page.wait_for_timeout(400)
        need("cat=11" in at(), "Back lost the filters: " + at())
    def queue_keys():
        visit("#soc-queue", ".q-pane"); page.locator(".q-list [data-open]").first.focus()
        page.keyboard.press("ArrowDown"); code = page.inner_text(".q-pane > .ui-mono"); page.keyboard.press("a"); page.wait_for_timeout(200)
        need(code in page.evaluate("document.activeElement.textContent"), "focus left the list")
        need("1" in page.inner_text("#qst-acknowledged"), "the count did not change")
        page.keyboard.press("r"); page.wait_for_timeout(150); need("1" in page.inner_text("#qst-resolved"), "R did not resolve")
        page.evaluate(f"localStorage.removeItem('{KEY}')")
    def saved_before():
        visit("#home"); page.evaluate(f"localStorage.setItem('{KEY}', JSON.stringify({{states:{{'2:0':{{status:'acknowledged'}}}},activity:[],vulnOrder:null}}))")
        visit("#soc-queue/acknowledged", ".q-pane"); need("INV-01" in page.inner_text(".q-list"), "a saved state from before was lost")
        page.evaluate(f"localStorage.removeItem('{KEY}')")
    def every_search():
        visit("#home")
        for q in ["ambulance", "false alarm", "parking", "911", "crime severity", "level zero", "weather", "kanata", "robbery", "203.0.113.87"]:
            page.fill("#q", q); page.wait_for_timeout(320); need(page.locator("#results [data-ri]").count() and not page.locator("#results .ui-results-none").count(), "nothing for " + q)
        page.fill("#q", "")
    def theme():
        visit("#home"); page.click('.ui-top [data-act="theme"]'); t = page.evaluate("document.documentElement.dataset.theme")
        page.reload(); page.wait_for_selector("main h1"); need(page.evaluate("document.documentElement.dataset.theme") == t, "the theme did not survive a reload"); page.evaluate("localStorage.removeItem('ops-theme')")
    def csv():
        visit("#ps-police?cat=3", "[data-csv]")
        with page.expect_download() as d: page.locator("[data-csv]").first.click()
        text = open(d.value.path(), encoding="utf-8-sig").read(); need(len(text.splitlines()) == 53, f"{len(text.splitlines())} lines in the weekly CSV, expected 53")
    def no_sideways():
        bad = []
        for w in (320, 390, 768, 1024, 1440):
            page.set_viewport_size({"width": w, "height": 860})
            for r in ["home", "ps-live", "ps-police", "ps-police/explore", "ps-police/totals", "ps-fire", "ps-para", "ps-bylaw", "ps-brief", "ps-sources", "about", "soc-overview", "soc-queue", "soc-feed", "soc-modules", "soc-m1/tool", "soc-m11/tool"]:
                for l in ("", "fr/"):
                    page.goto(base + l + "#" + r); page.wait_for_timeout(120)
                    if page.evaluate("document.documentElement.scrollWidth") > w: bad.append(f"{l}{r} at {w}")
        page.set_viewport_size({"width": 1366, "height": 860}); need(not bad, ", ".join(bad[:8]))
    return [("Back closes a finding first", back_from_finding), ("links open their item", linked_items), ("police explorer", explorer), ("queue keys", queue_keys), ("triage saved before still loads", saved_before), ("everyday searches", every_search), ("theme is remembered", theme), ("CSV download", csv), ("no sideways scroll, 320 to 1440", no_sideways)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://localhost:8765")
    ap.add_argument("--live", default="site/live.json", help="live.json used to freeze the clock like shots.py")
    ap.add_argument("--live-faults", action="store_true", help="broken or stale live.json, and French without fr objects")
    ap.add_argument("--storage", action="store_true", help="damaged or old saved triage in localStorage")
    ap.add_argument("--overlay-faults", action="store_true", help="city.fr.json with a short FINDINGS list")
    a = ap.parse_args()
    base = a.base.rstrip("/") + "/"
    if a.live_faults or a.storage or a.overlay_faults:
        sys.exit(faults(a, base))
    live = json.load(open(a.live))
    fixed = datetime.fromisoformat(live["generatedAt"].replace("Z", "+00:00")) + timedelta(minutes=30)
    errs = []
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = br.new_context(viewport={"width": 1366, "height": 860})
        page = ctx.new_page()
        page.clock.set_fixed_time(fixed)
        page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)

        def open_tool(n):
            page.goto(base + f"#soc-m{n}")
            page.wait_for_selector("main [role=tab]", timeout=8000)
            page.locator('main [role=tab][data-tab="tool"]').click()
            page.wait_for_selector("#tool .ui-panel", timeout=4000)

        def tout():
            page.wait_for_selector("#tout .ui-panel, #tout p, #tout ol", timeout=4000)
            return page.locator("#tout").inner_text()

        def t1():
            open_tool(1)
            page.select_option("#dsamp", index=1)
            need(page.input_value("#dtext").strip(), "sample did not fill the log box")
            page.click('[data-act="run-det"]')
            txt = tout()
            need("of" in txt and "rule" in txt.lower() or "fired" in txt.lower() or "match" in txt.lower(), "no result: " + txt[:80])
            return txt.splitlines()[0][:60]

        def t2():
            open_tool(2)
            page.fill("#lq", "203.0.113.87")
            page.click('[data-act="run-logs"]')
            txt = tout()
            need("203.0.113.87" in txt or "match" in txt.lower(), "no result: " + txt[:80])
            return txt.splitlines()[0][:60]

        def t3():
            open_tool(3)
            page.select_option("#ysamp", "note")
            need(page.input_value("#ytx").strip(), "sample did not fill the text box")
            page.click('[data-act="run-yara"]')
            txt = tout()
            need("rule" in txt.lower() or "match" in txt.lower(), "no result: " + txt[:80])
            return txt.splitlines()[0][:60]

        def t4():
            open_tool(4)
            page.click('[data-act="run-hunt"]')
            txt = tout()
            need("Results" in txt, "no result: " + txt[:80])
            return "hunt ran"

        def t5():
            open_tool(5)
            page.fill("#eq", "203.0.113.87")
            page.click('[data-act="run-enrich"]')
            txt = tout()
            need("203.0.113.87" in txt and page.locator("#tout [data-open]").count() > 0, "no hits: " + txt[:80])
            return f"{page.locator('#tout [data-open]').count()} hits"

        def t6():
            open_tool(6)
            before = page.locator("#tool .ui-panel h2").first.inner_text()
            n = page.locator("#tool [data-sbx]").count()
            need(n > 1, "no sandbox chips")
            page.click('#tool [data-sbx="1"]')
            page.wait_for_selector('#tool [data-sbx="1"][aria-pressed="true"]')
            after = page.locator("#tool .ui-panel h2").first.inner_text()
            need(after != before, "replay did not change")
            need(page.locator("#tool .ui-tl li, #tool pre").count() > 0, "no replay output")
            return f"{n} samples"

        def t7():
            open_tool(7)
            n = page.locator("#tool ol.ui-tl li").count()
            need(n > 0, "no timeline rows")
            return f"{n} rows"

        def posture(n):
            def f():
                open_tool(n)
                need(page.locator("#tool table.ui-table input[data-fix]").count() > 0, "no posture rows")
                return page.locator("#tool h2").first.inner_text()
            return f

        def t11():
            open_tool(11)
            names = lambda: page.locator("#tool [data-open]").all_inner_texts()
            first = names()
            need(len(first) > 2, "no patch rows")
            page.click('#tool [data-vmove="0:1"]')
            page.wait_for_timeout(150)
            moved = names()
            need(moved != first and moved[0] == first[1] and moved[1] == first[0], "move did not reorder")
            stored = json.loads(page.evaluate(f"localStorage.getItem('{KEY}')"))
            need(isinstance(stored.get("vulnOrder"), list), "order not saved")
            page.click('[data-act="vreset"]')
            page.wait_for_timeout(150)
            need(names() == first, "reset did not restore the project order")
            stored = json.loads(page.evaluate(f"localStorage.getItem('{KEY}')"))
            need(stored.get("vulnOrder") is None, "reset did not clear saved order")
            return "move + reset"

        def t13():
            open_tool(13)
            n = page.locator("#tool [data-phs]").count()
            need(n == 3, f"expected 3 phishing samples, got {n}")
            verdicts = []
            for i in range(n):
                page.click(f'#tool [data-phs="{i}"]')
                need(page.input_value("#pf").strip(), "sample did not fill the form")
                page.click('[data-act="run-phish"]')
                txt = tout()
                need(len(txt.strip()) > 10, f"sample {i}: empty result")
                verdicts.append(txt.splitlines()[0][:30])
            return " | ".join(verdicts)

        check("m1 detection rule test", t1)
        check("m2 SIEM log search", t2)
        check("m3 YARA scan", t3)
        check("m4 hunt", t4)
        check("m5 indicator enrichment", t5)
        check("m6 sandbox replay", t6)
        check("m7 forensic timeline", t7)
        for n in (8, 9, 10, 12):
            check(f"m{n} posture board", posture(n))
        check("m11 patch order move + reset", t11)
        check("m13 phishing (3 samples)", t13)

        def triage():
            page.goto(base + "#soc-queue")
            page.wait_for_selector("main .ui-row[data-open]", timeout=8000)
            row = page.locator("main .ui-row[data-open]").first
            k = row.get_attribute("data-open")
            row.click()
            page.wait_for_selector(".q-pane")
            page.click('.q-pane [data-setst="acknowledged"]')
            page.wait_for_timeout(200)
            stored = json.loads(page.evaluate(f"localStorage.getItem('{KEY}')"))
            need(stored["states"][k]["status"] == "acknowledged", "state not written to localStorage")
            need(set(stored) >= {"states", "activity", "vulnOrder"}, "store shape changed: " + ",".join(stored))
            page.reload()
            page.wait_for_selector("main .ui-row[data-open]", timeout=8000)
            need("cknowledged" in page.locator(f'main .ui-row[data-open="{k}"]').first.inner_text() or "Pris en charge" in page.locator(f'main .ui-row[data-open="{k}"]').first.inner_text(), "state did not survive reload")
            page.evaluate(f"localStorage.removeItem('{KEY}')")
            page.reload()
            page.wait_for_selector("main .ui-row[data-open]", timeout=8000)
            need("cknowledged" not in page.locator(f'main .ui-row[data-open="{k}"]').first.inner_text(), "state still set after clearing storage")
            return f"{k} acknowledged, kept, cleared"

        check("triage state persists (ops-console-v1)", triage)
        for name, fn in site_checks(page, base): check(name, fn)
        ctx.close()
        phone_checks(br, base)
        br.close()
    for name, ok, detail in results:
        print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))
    bad = [r for r in results if not r[1]]
    if errs:
        print("FAIL console errors:", errs[:5])
    print(f"{len(results) - len(bad)}/{len(results)} checks passed, {len(errs)} console errors")
    sys.exit(1 if bad or errs else 0)


if __name__ == "__main__":
    main()
