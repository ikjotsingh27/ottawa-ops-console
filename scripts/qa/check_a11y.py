#!/usr/bin/env python3
"""Accessibility checks. See blueprint QA section.
Usage:
  python3 scripts/qa/check_a11y.py --overlays            drawer, info panel, search (desktop and phone): focus moves in, stays in, Escape closes, focus returns
  python3 scripts/qa/check_a11y.py [--views a,b] [--strict] [--lang en|fr]
                                                         per view: one h1, heading order, accessible names, lang, tabs with arrow keys
Serve the site first: python3 -m http.server 8765 -d site
Heading order problems are warnings (legacy views are rebuilt in Phase 4); --strict turns them into failures.
Exits non-zero on any failure.
"""
import argparse, json, sys
from datetime import datetime, timedelta
from playwright.sync_api import sync_playwright

BASE = "http://localhost:8765"
VIEWS = ["home", "ps-live", "ps-brief", "ps-police", "ps-fire", "ps-para", "ps-bylaw", "ps-place", "ps-sources", "about",
         "soc-overview", "soc-feed", "soc-queue"] + [f"soc-m{i}" for i in range(1, 14)]
results = []


def check(name, fn):
    try:
        detail = fn()
        results.append((name, True, detail or ""))
    except Exception as e:  # noqa: BLE001
        msg = str(e).strip().splitlines()[0][:220] if str(e).strip() else repr(e)
        results.append((name, False, msg))


def need(cond, msg):
    if not cond:
        raise AssertionError(msg)


def new_page(br, root, w, h):
    live = json.load(open("site/live.json"))
    fixed = datetime.fromisoformat(live["generatedAt"].replace("Z", "+00:00")) + timedelta(minutes=30)
    ctx = br.new_context(viewport={"width": w, "height": h})
    page = ctx.new_page()
    page.clock.set_fixed_time(fixed)
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    return ctx, page, errs


INSIDE = """(sel) => { const r = document.querySelector(sel); return !!r && r.contains(document.activeElement); }"""
ACTIVE = """() => { const a = document.activeElement; return a ? (a.tagName + (a.id ? '#' + a.id : '') + (a.className && typeof a.className === 'string' ? '.' + a.className.split(' ')[0] : '')) : 'none'; }"""


def tab_stays(page, sel, n=8):
    for i in range(n):
        page.keyboard.press("Tab")
        need(page.evaluate(INSIDE, sel), f"Tab {i + 1} left {sel}, focus is on {page.evaluate(ACTIVE)}")
    for i in range(n):
        page.keyboard.press("Shift+Tab")
        need(page.evaluate(INSIDE, sel), f"Shift+Tab {i + 1} left {sel}, focus is on {page.evaluate(ACTIVE)}")


