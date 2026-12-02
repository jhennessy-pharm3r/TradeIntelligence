import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from replay import ARCHIVE, DETAILS, LABELS, build, checked, detail_fields, legacy_cohort, match

K = "K010324"
BASE = dict(KNUMBER=K, APPLICANT="Test manufacturer", DEVICENAME="Test device",
            DECISIONDATE="04/09/2001", DECISION="SESE", PRODUCTCODE="GGN",
            TYPE="Traditional", CONTACT="TEST_FIELD_NOT_PUBLIC")
SELECTED = {K: dict(decision_date="2001-04-09", applicant="Test manufacturer",
                    device_name="Test device", product_code="GGN")}
FIELDS = {k: BASE[k] for k in LABELS}
TABLE = "".join(f"<tr><th>{label}</th><td>{BASE[key] if key != 'DECISION' else 'Substantially Equivalent (SESE)'}</td></tr>"
                for key, label in LABELS.items())


class ExactDecisionScope(unittest.TestCase):
    def test_page_metadata_is_minimal_and_exact(self):
        self.assertEqual(detail_fields(TABLE), FIELDS)
        with self.assertRaises(ValueError):
            detail_fields(TABLE + TABLE)
        with self.assertRaises(ValueError):
            detail_fields(TABLE.replace("Substantially Equivalent", "Not Substantially Equivalent"))

    def test_selected_decision_is_one_allowlisted_row(self):
        rows, scanned = match([dict(BASE, KNUMBER="K012345"), BASE], SELECTED, {K:FIELDS})
        self.assertEqual(scanned, 2)
        self.assertEqual(rows[0]["archiveRecordNumber"], 3)
        self.assertEqual(rows[0]["kNumber"], K)
        self.assertNotIn("TEST_FIELD_NOT_PUBLIC", json.dumps(rows))

    def test_duplicate_missing_and_legacy_or_source_conflict_fail(self):
        for source, legacy, detail in [([BASE, BASE], SELECTED, FIELDS),
                                       ([], SELECTED, FIELDS),
                                       ([BASE], {K:dict(SELECTED[K],applicant="Peer")}, FIELDS),
                                       ([BASE], SELECTED, dict(FIELDS,DECISIONDATE="04/10/2001")),
                                       ([BASE], SELECTED, dict(FIELDS,PRODUCTCODE="JPA"))]:
            with self.subTest(source=len(source), detail=detail), self.assertRaises(ValueError):
                match(source, legacy, {K:detail})

    def test_unreviewed_original_and_legacy_key_set_fail(self):
        with TemporaryDirectory() as d:
            p = Path(d) / ARCHIVE[0]
            p.write_bytes(b"bad")
            with self.assertRaisesRegex(ValueError, "Unreviewed original bytes"):
                checked(Path(d), ARCHIVE)
        invalid = [{"record":dict(product_code="GGN",k_number=K)}] * 35
        with self.assertRaises(ValueError):
            legacy_cohort(json.dumps(dict(records=invalid)))

    @unittest.skipUnless(os.environ.get("FDA_GGN_ORIGINALS"), "exact originals not supplied")
    def test_originals_replay_identically(self):
        root = Path(os.environ["FDA_GGN_ORIGINALS"])
        baseline = Path(__file__).with_name("receipt.json").read_bytes()
        result = build(root)
        self.assertEqual((json.dumps(result, ensure_ascii=False, indent=2) + "\n").encode(), baseline)
        self.assertEqual({r["kNumber"] for r in result["selectedDecisions"]}, set(DETAILS))
        self.assertEqual(result["coverage"]["publishedToApp"], 0)
