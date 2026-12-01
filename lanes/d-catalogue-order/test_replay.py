import unittest
from replay import has_pair


class CataloguePairTest(unittest.TestCase):
    def test_inline_column_has_exact_code_and_label(self):
        self.assertTrue(has_pair("  00741   STA - Microtainer     1 box", "00741", "STA - Microtainer", "same"))
        self.assertFalse(has_pair("  007410   STA - Microtainer     1 box", "00741", "STA - Microtainer", "same"))
        self.assertFalse(has_pair("  87507   Dispatcher Module Stand Alone", "87507", "Dispatcher Module", "same"))

    def test_split_preceding_label_and_duplicate_rejected(self):
        data=" STA - Microtainer\n\n 00741     1 box"
        self.assertTrue(has_pair(data, "00741","STA - Microtainer","previous"))
        self.assertFalse(has_pair(data+ "\n"+data, "00741","STA - Microtainer","previous"))
        self.assertFalse(has_pair(" STA - Microtainer\n  Something else\n 00741    1 box", "00741","STA - Microtainer","previous"))
