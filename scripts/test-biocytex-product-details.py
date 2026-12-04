import importlib.util,pathlib,unittest
from datetime import datetime,timezone
from unittest.mock import MagicMock,patch
p=pathlib.Path(__file__).with_name("capture-biocytex-product-details.py")
s=importlib.util.spec_from_file_location("detail",p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class DetailTests(unittest.TestCase):
    def test_exact_li_anchor_and_disambiguation(self):
        h=b'<ul><li>7008 <a href="/products-services/catalogue/detail/product/one/">Item</a></li><li>70080 <a href="/products-services/catalogue/detail/product/other/">Other</a></li></ul>'
        a=m.discover(m.parse(h,"utf-8",m.CATALOG),["7008","7009"])
        self.assertEqual(a[0]["status"],"exact_unique_detail_locator");self.assertEqual(a[1]["status"],"held_missing_or_multiple_locator")
    def test_status_requires_reference_and_safe_pdf(self):
        h=b'<p>Reference</p><p>7008</p><p>Status</p><p>RUO</p><a href="/sites/a.pdf">EN</a><a href="https://example.com/b.pdf">Other</a>'
        p=m.parse(h,"utf-8",m.CATALOG)
        self.assertEqual(m.detail(p,"7008")["statusFields"],["RUO"]);self.assertEqual(m.detail(p,"7009")["statusFields"],[])
        self.assertEqual(len(m.detail(p,"7008")["publisherPdfPointers"]),1)
    def test_acquisition_returns_utc_after_body_read(self):
        response=MagicMock()
        response.__enter__.return_value=response
        response.status=200
        response.headers.get_content_type.return_value="text/html"
        response.headers.get_content_charset.return_value="utf-8"
        response.read.return_value=b"<html>example</html>"
        response.geturl.return_value=m.CATALOG
        with patch.object(m.urllib.request,"build_opener") as opener:
            opener.return_value.open.return_value=response
            before=datetime.now(timezone.utc)
            url,body,encoding,stamp=m.fetch(m.CATALOG)
            after=datetime.now(timezone.utc)
        captured=datetime.fromisoformat(stamp.replace("Z","+00:00"))
        self.assertEqual((url,body,encoding),(m.CATALOG,b"<html>example</html>","utf-8"))
        self.assertTrue(stamp.endswith("Z"))
        self.assertGreaterEqual(captured.timestamp()+0.001,before.timestamp())
        self.assertLessEqual(captured,after)
if __name__=="__main__":unittest.main()
