import unittest
from replay_dsrv_historical_applicants import scope
class ScopeTests(unittest.TestCase):
    def test_known(self):
        self.assertEqual(scope("Graoipore , Ltd.","LUPO-TEST REGEANT","GIR","K922326"),("GRAOIPORE","known_dsrv_listing_reference"))
    def test_new_scoped(self):
        self.assertEqual(scope("Gradipore Ltd","GRADIPLASMA LA CONTROL","GGC","K000001"),("GRADIPORE","held_predecessor_product_marker_and_code"))
    def test_excluded(self):
        self.assertEqual(scope("Gradipore Ltd","Plasma filtration apparatus","ABC","K000001"),("GRADIPORE","excluded_no_scoped_product_evidence"))
        self.assertEqual(scope("Gradipore Ltd","GRADIPLASMA LA CONTROL","ABC","K000001"),("GRADIPORE","excluded_no_scoped_product_evidence"))
        self.assertIsNone(scope("Unrelated","GRADIPLASMA LA CONTROL","GGC","K000001"))
if __name__=="__main__":unittest.main()
