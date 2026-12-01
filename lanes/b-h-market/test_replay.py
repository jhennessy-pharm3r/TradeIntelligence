import json
import unittest

from replay import PLAN, normalized_html, verify_sfda_row


class ReplayChecks(unittest.TestCase):
    def test_only_precise_dom_token_is_ignored(self):
        a = b'<div class="js-view-dom-id-' + (b'a' * 64) + b'">Albio</div>'
        b = a.replace(b'a' * 64, b'b' * 64)
        self.assertEqual(normalized_html(a), normalized_html(b))
        self.assertNotEqual(normalized_html(a), normalized_html(b.replace(b'Albio', b'Other')))
        self.assertNotEqual(normalized_html(a), normalized_html(b.replace(b'b' * 64, b'b' * 63)))

    def test_row_identifier_and_wrapped_entity_must_be_paired(self):
        plan = json.loads(PLAN.read_text())
        check = next(c for c in plan['checks'] if c['sourceId'] == 'sfda-wu2538')
        claim = next(c for c in plan['claims'] if c['sourceId'] == check['sourceId'])
        original = 'Authorized Representative\n /Importer\n'
        original += '11 SA-07-09-25-1038 STA Liatest D-Di Plus Diagnostica Stago S.A.S. Diagnostic Saudi Arabia https://\n'
        original += ' Trading Company example.sfda.gov.sa'
        verify_sfda_row(original, claim, check)
        for edit in (original.replace('SA-07-09-25-1038', 'SA-07-09-25-1037'),
                     original.replace(' Trading Company', ' 12 Another record\n Trading Company'),
                     original.replace('/Importer', '/Manufacturer'),
                     original + '\n' + original):
            with self.subTest(edit=edit), self.assertRaises(ValueError):
                verify_sfda_row(edit, claim, check)


if __name__ == '__main__':
    unittest.main()