def overlays(br, root):
    # ---------- drawer, desktop ----------
    ctx, page, errs = new_page(br, root, 1366, 860)
    page.goto(root + "#soc-queue")
    page.wait_for_selector("main .ui-row[data-open], main .it[data-open]", timeout=8000)

    def drawer_desktop():
        row = page.locator("main [data-open]").nth(2)
        k = row.get_attribute("data-open")
        row.focus()
        page.keyboard.press("Enter")
        page.wait_for_selector("#drawer.is-open")
        need(page.evaluate(INSIDE, "#pane"), "focus did not move into the drawer, it is on " + page.evaluate(ACTIVE))
        need(page.get_attribute("#pane", "role") == "dialog" and page.get_attribute("#pane", "aria-modal") == "true", "pane is not a modal dialog")
        need(page.evaluate("document.getElementById('page').inert"), "page behind the drawer is not inert")
        w = page.evaluate("document.getElementById('pane').getBoundingClientRect().width")
        need(w <= 721, f"drawer is {w}px wide, more than 720")
        tab_stays(page, "#pane", 14)
        # arrow keys on the drawer tabs
        page.focus("#dtab-ev")
        page.keyboard.press("ArrowRight")
        need(page.evaluate("document.activeElement.getAttribute('role')") == "tab", "ArrowRight in the drawer tabs did not land on a tab")
        page.keyboard.press("Escape")
        need(not page.evaluate("document.getElementById('drawer').classList.contains('is-open')"), "Escape did not close the drawer")
        need(page.evaluate("(k) => document.activeElement.getAttribute('data-open') === k", k), "focus did not return to the row that opened the drawer, it is on " + page.evaluate(ACTIVE))
        need(not page.evaluate("document.getElementById('page').inert"), "page is still inert after closing")
        return "focus in, trapped, Escape closes, focus returns to the row"
    check("drawer (1366)", drawer_desktop)

    def drawer_state_return():
        row = page.locator("main [data-open]").nth(1)
        k = row.get_attribute("data-open")
        row.click()
        page.wait_for_selector("#drawer.is-open")
        page.click('[data-setst="acknowledged"]')
        page.wait_for_timeout(250)
        need(page.evaluate("document.activeElement.dataset.setst") == "acknowledged", "focus was lost after setting the state, it is on " + page.evaluate(ACTIVE))
        page.keyboard.press("Escape")
        need(page.evaluate("(k) => document.activeElement.getAttribute('data-open') === k", k), "after a state change, focus did not return to the (re-rendered) row, it is on " + page.evaluate(ACTIVE))
        page.evaluate("localStorage.removeItem('ops-console-v1')")
        return "focus returns to the re-rendered row"
    check("drawer after a state change (1366)", drawer_state_return)

    # ---------- info panel, desktop (new .ui-info button and the legacy .ibtn) ----------
    page.goto(root + "#ps-police")
    page.wait_for_selector("main [data-info]", timeout=8000)

    def info_button(sel, label):
        def f():
            btn = page.locator(sel).first
            need(btn.count() == 1, "no such button on the page")
            btn.focus()
            btn.click()
            need(page.evaluate("document.getElementById('pop').classList.contains('is-open')"), "panel did not open")
            need(btn.get_attribute("aria-expanded") == "true", "aria-expanded is not true while open")
            need(page.evaluate(INSIDE, "#pop"), "focus did not move into the panel, it is on " + page.evaluate(ACTIVE))
            need(page.evaluate("getComputedStyle(document.getElementById('pop')).backdropFilter") in ("none", ""), "panel still has a blur")
            tab_stays(page, "#pop", 3)
            page.keyboard.press("Escape")
            need(not page.evaluate("document.getElementById('pop').classList.contains('is-open')"), "Escape did not close the panel")
            need(btn.get_attribute("aria-expanded") == "false", "aria-expanded not reset")
            need(page.evaluate("(l) => document.activeElement === document.querySelector(l)", sel), "focus did not return to the button, it is on " + page.evaluate(ACTIVE))
            return label
        return f
    check("info panel, .ui-info button (1366)", info_button("main .ui-info[data-info]", "opens, traps, Escape returns focus"))
    page.evaluate("""() => { const b = document.createElement('button'); b.className = 'ibtn'; b.dataset.info = 'ps-police'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'legacy'); document.querySelector('main').appendChild(b); }""")
    check("info panel, legacy .ibtn button (1366)", info_button("main .ibtn[data-info]", "legacy button handled too"))

    def info_anchor():
        btn = page.locator("main .ui-info[data-info]").first
        btn.click()
        b = btn.bounding_box()
        p = page.evaluate("(() => { const r = document.getElementById('pop').getBoundingClientRect(); return [r.top, r.left, r.width]; })()")
        need(abs(p[0] - (b["y"] + b["height"] + 8)) < 40 or p[0] < b["y"], f"panel is not beside its button (button y {b['y']}, panel top {p[0]})")
        page.keyboard.press("Escape")
        return "anchored to its button"
    check("info panel anchored to its button (1366)", info_anchor)

    # ---------- desktop search ----------
    def search_desktop():
        page.goto(root + "#home")
        page.wait_for_selector("main h1")
        page.keyboard.press("/")
        need(page.evaluate("document.activeElement.id") == "q", "'/' did not focus the search field")
        page.keyboard.type("ransom")
        page.wait_for_selector("#results.is-open [role=option]", timeout=3000)
        opts = page.locator("#results [role=option]")
        need(opts.count() >= 2, "too few results")
        need(page.locator("#results [role=group]").count() >= 1, "results are not grouped")
        for i in range(min(opts.count(), 6)):
            h = opts.nth(i).bounding_box()["height"]
            need(h >= 43.5, f"result row {i} is only {h}px tall")
        page.keyboard.press("ArrowDown")
        need(page.evaluate("document.getElementById('q').getAttribute('aria-activedescendant')") == page.evaluate("document.querySelector('#results [aria-selected=true]').id"), "aria-activedescendant does not follow the selection")
        page.keyboard.press("ArrowDown")
        need(page.locator("#results [aria-selected=true]").count() == 1, "arrow keys do not move one selection")
        page.keyboard.press("Escape")
        need(not page.evaluate("document.getElementById('results').classList.contains('is-open')"), "Escape did not close the results")
        need(page.evaluate("document.activeElement === document.body || document.activeElement.tagName"), "")
        return "'/' focuses, grouped results, 44px rows, arrows, Escape"
    check("search overlay (1366)", search_desktop)

    def search_pick_finding():
        page.goto(root + "#home")
        page.wait_for_selector("main h1")
        page.evaluate("document.getElementById('q').value = ''; document.activeElement.blur()")
        page.keyboard.press("/")
        page.keyboard.type("T1490")
        page.wait_for_selector("#results.is-open [role=option]", timeout=3000)
        page.keyboard.press("ArrowDown")
        page.keyboard.press("Enter")
        page.wait_for_selector("#drawer.is-open", timeout=3000)
        need(page.evaluate(INSIDE, "#pane"), "focus not in the drawer opened from search")
        page.keyboard.press("Escape")
        need(page.evaluate("document.activeElement.id") == "q", "after the drawer, focus did not return to the search field, it is on " + page.evaluate(ACTIVE))
        return "Enter opens the finding, Escape returns focus to the field"
    check("search to drawer (1366)", search_pick_finding)
    check("console errors, desktop overlays", lambda: need(not errs, "; ".join(errs[:3])) or "none")
    ctx.close()

    # ---------- phones ----------
    ctx, page, errs = new_page(br, root, 390, 844)
    page.goto(root + "#home")
    page.wait_for_selector("main h1")

    def search_phone():
        need(page.evaluate("document.getElementById('q').getClientRects().length") == 0, "desktop field is visible on a phone")
        page.click("#qbtn")
        page.wait_for_selector("#sheet.is-open")
        need(page.evaluate("document.activeElement.id") == "qs", "search sheet field is not focused, it is on " + page.evaluate(ACTIVE))
        box = page.evaluate("(() => { const r = document.getElementById('sheet').getBoundingClientRect(); return [r.width, r.height]; })()")
        need(box[0] >= 389 and box[1] >= 843, f"sheet is not full screen: {box}")
        page.keyboard.type("T1490")
        page.wait_for_selector("#results-s [role=option]", timeout=3000)
        tab_stays(page, "#sheet", 6)
        page.focus("#qs")
        page.keyboard.press("ArrowDown")
        need(page.locator("#results-s [aria-selected=true]").count() == 1, "arrow key did not select a result in the sheet")
        page.keyboard.press("Escape")
        need(not page.evaluate("document.getElementById('sheet').classList.contains('is-open')"), "Escape did not close the sheet")
        need(page.evaluate("document.activeElement.id") == "qbtn", "focus did not return to the search button, it is on " + page.evaluate(ACTIVE))
        # the Close button too
        page.click("#qbtn")
        page.click('#sheet [data-act="search-close"]')
        need(page.evaluate("document.activeElement.id") == "qbtn", "Close did not return focus to the search button")
        return "sheet is full screen, focus in and trapped, Escape and Close return focus"
    check("phone search sheet (390)", search_phone)

    def info_phone():
        page.goto(root + "#ps-police")
        page.wait_for_selector("main .ui-info[data-info]")
        btn = page.locator("main .ui-info[data-info]").first
        btn.click()
        r = page.evaluate("(() => { const r = document.getElementById('pop').getBoundingClientRect(); return [r.bottom, r.width, innerHeight]; })()")
        need(abs(r[0] - r[2]) < 2 and r[1] >= 389, f"info panel is not a bottom sheet: {r}")
        need(page.evaluate(INSIDE, "#pop"), "focus not in the info sheet")
        page.keyboard.press("Escape")
        need(page.evaluate("document.activeElement.classList.contains('ui-info')"), "focus did not return to the info button")
        return "bottom sheet, Escape returns focus"
    check("info panel as bottom sheet (390)", info_phone)

    def drawer_phone():
        page.goto(root + "#soc-queue")
        page.wait_for_selector("main [data-open]")
        row = page.locator("main [data-open]").first
        row.click()
        page.wait_for_selector("#drawer.is-open")
        r = page.evaluate("(() => { const r = document.getElementById('pane').getBoundingClientRect(); return [r.width, r.height, innerWidth, innerHeight]; })()")
        need(r[0] >= r[2] - 1 and r[1] >= r[3] - 1, f"drawer is not a full-screen sheet: {r}")
        tab_stays(page, "#pane", 10)
        page.keyboard.press("Escape")
        need(page.evaluate("document.activeElement.hasAttribute('data-open')"), "focus did not return to the row")
        return "full-screen sheet, trapped, focus returns"
    check("drawer as full-screen sheet (390)", drawer_phone)
    check("console errors, phone overlays", lambda: need(not errs, "; ".join(errs[:3])) or "none")
    ctx.close()


