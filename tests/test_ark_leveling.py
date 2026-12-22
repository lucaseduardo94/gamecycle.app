import pathlib, subprocess, unittest
ROOT = pathlib.Path(__file__).resolve().parents[1]
class Leveling(unittest.TestCase):
    def test_calculator(self):
        subprocess.run(["node",str(ROOT/"tests/test_ark_leveling.js")],check=True,cwd=ROOT)
