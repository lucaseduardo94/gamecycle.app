import pathlib, subprocess, unittest, os, shutil, threading, http.server, functools, time
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
class History(unittest.TestCase):
    def test_history_storage(self):
        subprocess.run(["node",str(ROOT/"tests/test_ark_history.mjs")],check=True,cwd=ROOT)
    def test_history_browser(self):
        exe=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium")
        if not exe or (exe=="/usr/bin/chromium" and not pathlib.Path("/usr/lib/chromium/chromium").is_file()):
            if os.environ.get("ARK_REQUIRE_BROWSER"):self.fail("Chromium missing")
            self.skipTest("Chromium unavailable")
        class Handler(http.server.SimpleHTTPRequestHandler):
            def log_message(self,*args):pass
        srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(ROOT)))
        thread=threading.Thread(target=srv.serve_forever,daemon=True);thread.start()
        now=int(time.time()*1000)
        payload=dict(version=1,state="ready",range="24h",peak=42,average=21,observed=2,expected=3,coverage=67,points=[dict(slot=now-14400000,players=0,capacity=100),dict(slot=now-7200000,players=None,capacity=None),dict(slot=now,players=42,capacity=100)],latest=dict(capturedAt=now,leaderboard=[dict(id="fixture",name="Fixture",players=42,capacity=100)]))
        try:
            with sync_playwright() as pw:
                b=pw.chromium.launch(executable_path=exe,args=["--no-sandbox"])
                for width in (320,390,768,1440):
                    p=b.new_page(viewport={"width":width,"height":900});errors=[]
                    p.on("pageerror",lambda e:errors.append(str(e)))
                    p.route("**/api/ark-history?*",lambda r:r.fulfill(json=payload))
                    p.goto(f"http://127.0.0.1:{srv.server_port}/ark-history.html?server=fixture")
                    p.locator("#history-data").wait_for();self.assertEqual(p.locator(".history-bar").count(),3);self.assertEqual(p.locator(".history-bar.unknown").count(),1);self.assertEqual(p.locator("#history-peak").inner_text(),"42")
                    p.locator("[name=range]").select_option("7d");p.locator("button[type=submit]").click();p.wait_for_url("**range=7d")
                    self.assertLessEqual(p.evaluate("document.documentElement.scrollWidth"),width)
                    p.unroute("**/api/ark-history?*");p.route("**/api/ark-history?*",lambda r:r.fulfill(status=503,json={"version":1,"state":"disabled"}))
                    p.reload();p.get_by_text("Collection awaiting authorization").wait_for();self.assertTrue(p.locator("#history-data").is_hidden());self.assertEqual(errors,[]);p.close()
                b.close()
        finally:srv.shutdown();srv.server_close();thread.join(timeout=3)
