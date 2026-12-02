import json
import os
from pathlib import Path
import tempfile
import unittest

from replay import AKERS, Q2, build, inspect, read_verified

RNS = f'RNS Number : 8393I {AKERS} 26 March 2018 three-year National Distribution Agreement with Diagnostica Stago, Inc. across the US'
Q1_TEXT = 'Akers’ U.S. distribution partners, Thermo Fisher Scientific and Diagnostica Stago | Diagnostica Stago, SA (“Stago”)'
Q2_TEXT = f'{AKERS} New Jersey corporation with two wholly owned subsidiaries, Akers Acquisition Sub, Inc. and Bout Time Marketing Corporation | of our distributors, Cardinal Health, Thermo Fisher Scientific and Diagnostica Stago, accounted for INADMISSIBLE_TEST_VALUE'


class EvidenceScope(unittest.TestCase):
    def test_preserve_legal_name_discrepancy_and_withhold_partner(self):
        data = inspect(RNS, Q1_TEXT, Q2_TEXT)
        self.assertNotEqual(data["namedDistributionEntity"], data["q1AlternateDistributionNameAsPrinted"])
        self.assertEqual(data["counterpartyIdentityAcrossSources"], "unresolved")
        self.assertEqual(data["independenceCoveringObservationDate"], "unverified")
        self.assertFalse(data["partnerAdmission"])

    def test_never_export_pooled_values(self):
        self.assertNotIn("INADMISSIBLE_TEST_VALUE", json.dumps(inspect(RNS, Q1_TEXT, Q2_TEXT)))

    def test_reject_changed_record_anchors(self):
        for row in [(RNS.replace("8393I", "8393J"), Q1_TEXT, Q2_TEXT),
                    (RNS.replace("Inc. across", "SA across"), Q1_TEXT, Q2_TEXT),
                    (RNS, Q1_TEXT.replace(", SA", ", Inc."), Q2_TEXT),
                    (RNS, Q1_TEXT, Q2_TEXT.replace("of our distributors", "of this distributor")),
                    (RNS, Q1_TEXT, Q2_TEXT.replace("New Jersey", "Delaware"))]:
            with self.subTest(row=row), self.assertRaises(ValueError):
                inspect(*row)

    def test_refuse_unreviewed_bytes_before_parse(self):
        with tempfile.TemporaryDirectory() as folder:
            p = Path(folder)
            (p / Q2[0]).write_text(Q2_TEXT)
            with self.assertRaisesRegex(ValueError, "Unreviewed original bytes"):
                read_verified(p, Q2)

    @unittest.skipUnless(os.environ.get("AKERS_ORIGINALS"), "exact sources not provided")
    def test_replay_exact_source_files(self):
        want = Path(__file__).with_name("receipt.json").read_bytes()
        source_receipt = build(Path(os.environ["AKERS_ORIGINALS"]))
        self.assertEqual((json.dumps(source_receipt, ensure_ascii=False, indent=2) + "\n").encode(), want)
