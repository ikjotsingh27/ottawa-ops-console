#!/usr/bin/env python3
"""i18n checks. --missing: en and fr dictionaries have the same keys and placeholders.
--hardcoded: find visible English text in view, tool and shell code that is not inside t().
--untranslated: walk every /fr/ view and flag visible English (needs the server on 8765)."""
import argparse, json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
JS = ROOT / "site/assets/js"
SCAN = ["views", "tools", "shell.js", "drawer.js", "info.js", "search.js", "app.js", "live.js", "router.js", "ui.js", "format.js"]
ALLOW = re.compile(r"^(UTC|CVE|IOC|YARA|SIEM|MITRE|ATT&CK|Sysmon|KEV|OPS|SOC|EN|GitHub|CISA|CBSA|ECCC|CTAS|CSI)$")

def dicts():
    out = subprocess.run(["node", "--input-type=module", "-e",
        f"import en from '{JS}/i18n/en.js'; import fr from '{JS}/i18n/fr.js'; console.log(JSON.stringify({{en,fr}}))"],
        capture_output=True, text=True, check=True).stdout
    return json.loads(out)

def missing():
    d = dicts(); en, fr = d["en"], d["fr"]; bad = 0
    ph = lambda s: sorted(re.findall(r"\{(\w+)\}", s))
    for k in en:
        if k not in fr: print("MISSING fr:", k); bad += 1
        elif ph(en[k]) != ph(fr[k]): print("PLACEHOLDERS differ:", k, ph(en[k]), ph(fr[k])); bad += 1
    for k in fr:
        if k not in en and not k.startswith("cat."): print("EXTRA fr:", k); bad += 1
    print(f"{bad} problems, {len(en)} en keys, {len(fr)} fr keys")
    return bad

TEXT = re.compile(r">([^<>`{}$]*[A-Za-z]{3,}[^<>`{}$]*)<")
ATTR = re.compile(r"""(?:placeholder|aria-label|title|alt)=\\?["']([^"'$<>{}]*[A-Za-z]{3,}[^"'$<>{}]*)["']""")
TAIL = re.compile(r">([A-Z][a-z]+(?: [A-Za-z,.'-]+){0,8}[.:]?)\$\{")
def hardcoded():
    files = []
    for s in SCAN:
        p = JS / s
        files += sorted(p.glob("*.js")) if p.is_dir() else [p]
    bad = 0
    for f in files:
        for n, line in enumerate(f.read_text().splitlines(), 1):
            if line.lstrip().startswith(("/*", "//", "*")) or "import " in line[:8]: continue
            if re.search(r'subject:"|bytes|README_RESTORE|\.replace\(|reduce\(|hard&&|String\(s', line) and f.name in ("phishing.js","yara.js","ui.js"): continue
            hits = [m.group(1).strip() for m in TEXT.finditer(line)] + [m.group(1).strip() for m in ATTR.finditer(line)] + [m.group(1).strip() for m in TAIL.finditer(line)]
            for h in hits:
                if not h or ALLOW.match(h) or re.fullmatch(r"[\W\d_]+", h): continue
                if re.search(r"\bt\(|\$\{|\w\(|\w\.\w+[-,)?]", h): continue
                print(f"{f.relative_to(ROOT)}:{n}: {h[:70]}"); bad += 1
    print(f"{bad} hard-coded strings")
    return bad

def untranslated():
    from playwright.sync_api import sync_playwright
    d = dicts()
    fr_vals = set(d["fr"].values())
    en_vals = {v for v in d["en"].values() if len(v) > 12 and "{" not in v and v not in fr_vals and not re.match(r"^[\w.-]+\.(ca|com|gc\.ca)$", v)}
    routes = json.loads(subprocess.run(["node", "--input-type=module", "-e",
        f"import {{ROUTES}} from '{JS}/routes.js'; console.log(JSON.stringify(ROUTES))"], capture_output=True, text=True).stdout or "[]")
    bad = 0
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page()
        for r in routes:
            pg.goto(f"http://localhost:8765/fr/#{r}"); pg.wait_for_timeout(400)
            texts = pg.evaluate("""() => { const out=[]; const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
              while(w.nextNode()){const n=w.currentNode,t=n.textContent.trim(); if(t.length<12) continue;
                if(n.parentElement.closest('[lang="en"],script,style,[hidden]')) continue; out.push(t);} return out }""")
            for t in texts:
                if t in en_vals: print(f"/fr/#{r}: {t[:80]}"); bad += 1
        b.close()
    print(f"{bad} untranslated strings")
    return bad

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    for f in ("missing", "hardcoded", "untranslated"): ap.add_argument("--" + f, action="store_true")
    a = ap.parse_args()
    if not (a.missing or a.hardcoded or a.untranslated): a.missing = a.hardcoded = True
    bad = (missing() if a.missing else 0) + (hardcoded() if a.hardcoded else 0) + (untranslated() if a.untranslated else 0)
    sys.exit(1 if bad else 0)
