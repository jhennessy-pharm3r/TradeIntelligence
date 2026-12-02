"""Tests for the source-only § 807.39 verification and its scope limits."""
import json
import os
from pathlib import Path
import unittest

from replay import SOURCES, check_agreement, hypothetical_context, read_ecfr, read_xhtml, receipt, verified

XHTML = b"""<html><span class="FDSYSDATE">Date: 2025-04-01</span>
<span class="FDSYSORIGDATE">Original Date: 2025-04-01</span>
<span class="FDSYSVOLUME">Volume: 8</span><span class="FDSYSNUMTITLE1">Title 21 - Food and Drugs</span>
<div class="SECTION CFRGRANULE-SECTION"><span class="SECTION-SECTNO">&#167; 807.39</span>
<span class="SECTION-SUBJECT">fixture heading</span><span class="P">fixture text</span></div></html>"""
XML = b"""<DIV8 N="807.39" TYPE="SECTION" hierarchy_metadata='{"citation":"21 CFR 807.39","path":"/on/_SUBSTITUTE_DATE_/title-21/section-807.39"}'>
<HEAD>&#167; 807.39 fixture heading</HEAD><P>fixture text</P></DIV8>"""


class Exact80739(unittest.TestCase):
    def test_source_hash_guards(self):
        for source in SOURCES:
            with self.subTest(source=source[1]), self.assertRaisesRegex(ValueError,"bytes mismatch"):
                verified(bytes(source[3]),source)

    def test_archive_edition_and_section_guards(self):
        self.assertEqual(read_xhtml(XHTML),("§ 807.39 fixture heading","fixture text"))
        for old,new in ((b"2025-04-01",b"2025-04-02"),(b"807.39",b"807.40"),(b"Volume: 8",b"Volume: 7"),
                        (b"</html>",b'<div class="CFRGRANULE-SECTION"></div></html>')):
            with self.subTest(old=old), self.assertRaises(ValueError):
                read_xhtml(XHTML.replace(old,new))

    def test_ecfr_wrong_citation_or_scope(self):
        self.assertEqual(read_ecfr(XML),read_xhtml(XHTML))
        for old,new in ((b'807.39',b'807.40'),(b'<P>fixture text</P>',b'<P>first</P><P>second</P>'),
                        (b'21 CFR',b'20 CFR')):
            with self.subTest(old=old), self.assertRaises(ValueError):
                read_ecfr(XML.replace(old,new))

    def test_copies_need_both_agreement_and_exact_text_pins(self):
        fixture=read_ecfr(XML)
        with self.assertRaisesRegex(ValueError,"sampled dates disagree"):
            check_agreement([fixture,fixture,fixture,("different","text")])
        with self.assertRaisesRegex(ValueError,"sampled dates disagree"):
            check_agreement([fixture]*3)
        with self.assertRaisesRegex(ValueError,"reviewed heading or paragraph drift"):
            check_agreement([fixture]*4)

    def test_hypothetical_representations_never_determine_approval_or_compliance(self):
        self.assertEqual(hypothetical_context("stipulated_approval_impression_because_of_registration_or_number"),
                         "matches_described_representation_type")
        for rep in ("stipulated_no_approval_representation", "stipulated_other_basis"):
            self.assertEqual(hypothetical_context(rep),"not_a_match_on_stipulated_facts")
        for rep in (None, {}, [], "unknown", "registration_number_present", "approval_impression_without_known_basis"):
            self.assertEqual(hypothetical_context(rep),"unknown_representation")

    @unittest.skipUnless(os.getenv("CFR_807_39_ORIGINALS"),"exact samples not supplied")
    def test_exact_original_replay_equals_committed_facts_only_receipt(self):
        r=receipt(Path(os.environ["CFR_807_39_ORIGINALS"]))
        rendered=(json.dumps(r,ensure_ascii=False,indent=2)+"\n").encode()
        self.assertEqual(rendered,Path(__file__).with_name("receipt.json").read_bytes())
        self.assertEqual(r["coverage"],{"provisionsAdmitted":1,"annualEditionFormats":2,"datePointChecks":2,"companyFindings":0})
        self.assertEqual([x["requestedAsOf"] for x in r["sources"] if x["kind"]=="ecfr-date-point"],
                         ["2025-04-01","2026-11-27"])
        self.assertFalse({"effectiveDate","currentStatus","company","productId","complianceOutcome"} & r.keys())


if __name__ == "__main__":
    unittest.main()
