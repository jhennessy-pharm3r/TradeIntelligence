import importlib.util, pathlib, unittest
path=pathlib.Path(__file__).with_name("replay-stago-group-brand-catalogues.py")
spec=importlib.util.spec_from_file_location("replay",path)
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
class Tests(unittest.TestCase):
    def test_exact_cell_only(self):
        html=b"<table><tr><td>KT-0010</td><td>Some product</td></tr><tr><td>KT-00101</td></tr></table><script>KT-0012</script>"
        result=mod.witness(html,"utf-8",{"kind":"table","refs":["KT-0010","KT-001","KT-0012"]})
        self.assertEqual([x["status"] for x in result],["original-structure-matched","not-matched","not-matched"])
    def test_catalogue_occurrences_not_product_count(self):
        html=b"<ul><li>7008 <a>Product</a></li><li>7008 <a>Product</a></li><li>70081 <a>Other</a></li></ul>"
        result=mod.witness(html,"utf-8",{"kind":"list","refs":["7008","70081","7000"]})
        self.assertEqual([len(x["locators"]) for x in result],[2,1,0])
if __name__=="__main__":
    unittest.main()
