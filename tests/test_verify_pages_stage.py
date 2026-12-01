import json
import tempfile
import unittest
from pathlib import Path
from scripts.verify_pages_stage import RELEASE, SOURCE, sha, verify

class StageTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        files = {'index.html':b'html','data/release.json':json.dumps({'releaseId':RELEASE}).encode(),'assets/index-main.css':b'css','assets/index-main.js':b'js'}
        for name,b in files.items():
            p=self.root/name
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(b)
        raw=json.dumps({'releaseId':RELEASE,'algorithm':'sha256','assets':{name:{'bytes':len(b),'sha256':sha(b)} for name,b in files.items()}}).encode()
        self.pin=sha(raw)
        (self.root/'build-manifest.json').write_bytes(raw)
        (self.root/'deployment.json').write_text(json.dumps({'channel':'public-demo','source_commit':SOURCE,'demonstration_release':RELEASE,'build_manifest_sha256':self.pin}))
        (self.root/'.nojekyll').touch()

    def test_expected(self):
        self.assertEqual(len(verify(self.root,self.pin)['assets']),4)
    def test_tampered_asset(self):
        (self.root/'index.html').write_bytes(b'evil')
        with self.assertRaisesRegex(ValueError,'Asset integrity'):
            verify(self.root,self.pin)
    def test_extra_file(self):
        (self.root/'private.txt').touch()
        with self.assertRaisesRegex(ValueError,'inventory'):
            verify(self.root,self.pin)
    def test_wrong_pin(self):
        with self.assertRaises(ValueError):
            verify(self.root,'0'*64)
    def test_symlink(self):
        (self.root/'assets/index-main.js').unlink()
        (self.root/'assets/index-main.js').symlink_to('../index.html')
        with self.assertRaisesRegex(ValueError,'file kind'):
            verify(self.root,self.pin)

if __name__ == '__main__':
    unittest.main()
