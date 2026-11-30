#!/usr/bin/env python3
"""SitFit end-to-end verification + screenshots (Playwright, Chromium stock).

Usage: PYTHONPATH=~/.local/lib/python3.12/site-packages python3 verify-shots.py [base_url]
Checks: 0 console errors, catalog renders 12 garments, full try-on flow in mock
mode (demo photo + consent + garment -> DEMO-labelled result + fit report),
wardrobe save, mobile viewport. Screenshots land in shots/.
"""
import json
import os
import sys
import time
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3000"
OUT = Path(__file__).parent / "shots"
OUT.mkdir(exist_ok=True)


def proxy_kwargs():
    """Chromium in this VM only reaches the internet via the egress proxy,
    which needs auth Chromium cannot do reliably — so go through the local
    no-auth forward proxy (tools/local-proxy.py, 127.0.0.1:18080)."""
    if BASE.startswith("https://"):
        return {"proxy": {"server": "http://127.0.0.1:18080"}}
    return {}

results = {"base": BASE, "checks": {}, "errors": [], "failed_requests": []}


def check(name, ok, detail=""):
    results["checks"][name] = {"ok": bool(ok), "detail": detail}
    print(f"{'PASS' if ok else 'FAIL'}  {name}  {detail}")


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--allow-file-access-from-files"], **proxy_kwargs())
        # ---- desktop ----
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.on("console", lambda m: results["errors"].append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: results["errors"].append(str(e)))
        page.on("requestfailed", lambda r: results["failed_requests"].append(r.url))
        page.goto(BASE, wait_until="networkidle")
        page.wait_for_timeout(1200)

        check("mode badge shows DEMO", "DEMO MODE" in page.inner_text("#modeBadge"))
        n_cards = page.locator("#garmentGrid .garment-card").count()
        check("studio garment grid = 12", n_cards == 12, f"got {n_cards}")
        n_cat = page.locator("#catalogGrid .card").count()
        check("catalog grid = 12", n_cat == 12, f"got {n_cat}")
        n_shop = page.locator("#shopGrid .card").count()
        check("shop grid = 12", n_shop == 12, f"got {n_shop}")
        page.screenshot(path=str(OUT / "01-home-desktop.png"))

        # filter check
        page.click('[data-filter="magnetic-closures"]')
        page.wait_for_timeout(400)
        n_f = page.locator("#garmentGrid .garment-card").count()
        check("filter magnetic-closures", n_f == 5, f"got {n_f} (expect 5: g02,g06,g07,g10,g11)")
        page.click('[data-filter="all"]')
        page.wait_for_timeout(300)

        # ---- try-on flow (mock) ----
        page.click("#useDemoBtn")
        page.wait_for_timeout(600)
        check("demo photo preview visible", page.is_visible("#personPreview"))
        page.check("#consentBox")
        page.click("#garmentGrid .garment-card >> nth=5")  # g06 Push-Friendly Blazer
        page.wait_for_timeout(300)
        check("try button enabled", page.is_enabled("#tryOnBtn"), page.inner_text("#tryOnBtn"))
        page.screenshot(path=str(OUT / "02-studio-ready-desktop.png"))
        page.click("#tryOnBtn")
        page.wait_for_selector("#result:not([hidden])", timeout=30000)
        badge = page.inner_text("#resultBadge")
        check("result badge is DEMO-labelled", "DEMO" in badge and "MOCK" in badge, badge)
        check("fit report has 4 checks", page.locator("#fitList li").count() == 4)
        check("fit score shown", "of 4 checks green" in page.inner_text("#fitScore"))
        page.wait_for_timeout(500)
        page.screenshot(path=str(OUT / "03-result-desktop.png"))
        # compare slider
        page.fill("#compareSlider", "80")
        page.wait_for_timeout(300)
        # save to wardrobe
        page.click("#saveLookBtn")
        page.wait_for_timeout(800)
        check("wardrobe has 1 look", page.locator("#wardrobeGrid .card").count() == 1)
        page.locator("#wardrobe").scroll_into_view_if_needed()
        page.wait_for_timeout(400)
        page.screenshot(path=str(OUT / "04-wardrobe-desktop.png"))
        # catalog section shot
        page.locator("#catalog").scroll_into_view_if_needed()
        page.wait_for_timeout(400)
        page.screenshot(path=str(OUT / "05-catalog-desktop.png"))
        page.close()

        # ---- mobile ----
        mob = browser.new_page(viewport={"width": 390, "height": 844})
        mob.on("console", lambda m: results["errors"].append("[mobile] " + m.text) if m.type == "error" else None)
        mob.on("pageerror", lambda e: results["errors"].append("[mobile] " + str(e)))
        mob.goto(BASE, wait_until="networkidle")
        mob.wait_for_timeout(1000)
        mob.screenshot(path=str(OUT / "06-home-mobile.png"))
        mob.close()
        browser.close()

    check("zero console errors", len(results["errors"]) == 0, "; ".join(results["errors"][:5]))
    check("zero failed requests", len(results["failed_requests"]) == 0, "; ".join(results["failed_requests"][:5]))
    (OUT.parent / "verification-run.json").write_text(json.dumps(results, indent=2))
    failed = [k for k, v in results["checks"].items() if not v["ok"]]
    print(f"\n{len(results['checks']) - len(failed)}/{len(results['checks'])} checks passed.")
    if failed:
        print("FAILED:", ", ".join(failed))
        sys.exit(1)


if __name__ == "__main__":
    main()
