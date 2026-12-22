"""Test generated encyclopedia, local links, review metadata and filters."""
import importlib.util
import json
from pathlib import Path
import subprocess
import unittest
from urllib.parse import urlsplit
from test_ark_foundation import Links, ROOT

spec=importlib.util.spec_from_file_location("build_bosses", ROOT/"scripts/build_ark_bosses.py")
builder=importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)
records=json.loads((ROOT/"data/ark/bosses.v1.json").read_text())["records"]

class Bosses(unittest.TestCase):
    def test_catalog_coverage(self):
        self.assertEqual(len(records),31)
        self.assertEqual(len({r["map"] for r in records}),11)
        island=[r for r in records if r["map"]=="The Island"]
        self.assertEqual({r["name"] for r in island},{"Broodmother Lysrix","Megapithecus","Dragon","Overseer"})
        for r in records:
            self.assertTrue(r["sources"])
            self.assertTrue(r["access"])
            names=[d["name"] for d in r["difficulties"]]
            self.assertIn(names,[["Gamma","Beta","Alpha"],["Other"]])
        for r in island:
            for d in r["difficulties"]:
                self.assertIn("tributes",d)
                self.assertIn("artifacts",d)
                self.assertIn("minimumSurvivorLevel",d)

    def test_generation_and_links(self):
        files=builder.generate()
        self.assertEqual(len(files),len(records)+12)
        for name,html in files.items():
            self.assertEqual((ROOT/name).read_text(),html,name)
            parser=Links()
            parser.feed(html)
            for link in parser.targets:
                u=urlsplit(link)
                if not u.scheme and not u.netloc and u.path:
                    self.assertTrue((ROOT/name).parent.joinpath(u.path).is_file(),(name,link))
        self.assertEqual(builder.encounter_data(),{name:(ROOT/name).read_text() for name in builder.encounter_data()})
        self.assertEqual(set(builder.BOSS_COVERS),{r["id"] for r in records})
        for atlas in ("a","b"):
            self.assertLess((ROOT/f"assets/ark/boss-archetypes-{atlas}.webp").stat().st_size,200000)
        html=files["ark-bosses.html"]
        self.assertNotIn("boss-cover",html)
        self.assertNotIn("data-boss=",html)
        for r in records:
            self.assertIn(f'href="{builder.map_filename(r["map"])}"',html)
            map_page=files[builder.map_filename(r["map"])]
            self.assertIn(f'href="{builder.filename(r)}"',map_page)
            self.assertIn(f'data-id="{r["id"]}"',map_page)
            self.assertNotIn("Artifact of the",map_page)
            self.assertNotIn("data/ark/encounters/",html)
            self.assertNotIn("data/ark/encounters/",map_page)
            self.assertEqual(json.loads((ROOT/f'data/ark/encounters/{r["id"]}.json').read_text()),r)
            detail=files[builder.filename(r)]
            self.assertIn(builder.boss_cover(r,True),detail)
            self.assertIn(builder.boss_cover(r),map_page)
            self.assertIn("not official game artwork",detail)
            self.assertIn("Sources &amp; review",detail)
            self.assertIn("Boss requirements",detail)
            self.assertIn("Pending reference review" if r["reviewStatus"]=="needs-review" else "Reference checked",detail)
            for d in r["difficulties"]:
                self.assertIn(f'id="{d["name"].lower()}"',detail)
                if "tributes" not in d:
                    self.assertIn("Not confirmed yet.",detail)

    def test_overseer_cave_setup_and_cover(self):
        record=next(r for r in records if r["id"]=="island-overseer")
        for tier in record["difficulties"]:
            for setup in tier["recommendedSetups"]:
                self.assertTrue(any("Carcharodontosaurus / Giganotosaurus" in c["name"] for c in setup["creatures"]))
                self.assertIn("do not plan to teleport",setup["conditions"])
        self.assertIn("overseer-cover",builder.boss_cover(record))
        self.assertLess((ROOT/"assets/ark/overseer-concept.webp").stat().st_size,100000)

    def test_ascension_known_values(self):
        by_id={r["id"]:r for r in records}
        self.assertEqual([d["ascensionLevels"] for d in by_id["island-overseer"]["difficulties"]],[5,10,15])
        for id in ["island-broodmother","island-megapithecus","island-dragon"]:
            self.assertEqual([d["ascensionLevels"] for d in by_id[id]["difficulties"]],[0,0,0])
        for id in ["astraeos-abyssalus","astraeos-shallocis"]:
            self.assertTrue(all("ascensionLevels" not in d for d in by_id[id]["difficulties"]))

    def test_filter(self):
        subprocess.run(["node","-e", """
const assert = require('node:assert/strict');
const {matchesBoss} = require('./ark-bosses.js');
const island = {name:'Broodmother Lysrix',map:'The Island',difficulties:['Gamma','Beta','Alpha']};
const titan = {name:'Ice Titan',map:'Extinction',difficulties:['Other']};
for (const [actual,expected] of [
[matchesBoss(island,'','',''),true],
[matchesBoss(island,'  BROOD island ','The Island','Alpha'),true],
[matchesBoss(island,'dragon','',''),false],
[matchesBoss(island,'','Extinction',''),false],
[matchesBoss(titan,'','','Gamma'),false],
[matchesBoss(titan,'ice','Extinction','Other'),true],
[matchesBoss(titan,'missing','Extinction','Other'),false]
]) assert.equal(actual,expected);
"""],cwd=ROOT,check=True)

    def test_lazy_loader_and_tiers(self):
        subprocess.run(["node","tests/test_ark_lazy.js"],cwd=ROOT,check=True)

if __name__=="__main__": unittest.main(verbosity=2)
