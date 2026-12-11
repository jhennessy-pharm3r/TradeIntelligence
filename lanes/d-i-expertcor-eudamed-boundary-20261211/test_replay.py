import unittest
from replay import classify

COLS=['PRIMARY_DI','BASIC_UDI','REFERENCE','DEVICE_MODEL','MF_NAME','TRADE_NAME','DEVICE_NAME']
INDEX={k:i for i,k in enumerate(COLS)}

class Scope(unittest.TestCase):
    def test_numeric_reference_collision_does_not_become_a_scoped_hit(self):
        self.assertEqual(classify(['','','01494','','Other company','',''],INDEX),(False,['reference:01494']))
    def test_exact_primary_id_and_name_token_remain_different_checks(self):
        self.assertEqual(classify(['00864608000226','','','','DSRV Inc','ExpertCor Routine',''],INDEX),
                         (True,['primaryDi:00864608000226','brandToken:expertcor']))
    def test_leading_zeros_are_not_dropped_and_fields_are_not_added(self):
        self.assertEqual(classify(['','1494','X01494','1306','Diagnostica Stago','',''],INDEX),(True,[]))
