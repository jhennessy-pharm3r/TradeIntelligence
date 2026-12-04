import importlib.util, pathlib, unittest
p=pathlib.Path(__file__).with_name("capture-stago-global-catalogue.py")
s=importlib.util.spec_from_file_location("capture",p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class TestWitnesses(unittest.TestCase):
    def test_scopes_and_literal_tokens(self):
        pages=[""]*76
        pages[5]="  00123 Item\n  00123 repeat\n  text 00124; A00125; 001234; 00126-1"
        pages[69]=" 00123 Index"
        self.assertEqual(m.witnesses(pages),[{"ref":"00123","pageIndex":5,"scope":"body_row_start_candidate"},{"ref":"00124","pageIndex":5,"scope":"body_other_token"},{"ref":"00123","pageIndex":69,"scope":"non_body_token"}])
if __name__=="__main__":unittest.main()
