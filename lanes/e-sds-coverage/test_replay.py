import unittest
from replay import header_status, verify_portal


class SdsCoverageTest(unittest.TestCase):
    def test_proxy_connect_is_not_origin_status(self):
        self.assertEqual(header_status("HTTP/1.1 200 Connection established\n\nHTTP/2 503\n"),503)
        with self.assertRaises(ValueError):
            header_status("No response")


    def test_only_published_lookup_fields_are_accepted(self):
        origin="https://mypersonal.stago.com/"
        allowed='<form method="post" action="'+origin+'"><select name="pickARegion"></select><input name="tx_sanotices_pi1[search]"><input name="tx_sanotices_pi1[valider]"></form>'
        verify_portal(allowed,origin)
        for changed in (allowed.replace("post","get"),allowed.replace("pickARegion","country"),allowed.replace(origin,"https://example.com/")):
            with self.assertRaises(ValueError):
                verify_portal(changed,origin)
