import os, pathlib, unittest, shutil, threading, functools, http.server, json
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
class WeeklyHome(unittest.TestCase):
    def test_home_and_overview(self):
        exe=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium")
        if not exe or (exe=="/usr/bin/chromium" and not pathlib.Path("/usr/lib/chromium/chromium").is_file()):
            self.skipTest("Chromium unavailable")
        class Handler(http.server.SimpleHTTPRequestHandler):
            def log_message(self,*args): pass
        server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(ROOT)))
        threading.Thread(target=server.serve_forever,daemon=True).start()
        data=dict(version=1,number=537,title="Community Crunch 537: Test edition",publishedAt=1798254000000,checkedAt=1798254000000,url="https://store.steampowered.com/news/app/2399830",highlights=["Winter Wonderland event coverage."],kind="automatic",automationConfigured=True)
        try:
            with sync_playwright() as p:
                browser=p.chromium.launch(executable_path=exe,args=["--no-sandbox","--disable-gpu"])
                for width in (320,390,768,1440):
                    page=browser.new_page(viewport={"width":width,"height":900},reduced_motion="reduce")
                    errors=[];page.on("pageerror",lambda e: errors.append(str(e)))
                    page.route("**/api/ark-news",lambda r:r.fulfill(json=data))
                    page.route("**/api/verda*",lambda r:r.fulfill(status=503,json={}))
                    # Test interface independently of third-party image latency.
                    page.route("https://**/*",lambda r:r.abort())
                    page.goto(f"http://127.0.0.1:{server.server_port}/index.html",wait_until="domcontentloaded")
                    self.assertGreater(page.locator("#verda").bounding_box()["y"],page.locator("#games").bounding_box()["y"])
                    self.assertTrue(page.locator("#weekly-verda").is_visible())
                    self.assertTrue(page.locator("#weekly-ark").is_hidden())
                    page.locator('[data-story="1"]').click()
                    page.get_by_text("Community Crunch 537",exact=True).wait_for()
                    self.assertTrue(page.locator("#weekly-verda").is_hidden())
                    self.assertEqual(page.locator("#ark-news-highlights li").count(),1)
                    page.locator("#weekly-prev").click()
                    self.assertTrue(page.locator("#weekly-verda").is_visible())
                    self.assertEqual(page.locator("#weekly-pause").inner_text(),"Play")
                    self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"),width)
                    page.locator('a[href="ark.html"]').first.click()
                    self.assertEqual(page.locator(".overview-grid .module-card").count(),4)
                    self.assertTrue(all(page.locator(".module-card").nth(i).evaluate("(e)=>getComputedStyle(e,'::before').backgroundImage.includes('url(')") for i in range(4)))
                    self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"),width)
                    self.assertEqual(errors,[])
                    page.close()
                page=browser.new_page(viewport={"width":1440,"height":900},reduced_motion="no-preference")
                page.clock.install()
                page.route("**/api/ark-news",lambda r:r.fulfill(json=data))
                page.route("**/api/verda*",lambda r:r.fulfill(status=503,json={}))
                page.route("https://**/*",lambda r:r.abort())
                page.goto(f"http://127.0.0.1:{server.server_port}/index.html",wait_until="domcontentloaded")
                self.assertTrue(page.locator("#weekly-verda").is_visible())
                page.clock.fast_forward(12500)
                self.assertTrue(page.locator("#weekly-ark").is_visible())
                page.locator("#weekly-pause").click()
                page.clock.fast_forward(25000)
                self.assertTrue(page.locator("#weekly-ark").is_visible())
                page.close()
                browser.close()
        finally:server.shutdown();server.server_close()
