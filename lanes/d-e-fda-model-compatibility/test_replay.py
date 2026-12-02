import unittest
from hashlib import sha256

from replay import ANALYZER, MODEL, OTHER, REVIEW, parse_decision, parse_review_page_one, verify


def review(model=MODEL, decision=ANALYZER, item=3, extra=""):
    return f"""K260214
II     Review Summary:
 1. Fixture item one.
 2. Fixture item two.
 {item}. Fixture annotation: addition of the {model} ({decision}) analyzer as a compatible analyzer
 for use with the STA Liquid Anti-Xa assay.
{extra}
"""


def decision(number=ANALYZER, names=f"{MODEL}, {OTHER}", date="06/07/2023", extra=""):
    return f"""<html><table>
<tr><th>510(k) Number</th><td>{number}</td></tr>
<tr><th>Device Name</th><td>{names}</td></tr>
<tr><th>Decision Date</th><td>{date}</td></tr>{extra}
</table><p>Page Last Updated: 11/30/2026</p></html>"""


class ScopeTests(unittest.TestCase):
    def test_model_link_is_one_located_fact_not_both_decision_models(self):
        entry = parse_decision(decision(), ANALYZER)
        self.assertEqual(entry["device_names_as_filed"], [MODEL, OTHER])
        self.assertEqual(entry["decision_date"], "2023-06-07")
        link = parse_review_page_one(review(), entry)
        self.assertEqual((link["page"], link["review_section"], link["named_analyzer"]), (1, "II, item 3", MODEL))
        self.assertNotIn(OTHER, str(link))

    def test_shared_decision_model_wrong_review_or_nonunique_reference_fails(self):
        exact = parse_decision(decision(), ANALYZER)
        for text in (
            review(model=OTHER), review(decision="K222222"), review(item=4),
            review().replace("K260214", "K260215"), review().replace("II     Review Summary:", "III Review Summary:"),
            review(extra=OTHER), review(extra="K232323"), review().replace("addition of", "substitution for"),
        ):
            with self.subTest(text=text), self.assertRaises(ValueError):
                parse_review_page_one(text, exact)
        with self.assertRaises(ValueError):
            parse_review_page_one(review(), {**exact, "device_names_as_filed": [MODEL]})

    def test_decision_identity_dates_and_disclosures_remain_distinct(self):
        for page in (
            decision(number=REVIEW), decision(names=MODEL), decision(date="03/14/2027"),
            decision(date="02/30/2023"), decision(extra="<tr><th>Decision Date</th><td>06/07/2023</td></tr>"),
            decision().replace("Page Last Updated", "Publication Date"),
        ):
            with self.subTest(page=page), self.assertRaises(ValueError):
                parse_decision(page, ANALYZER)
        with self.assertRaises(ValueError):
            parse_decision(decision(number=REVIEW, names="STA® - Liquid Anti-Xa", date="09/24/2026"), REVIEW)

    def test_receipt_does_not_accept_changed_bytes_at_same_length(self):
        good = b"digested source"
        pin = dict(bytes=len(good), sha256=sha256(good).hexdigest())
        verify(good, pin, "fixture")
        with self.assertRaisesRegex(ValueError, "Original source bytes changed"):
            verify(b"digested sourcf", pin, "fixture")


if __name__ == "__main__":
    unittest.main()
