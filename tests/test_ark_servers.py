import os, json, subprocess, unittest, pathlib, functools, http.server, threading, time, shutil
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]

class Servers(unittest.TestCase):
    def test_server_logic(self):
        subprocess.run(["node",str(ROOT/"tests/test_ark_servers.mjs")],check=True,cwd=ROOT)

    def test_browser_directory(self):
        exe=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium")
        if not exe or (exe=="/usr/bin/chromium" and not pathlib.Path("/usr/lib/chromium/chromium").is_file()):
            if os.environ.get("ARK_REQUIRE_BROWSER"):self.fail("Chromium missing")
            self.skipTest("Chromium unavailable")
        class Handler(http.server.SimpleHTTPRequestHandler):
            def log_message(self,*args):pass
        srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(ROOT)))
        thread=threading.Thread(target=srv.serve_forever,daemon=True);thread.start()
        base=f"http://127.0.0.1:{srv.server_port}"
        now=int(time.time()*1000)
        rows=[dict(id=f"fixture-{i}",name=f"TEST-EU-PVE-Fixture{i}",map="The Island" if i!=29 else "Dragontopia",region="EU",mode="PvE",sessionMode="PvE",players=i,capacity=70,ping=40,updatedAt=now) for i in range(30)]
        payload=dict(version=1,state="fresh",fetchedAt=now,excluded=0,servers=rows)
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=exe,args=["--no-sandbox"])
                for width in (320,390,768,1440):
                    page=browser.new_page(viewport={"width":width,"height":900});errors=[];req=[]
                    page.on("pageerror",lambda e:errors.append(str(e)))
                    def respond(route):
                        req.append(1);route.fulfill(status=200,json=payload)
                    page.route("**/api/ark-servers",respond)
                    page.goto(base+"/ark-servers.html")
                    page.locator(".server-row").first.wait_for()
                    self.assertEqual(page.locator(".server-row").count(),25)
                    page.locator("#server-next").click();self.assertEqual(page.locator(".server-row").count(),5)
                    page.locator("[name=map]").select_option("Dragontopia");self.assertEqual(page.locator(".server-row").count(),1)
                    page.locator(".server-fav").click()
                    self.assertEqual(page.locator(".server-fav").get_attribute("aria-pressed"),"true")
                    page.locator("button[type=reset]").click();page.locator("[name=favorites]").check()
                    self.assertEqual(page.locator(".server-row").count(),1)
                    self.assertEqual(len(req),1)
                    page.reload();page.locator(".server-row").first.wait_for();page.locator("[name=favorites]").check()
                    self.assertEqual(page.locator(".server-row").count(),1)
                    self.assertEqual(page.locator(".server-fav").get_attribute("aria-pressed"),"true")
                    page.locator("[name=search]").fill("nothing");self.assertEqual(page.locator(".server-row").count(),0)
                    self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"),width)
                    page.unroute("**/api/ark-servers",respond)
                    page.route("**/api/ark-servers",lambda route:route.fulfill(status=503,json={"version":1,"state":"disabled"}))
                    page.reload();page.get_by_text("Live directory awaiting authorization").wait_for()
                    self.assertTrue(page.locator("#server-results").is_hidden())
                    self.assertEqual(errors,[])
                    page.close()
                browser.close()
        finally:srv.shutdown();srv.server_close();thread.join(timeout=3)
