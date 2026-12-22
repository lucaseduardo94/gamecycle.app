import pathlib, subprocess, unittest
ROOT = pathlib.Path(__file__).resolve().parents[1]
class Preparation(unittest.TestCase):
    def test_checklists(self):
        subprocess.run(["node",str(ROOT/"tests/test_ark_prep.js")],check=True,cwd=ROOT)
