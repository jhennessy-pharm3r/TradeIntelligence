import unittest
from replay import screen

HEADER='|'.join(['ESTABLISHMENT_REG_KEY','KEY_VAL','IMPORTER_ADDRESS_ID']+[f'C{i}' for i in range(19)])
def row(k,tail=19):return '|'.join([k,'444','555']+['']*tail)
class ReportingScope(unittest.TestCase):
 def test_exact_leading_field_only(self):
  stats,hits=screen('\n'.join([HEADER,row('12'),row('123'),row('12345')]),{'123'})
  self.assertEqual(stats['alignedRecords'],3)
  self.assertEqual(dict(hits),{'123':1})
 def test_malformed_line_has_no_scoped_hit(self):
  stats,hits=screen('\n'.join([HEADER,'123|within|held']),{'123'})
  self.assertEqual(stats['widthHeld'],1)
  self.assertEqual(stats['heldScopedNumericTokenHits'],1)
  self.assertEqual(stats['scopedExactRows'],0)
  self.assertFalse(hits)
 def test_invalid_leading_tag_never_admitted(self):
  stats,hits=screen('\n'.join([HEADER,row('unknown 123')]),{'123'})
  self.assertEqual(stats['invalidLeadingKey'],1)
  self.assertEqual(stats['invalidLeadingScopedNumericTokenHits'],1)
  self.assertFalse(hits)
if __name__=='__main__':unittest.main()
