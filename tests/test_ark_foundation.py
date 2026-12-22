"""Run with python tests/test_ark_foundation.py; optional deps jsonschema, playwright, Chromium."""
import functools
import http.server
import json
import os
import pathlib
import shutil
import threading
import unittest
from urllib.request import urlopen
from html.parser import HTMLParser
from urllib.parse import urlsplit
from jsonschema import Draft202012Validator, FormatChecker
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
PAGES = ("ark.html", "ark-bosses.html", "ark-leveling.html", "ark-servers.html", "ark-resources.html")

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.targets = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ("href", "src"):
            if key in attrs:
                self.targets.append(attrs[key])

class Foundation(unittest.TestCase):
    def test_local_links(self):
        for p in (*PAGES, "index.html", "6594.html", "world-of-verda.html"):
            parser = Links()
            parser.feed((ROOT/p).read_text())
            for url in parser.targets:
                u = urlsplit(url)
                if not u.scheme and not u.netloc and u.path:
                    self.assertTrue((ROOT/p).parent.joinpath(u.path).is_file(), (p,url))

    def test_no_legacy_tracker(self):
        for p in (*PAGES, "index.html", "6594.html"):
            html = (ROOT/p).read_text().lower()
            self.assertNotIn("shield tracker", html)
            self.assertNotIn("shield schedule", html)
        self.assertIn("url=ark-servers.html", (ROOT/"6594.html").read_text())

    def test_catalog_schema(self):
        folder = ROOT/"data/ark"
        schema = json.loads((folder/"catalog.schema.v1.json").read_text())
        Draft202012Validator.check_schema(schema)
        v = Draft202012Validator(schema, format_checker=FormatChecker())
        for catalog in ("bosses", "resources"):
            doc = json.loads((folder/f"{catalog}.v1.json").read_text())
            self.assertEqual(doc["catalog"], catalog)
            self.assertTrue(v.is_valid(doc), list(v.iter_errors(doc)))
            self.assertEqual(len({r["id"] for r in doc["records"]}), len(doc["records"]))
        source = dict(url="https://example.org/source", author="Test", accessedAt="2026-12-22", method="independent-test", rightsHolder="Test", license="test", commercialUse="pending")
        record = dict(id="synthetic-fixture", name="Synthetic fixture", map="Fixture", gameVersion="fixture", reviewStatus="verified", lastReviewed="2026-12-22", sources=[source], type="boss", difficulties=[dict(name="Alpha", ascensionLevels=15, tributes=[dict(item="Fixture",quantity=2)])])
        doc = dict(schemaVersion=1,game="ARK: Survival Ascended",catalog="bosses",records=[record])
        self.assertTrue(v.is_valid(doc), list(v.iter_errors(doc)))
        record["sources"] = []
        self.assertFalse(v.is_valid(doc))
        record.update(sources=[source],type="resource",category="material",coordinates=[dict(lat=101,lon=20,coordinateSystem="fixture")])
        del record["difficulties"]
        doc["catalog"] = "resources"
        self.assertFalse(v.is_valid(doc))
        record["coordinates"][0]["lat"] = 40
        self.assertTrue(v.is_valid(doc), list(v.iter_errors(doc)))

    def test_http_and_navigation(self):
        class Handler(http.server.SimpleHTTPRequestHandler):
            def log_message(self,*args): pass
        server = http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(ROOT)))
        thread = threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        try:
            base=f"http://127.0.0.1:{server.server_port}/"
            for name in (*PAGES, *[p.name for p in ROOT.glob("ark-map-*.html")], *[str(p.relative_to(ROOT)) for p in (ROOT/"data/ark/encounters").glob("*.json")], *[p.name for p in ROOT.glob("ark-boss-*.html")], "ark-bosses.js","ark-prep.js","ark-leveling.js","data/ark/leveling.v1.json","index.html","6594.html","world-of-verda.html","ark-companion.css","gamecycle.css","landing.css","data/ark/bosses.v1.json","data/ark/resources.v1.json"):
                with urlopen(base+name,timeout=5) as res:
                    self.assertEqual(res.status,200)
                    self.assertTrue(res.read())
            for page in PAGES:
                html=(ROOT/page).read_text()
                self.assertEqual(html.count('aria-current="page"'),1)
                self.assertIn(f'href="{page}" aria-current="page"',html)
                self.assertIn('name="viewport"',html)
                for target in PAGES:
                    self.assertIn(f'href="{target}"',html)
            css=(ROOT/"ark-companion.css").read_text()
            self.assertIn("@media(max-width:760px)",css)
            self.assertIn("grid-template-columns:1fr",css)
            self.assertIn("flex-wrap:wrap",css)
            self.assertIn("prefers-reduced-motion",css)
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=3)

    def test_browser(self):
        executable = os.environ.get("CHROMIUM_PATH") or shutil.which("chromium")
        # A system wrapper may exist even when its executable is absent.
        unavailable = not executable or (executable == "/usr/bin/chromium" and not pathlib.Path("/usr/lib/chromium/chromium").is_file())
        if unavailable and not os.environ.get("ARK_REQUIRE_BROWSER"):
            self.skipTest("Chromium executable unavailable; run on a browser-capable host with ARK_REQUIRE_BROWSER=1")
        class Handler(http.server.SimpleHTTPRequestHandler):
            def log_message(self,*args): pass
        handler = functools.partial(Handler,directory=str(ROOT))
        server = http.server.ThreadingHTTPServer(("127.0.0.1",0),handler)
        thread = threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        base = f"http://127.0.0.1:{server.server_port}"
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=executable,args=["--no-sandbox"])
                for width in (320,390,768,1440):
                    page = browser.new_page(viewport={"width":width,"height":900})
                    errors = []
                    page.on("pageerror", lambda error: errors.append(str(error)))
                    page.route("**/api/verda**",lambda route:route.fulfill(status=503,body="Unavailable (local test)"))
                    page.goto(base+"/index.html")
                    self.assertIn("Your games. Your progress. One place.",page.locator("h1").inner_text())
                    self.assertTrue(page.locator("a[href='world-of-verda.html']").first.is_visible())
                    page.locator("a[href='ark.html']").click()
                    for module in PAGES[1:]:
                        page.locator(f".ark-nav a[href='{module}']").click()
                        self.assertTrue(page.locator("h1").is_visible())
                        self.assertTrue(page.locator(".availability").is_visible())
                        self.assertEqual(page.locator(".ark-nav [aria-current=page]").get_attribute("href"),module)
                        self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"),width, (module,width))
                    page.locator(".ark-nav a[href='ark-leveling.html']").click()
                    page.locator("[data-level-action='all']").click()
                    self.assertEqual(page.locator("[data-level='current']").inner_text(),"260")
                    page.reload()
                    self.assertEqual(page.locator("[data-level='current']").inner_text(),"260")
                    page.locator("[data-level-action='reset']").click()
                    self.assertEqual(page.locator("[data-level='current']").inner_text(),"105")
                    page.locator("[data-asc='abyssalus']").select_option("15")
                    page.locator("[data-asc='shallocis']").select_option("5")
                    self.assertEqual(page.locator("[data-level='current']").inner_text(),"110")
                    self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"),width)
                    page.locator(".ark-nav a[href='ark-bosses.html']").click()
                    requests=[]
                    page.on("request",lambda req: requests.append(req.url) if "/data/ark/encounters/" in req.url else None)
                    self.assertEqual(page.locator(".map-card").count(),11)
                    self.assertEqual(page.locator("details[data-boss]").count(),0)
                    page.locator(".map-card[href='ark-map-the-island.html']").click()
                    self.assertEqual(page.locator("details[data-boss]").count(),4)
                    self.assertEqual(requests,[])
                    page.locator("[name=search]").fill("broodmother")
                    self.assertEqual(page.locator("details[data-boss]:visible").count(),1)
                    page.locator("[name=difficulty]").select_option("Other")
                    self.assertTrue(page.locator("#no-bosses").is_visible())
                    page.locator("button[type=reset]").click()
                    self.assertEqual(page.locator("details[data-boss]:visible").count(),4)
                    dragon=page.locator("details[data-boss='Dragon']")
                    dragon.locator("summary").first.click()
                    dragon.locator("[data-tier='Alpha']").click()
                    self.assertTrue(dragon.locator("[data-tier-content]").is_visible())
                    self.assertEqual(len(requests),1)
                    dragon.locator("[data-prep-groups]").fill("3")
                    dragon.locator("[data-prep-groups]").press("Tab")
                    self.assertIn("45",dragon.locator(".prep-items li").filter(has_text="Tyrannosaurus Arm").inner_text())
                    dragon.locator("[data-prep-item]").first.check()
                    self.assertIn("1 /",dragon.locator("[data-prep-progress]").inner_text())
                    dragon.locator("[data-tier='Gamma']").click()
                    self.assertEqual(dragon.locator("[data-prep-groups]").input_value(),"1")
                    dragon.locator("[data-tier='Alpha']").click()
                    self.assertEqual(dragon.locator("[data-prep-groups]").input_value(),"3")
                    self.assertTrue(dragon.locator("[data-prep-item]").first.is_checked())
                    self.assertEqual(dragon.locator("[data-tier='Alpha']").get_attribute("aria-pressed"),"true")
                    self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"),width)
                    dragon.locator("summary").first.click()
                    self.assertIsNone(dragon.get_attribute("open"))
                    dragon.locator("summary").first.click()
                    dragon.locator("[data-tier='Gamma']").wait_for(state="visible")
                    self.assertEqual(len(requests),1)
                    page.locator("details[data-boss='Overseer'] summary").first.click()
                    page.locator("details[data-boss='Overseer'] [data-tier='Alpha']").wait_for(state="visible")
                    self.assertIsNone(dragon.get_attribute("open"))
                    page.locator(".crumb").click()
                    self.assertEqual(page.locator(".map-card").count(),11)
                    page.locator(".ark-nav a[href='ark.html']").click()
                    self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"),width)
                    self.assertEqual(page.locator(".module-card").count(),4)
                    if os.environ.get("ARK_SCREENSHOT_DIR") and width in (390,1440):
                        dst=pathlib.Path(os.environ["ARK_SCREENSHOT_DIR"])
                        dst.mkdir(parents=True,exist_ok=True)
                        page.screenshot(path=str(dst/f"ark-{width}.png"),full_page=True)
                    page.goto(base+"/6594.html")
                    page.wait_for_url("**/ark-servers.html")
                    page.goto(base+"/world-of-verda.html")
                    self.assertTrue(page.locator("main").is_visible())
                    self.assertEqual(errors,[], (width,errors))
                    page.close()
                browser.close()
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=3)

if __name__ == "__main__":
    unittest.main(verbosity=2)