NAMES_JS = """() => {
  const bad = [];
  const vis = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const text = e => (e.textContent || '').replace(/\\s+/g, ' ').trim();
  const name = e => {
    const lb = e.getAttribute('aria-labelledby');
    if (lb) { const t = lb.split(/\\s+/).map(i => { const n = document.getElementById(i); return n ? text(n) : ''; }).join(' ').trim(); if (t) return t; }
    const al = (e.getAttribute('aria-label') || '').trim(); if (al) return al;
    if (e.labels && e.labels.length) { const t = [...e.labels].map(text).join(' ').trim(); if (t) return t; }
    if (e.tagName === 'INPUT' && ['button', 'submit', 'reset'].includes(e.type) && e.value) return e.value;
    const t = text(e); if (t) return t;
    const img = e.querySelector('img[alt]'); if (img && img.alt.trim()) return img.alt.trim();
    return (e.getAttribute('title') || '').trim();
  };
  for (const e of document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=option]')) {
    if (!vis(e) || e.closest('[inert]') && false) continue;
    if (!name(e)) bad.push(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''));
  }
  const imgs = [...document.querySelectorAll('[role=img]')].filter(e => vis(e) && !(e.getAttribute('aria-label') || '').trim() && !e.getAttribute('aria-labelledby')).map(e => 'role=img ' + (e.className || e.tagName));
  const heads = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(vis).map(h => +h.tagName[1]);
  return {unnamed: bad, imgs, heads, h1: document.querySelectorAll('h1').length, lang: document.documentElement.lang, tabindexOk: !!document.querySelector('h1[tabindex="-1"]')};
}"""


