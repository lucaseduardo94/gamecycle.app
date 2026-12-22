import json, os, pathlib, threading, functools, http.server, unittest, subprocess
from playwright.sync_api import sync_playwright
from test_ark_foundation import ROOT
class Resources(unittest.TestCase):
    def test_catalog_and_logic(self):
        doc=json.loads((ROOT/'data/ark/resources.v1.json').read_text())
        rs=doc['records'];self.assertEqual(len(rs),10)
        self.assertEqual({r['map'] for r in rs},{'The Island'})
        self.assertEqual(sum(len(r['coordinates']) for r in rs),9)
        bosses={r['id']:r for r in json.loads((ROOT/'data/ark/bosses.v1.json').read_text())['records']}
        for r in rs:
            self.assertGreaterEqual(len(r['sources']),2)
            for b in r['relatedBosses']:
                self.assertTrue(any(x['item']==r['name'] for d in bosses[b]['difficulties'] for x in d.get('artifacts',[])))
            if r['reviewStatus']!='verified':self.assertEqual(r['coordinates'],[])
        subprocess.run(['node','-e',"""
const assert=require('node:assert/strict');
const {points,matches,readState,writeState,safeUrl}=require('./ark-resources.js');
const c=require('./data/ark/resources.v1.json').records;
const metal=c.find(r=>r.id==='island-hunter');assert.equal(points(metal).length,1);
assert.equal(points({...metal,reviewStatus:'needs-review'}).length,0);
assert.equal(points({...metal,coordinates:[{lat:1,lon:101}]}).length,0);
assert.equal(matches(metal,'The Island','','HUNTER',false,{}),true);
assert.equal(matches(metal,'Aberration','','hunter',false,{}),false);
assert.equal(matches(metal,'The Island','','hunter',true,{}),undefined);
const storage={getItem:()=>'{bad'};assert.deepEqual(readState(storage),{});
assert.equal(writeState({setItem(){throw Error()}},{}),false);assert.equal(safeUrl('javascript:alert(1)'),null);
"""],cwd=ROOT,check=True)
    def test_resource_browser(self):
        exe=os.environ.get('CHROMIUM_PATH','/tmp/chromium')
        if not pathlib.Path(exe).is_file():
            if os.environ.get('ARK_REQUIRE_BROWSER'):self.fail('Chromium unavailable')
            self.skipTest('Chromium unavailable')
        class Handler(http.server.SimpleHTTPRequestHandler):
            def log_message(self,*args):pass
        server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
        thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        base=f'http://127.0.0.1:{server.server_port}/'
        try:
            with sync_playwright() as pw:
                b=pw.chromium.launch(executable_path=exe,args=['--no-sandbox'])
                for width in (320,390,768,1440):
                    p=b.new_page(viewport={'width':width,'height':900});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
                    p.goto(base+'ark-resources.html');p.locator('#resource-view').wait_for()
                    self.assertEqual(p.locator('.resource-marker').count(),0)
                    self.assertFalse(p.locator('#resource-map').is_visible())
                    self.assertIn('cynickalsoftware.com',p.locator('#artifact-external').get_attribute('href'))
                    p.locator('.map-local summary').click()
                    # A generated, non-game image is a test fixture only.
                    p.locator('#artifact-image').set_input_files({'name':'fixture.png','mimeType':'image/png','buffer':__import__('base64').b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+xN2kAAAAASUVORK5CYII=')})
                    p.locator('.resource-marker').first.wait_for()
                    self.assertEqual(p.locator('.resource-marker').count(),9)
                    marker=p.locator('.resource-marker').first
                    self.assertEqual(marker.evaluate('e=>e.style.left'),'54.2%');self.assertEqual(marker.evaluate('e=>e.style.top'),'85.3%')
                    self.assertLessEqual(p.evaluate('document.documentElement.scrollWidth'),width)
                    p.locator('[name=resource]').select_option('island-hunter');self.assertEqual(p.locator('.resource-marker').count(),1)
                    p.locator('[data-action=saved]').click();p.locator('[data-action=collected]').click()
                    p.reload();p.locator('[name=resource]').wait_for();p.locator('[name=resource]').select_option('island-hunter')
                    self.assertEqual(p.locator('[data-action=saved]').get_attribute('aria-pressed'),'true')
                    self.assertEqual(p.locator('[data-action=collected]').get_attribute('aria-pressed'),'true')
                    p.locator('[name=map]').select_option('Aberration');self.assertEqual(p.locator('.resource-marker').count(),0);self.assertIn('No documented',p.locator('#resource-status').inner_text())
                    p.goto(base+'ark-map-the-island.html');p.locator('details[data-id=island-broodmother] summary').click()
                    p.get_by_role('link',name='Artifact of the Hunter').click();p.wait_for_url('**/ark-resources.html?*')
                    p.locator('#resource-detail').wait_for();self.assertIn('85.3',p.locator('#resource-detail').inner_text());self.assertEqual(p.locator('.resource-marker').count(),0)
                    self.assertTrue(p.locator('#resource-detail a[href="ark-boss-island-broodmother.html"]').is_visible())
                    p.goto(base+'ark-resources.html?map=The+Island&q=Artifact+of+the+Cunning');p.locator('#resource-detail').wait_for()
                    self.assertEqual(p.locator('.resource-marker').count(),0);self.assertIn('under review',p.locator('#resource-detail').inner_text())
                    p.goto(base+'ark-resources.html?map=The+Island&q=Argentavis+Talon');p.locator('#resource-view').wait_for();self.assertIn('No documented location',p.locator('#resource-status').inner_text())
                    self.assertEqual(errors,[]);p.close()
                b.close()
        finally:server.shutdown();server.server_close();thread.join(timeout=3)
