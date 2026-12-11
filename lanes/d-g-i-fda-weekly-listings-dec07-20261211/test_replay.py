import tempfile
import unittest
from pathlib import Path
from replay import num,snapshot,FDA

class ExactSourceBoundary(unittest.TestCase):
 def test_proprietary_file_field_only(self):
  self.assertEqual(num('12345.0',True),'12345')
  self.assertIsNone(num('12345.0'))
  self.assertIsNone(num('01234',True))
  self.assertIsNone(num('12345.00',True))
 def test_outer_repeat_must_match(self):
  with tempfile.TemporaryDirectory() as t:
   root=Path(t)
   (root/'Registration.zip.a.bytes').write_bytes(b'one')
   (root/'Registration.zip.b.bytes').write_bytes(b'two')
   with self.assertRaisesRegex(ValueError,'archives on repeat differed'):
    snapshot(root,'Registration',lambda *_:None)
 def test_source_url_cannot_be_replaced(self):
  with tempfile.TemporaryDirectory() as t:
   root=Path(t)
   for i in 'ab':
    (root/f'Registration.zip.{i}.bytes').write_bytes(b'abc')
    (root/f'Registration.zip.{i}.status').write_text(f'200\t3\t{FDA}Registration-other.zip\n')
   with self.assertRaisesRegex(ValueError,'missing exact access witness'):
    snapshot(root,'Registration',lambda *_:None)
if __name__=='__main__':unittest.main()