def per_view(br, root, views, strict, lang):
    ctx, page, errs = new_page(br, root, 1366, 860)
    warns = []
    for v in views:
        page.goto(root + "#" + v)
        page.wait_for_timeout(500)
        r = page.evaluate(NAMES_JS)

        def f(r=r, v=v):
            need(r["lang"], "html has no lang attribute")
            need(r["h1"] == 1, f"{r['h1']} h1 elements")
            need(r["tabindexOk"], "h1 has no tabindex=-1")
            need(not r["unnamed"], "controls without a name: " + ", ".join(r["unnamed"][:6]))
            need(not r["imgs"], "role=img without a label: " + ", ".join(r["imgs"][:4]))
            heads = r["heads"]
            skips = [f"h{a}->h{b}" for a, b in zip(heads, heads[1:]) if b > a + 1]
            if heads and heads[0] != 1:
                skips.insert(0, f"first heading is h{heads[0]}")
            if skips:
                msg = "heading order: " + ", ".join(skips[:4])
                if strict:
                    raise AssertionError(msg)
                warns.append(f"{v}: {msg}")
            return ""
        check(f"{v}: h1, names, lang", f)

        def tabs(v=v):
            lists = page.locator("main [role=tablist]")
            n = lists.count()
            if not n:
                return "no tabs"
            for i in range(n):
                tl = lists.nth(i)
                tabs_ = tl.locator("[role=tab]")
                if tabs_.count() < 2:
                    continue
                tabs_.first.focus()
                page.keyboard.press("ArrowRight")
                need(page.evaluate("document.activeElement.getAttribute('role')") == "tab", "ArrowRight does not stay on a tab")
                need(page.evaluate("document.activeElement.getAttribute('aria-selected')") == "true", "ArrowRight did not select the next tab")
                page.keyboard.press("End")
                need(page.evaluate("document.activeElement.getAttribute('aria-selected')") == "true", "End did not select the last tab")
                page.keyboard.press("Home")
                need(page.evaluate("document.activeElement.getAttribute('aria-selected')") == "true", "Home did not select the first tab")
            return f"{n} tab list(s)"
        check(f"{v}: tabs with arrow keys", tabs)
    check("console errors", lambda: need(not errs, "; ".join(errs[:3])) or "none")
    ctx.close()
    return warns


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--overlays", action="store_true")
    ap.add_argument("--views")
    ap.add_argument("--strict", action="store_true")
    ap.add_argument("--lang", default="en")
    a = ap.parse_args()
    root = BASE + ("/fr/" if a.lang == "fr" else "/")
    warns = []
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        if a.overlays:
            overlays(br, root)
        else:
            warns = per_view(br, root, a.views.split(",") if a.views else VIEWS, a.strict, a.lang)
        br.close()
    for name, ok, detail in results:
        print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))
    for w in warns:
        print("WARN", w)
    bad = [r for r in results if not r[1]]
    print(f"{len(results) - len(bad)}/{len(results)} checks passed, {len(warns)} warnings")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
