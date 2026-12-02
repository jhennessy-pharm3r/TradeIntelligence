import json
import os
from pathlib import Path
import unittest

import replay


class LegalIdentity(unittest.TestCase):
    def test_exact_siren_not_display_name(self):
        data = {"total_results": 1, "results": [{"siren": "850331356", "nom_raison_sociale": "GOSTA"}]}
        self.assertEqual(replay.registry(json.dumps(data), "850331356")["siren"], "850331356")
        with self.assertRaisesRegex(ValueError, "wrong SIREN"):
            replay.registry(json.dumps(data), "401011168")

    def test_inaccessible_portal_fails_closed(self):
        with self.assertRaisesRegex(ValueError, "wrong RNE identity"):
            replay.rne_metadata(b"<title>RNE portal blocked</title>")

    def test_receipt_keeps_legal_name_dates_unsupported_and_three_downloads_held(self):
        r = json.loads((replay.HERE / "receipt.json").read_text())
        d = r["observations"]["dateBoundaries"]
        self.assertIsNone(d["decisionAdoptionDate"])
        self.assertIsNone(d["documentSignatureDate"])
        self.assertIsNone(d["legalNameEffectiveDate"])
        self.assertEqual(d["officeTransferEffectiveNotName"], "2026-10-28")
        self.assertEqual(d["portalMetadataDepositNotDocumentDate"], "2026-11-02")
        self.assertEqual(d["publicNoticeDate"], "2026-11-25")
        self.assertEqual(len(r["sources"]), 8)
        self.assertEqual(len(r["documentAccess"]), 3)
        self.assertTrue(all(x["httpStatus"] == 500 and not x["originalBytesAdmitted"] for x in r["documentAccess"]))

    @unittest.skipUnless(os.getenv("FR_GOSTA_ORIGINALS"), "set FR_GOSTA_ORIGINALS to replay original official public bodies")
    def test_exact_retained_public_sources(self):
        r = json.loads((replay.HERE / "receipt.json").read_text())
        actual = replay.validate_receipt(Path(os.environ["FR_GOSTA_ORIGINALS"]), r)
        self.assertEqual(actual["formerNotice"]["siren"], actual["laterNotice"]["siren"])
        self.assertEqual(actual["sameNameControl"]["name"], actual["laterNotice"]["name"])
        self.assertNotEqual(actual["sameNameControl"]["siren"], actual["laterNotice"]["siren"])
        self.assertNotEqual(actual["holdingControl"]["siren"], actual["laterNotice"]["siren"])
