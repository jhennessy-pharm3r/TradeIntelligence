import unittest
from probe import form_payload, SELECTOR, REF, COUNTRY, SUBMIT

FORM = b"""<form method="post" action="https://mypersonal.stago.com/">
<select name="pickARegion"><option value="FR">France</option><option value="us1">United States</option></select>
<input type="text" name="tx_sanotices_pi1[search]">
<input type="hidden" name="nonce" value="abc">
<input type="submit" name="tx_sanotices_pi1[valider]" value="Search">
</form>"""

class ProbeTests(unittest.TestCase):
    def test_uses_actual_controls(self):
        p = dict(form_payload(FORM))
        self.assertEqual(p[COUNTRY], "us1")
        self.assertEqual(p[REF], SELECTOR)
        self.assertEqual(p[SUBMIT], "Search")
        self.assertEqual(p["nonce"], "abc")
    def test_rejects_foreign_action(self):
        with self.assertRaises(ValueError):
            form_payload(FORM.replace(b"mypersonal.stago.com", b"example.com"))
    def test_rejects_unknown_control(self):
        with self.assertRaises(ValueError):
            form_payload(FORM.replace(b"</form>", b'<input name="account"></form>'))
    def test_rejects_missing_country(self):
        with self.assertRaises(ValueError):
            form_payload(FORM.replace(b"United States", b"Canada"))
    def test_rejects_duplicate_ref(self):
        with self.assertRaises(ValueError):
            form_payload(FORM.replace(b"</form>", b'<input name="tx_sanotices_pi1[search]"></form>'))
