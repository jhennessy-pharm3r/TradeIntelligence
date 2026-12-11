import unittest
from replay import heading_scope,norm

class AlertScopeTests(unittest.TestCase):
 def test_only_red_firm_heading(self):
    doc=b'''<div><div class="div-name floatleft">Preface</div><a name="RedFirm"></a>
      <div class="div-info"><div class="div-name floatleft">FDA listing</div>
      <div class="div-name floatright">Date Published : 12/05/2026</div>
      <div class="clear">A contact and an address are not the firm heading</div></div>
      <a name="GreenFirm"></a><div class="div-name floatleft">Separate green entity</div></div>'''
    self.assertEqual(heading_scope(doc),['FDA listing'])
 def test_missing_red_anchor_fails(self):
    with self.assertRaisesRegex(ValueError,'explicit red-list anchor'):
      heading_scope(b'<div class="div-name floatleft">Entity</div>')
 def test_literal_words_preserve_matching_boundary(self):
    self.assertEqual(norm('ARTÉION S.A.S.'),'arteion s a s')
    self.assertNotIn(' stago ',' '+norm('Lastagon and subsidiaries')+' ')
if __name__=='__main__':unittest.main()
