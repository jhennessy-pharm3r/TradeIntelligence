from hashlib import sha256
import unittest

from replay import DATE_TEXT, HEADING, URLS, parse_advisor, parse_company, parse_stago, verify


def company_fixture():
    return (
        f'<link rel="canonical" href="{URLS["hemosonics.html"]}">'
        '<main id="content" class="site-main post-436 company_news">'
        f'<h1>{HEADING}</h1><small class="news-date">{DATE_TEXT}</small>'
        '<div class="elementor-element-c0542e5"><div><strong>Fixture – May 30, 2017 –</strong> '
        'The Stago group announced today that it has completed the acquisition of HemoSonics LLC.'
        '</div></div></main>'
    )


def advisor_fixture():
    return (
        "Stago Group Acquires HemoSonics LLC\nNews release | 30th May 2017\n"
        "Fixture, May 30, 2017 / B3C newswire / --\u200b The Stago Group announced today that "
        "it has completed the acquisition of HemoSonics LLC."
    )


def stago_fixture():
    return "Acquisition contexts\nacquiring and integrating specialized companies: 2017\uf0e0HemoSonics\nstrengthening its manufacturing capacity"


class CompletionReplayTests(unittest.TestCase):
    def test_reports_completion_without_legal_closing_or_owner(self):
        result = parse_company(company_fixture())
        self.assertEqual(result["announcementDate"], "2017-05-30")
        self.assertEqual(result["targetAsNamed"], "HemoSonics LLC")
        self.assertIsNone(result["exactLegalClosingDate"])
        self.assertIsNone(result["exactLegalBuyerVehicle"])

    def test_company_wrong_post_date_subject_or_condition_fails(self):
        sample = company_fixture()
        for old, new in [
            ("post-436", "post-637"),
            (DATE_TEXT, "May 29, 2017"),
            ("May 30, 2017 –", "May 29, 2017 –"),
            ("has completed", "plans to complete"),
            ("HemoSonics LLC.","Different LLC."),
            ("<div class=\"elementor-element-c0542e5\">","<div class=\"not-the-source-lead\">"),
        ]:
            with self.subTest(new=new), self.assertRaises(ValueError):
                parse_company(sample.replace(old,new,1))
        with self.assertRaises(ValueError):
            parse_company(sample.replace("</main>","<small class='news-date'>May 30, 2017</small></main>"))

    def test_advisor_only_corroborates_same_date_and_grain(self):
        company = parse_company(company_fixture())
        result = parse_advisor(advisor_fixture(),company)
        self.assertIn("not a second event",result["relationship"])
        self.assertEqual(result["physicalPage"],1)
        with self.assertRaises(ValueError):
            parse_advisor(advisor_fixture().replace("has completed","intends to complete"),company)
        with self.assertRaises(ValueError):
            parse_advisor(advisor_fixture(),{**company,"announcementDate":"2017-05-31"})

    def test_year_only_context_is_not_a_day_or_matching_other_event(self):
        result = parse_stago(stago_fixture())
        self.assertEqual(result["reportedYear"], "2017")
        self.assertEqual(result["existingClaimId"], "org-hemosonics")
        self.assertNotIn("exactLegalClosingDate",result)
        for text in (stago_fixture().replace("2017","2018"), stago_fixture().replace("HemoSonics","Different LLC"),
                     stago_fixture().replace("acquiring and integrating specialized companies","other milestones")):
            with self.assertRaises(ValueError):parse_stago(text)

    def test_only_reviewed_raw_versions_pass(self):
        versions=[b"first",b"other"]
        pins=[{"bytes":len(v),"sha256":sha256(v).hexdigest()} for v in versions]
        for v in versions:verify(v,pins,"fixture")
        with self.assertRaises(ValueError):verify(b"fresh",pins,"fixture")


if __name__ == "__main__":
    unittest.main()
