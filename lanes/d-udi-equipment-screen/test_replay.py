"""Audit exact previous admissions without any source network dependency."""
import copy
import json
import os
from pathlib import Path
import subprocess
import unittest
import replay

HERE=Path(__file__).resolve().parent
RECEIPT=json.loads((HERE/"receipt.json").read_text())
RUNTIME=json.loads((HERE/"runtime.json").read_text())


class EvidenceTest(unittest.TestCase):
    def test_partitions_author_notes_not_new_admission(self):
        p=RECEIPT["publication_partition"]
        self.assertEqual(p,{"previously_approved":17,"held_review_leads":2,"previously_excluded":3,
                           "operator_screen_only":18,"unassessed_for_publication":122,"total":162})
        self.assertEqual(sum(p.values())-p["total"],162)
        self.assertEqual(len(RUNTIME["previousExactPairs"]),17)
        self.assertEqual(set(RUNTIME),{"previousExactPairs","scope"})
        self.assertEqual(RUNTIME["scope"]["admitted"],17)
        h=RECEIPT["historical_capture"]
        self.assertEqual(h["independently_verified_originals_for_this_capture"],0)
        for row in h["packets"]:
            self.assertEqual(set(row),{"ordinal","bytes_per_selector","sha256_per_selector",
                                      "di_http","record_key_http","disposition"})
        self.assertNotIn("admitted",RECEIPT)

    def test_refuses_unpinned_comparator_or_invalid_identity(self):
        with self.assertRaisesRegex(ValueError,"bytes changed"):
            replay.audit(b"[]",RECEIPT)
        with self.assertRaisesRegex(ValueError,"invalid discovery keys"):
            replay.identity({"device_identifier":"not-a-di","public_device_record_key":"bogus"})

    @unittest.skipUnless(os.getenv("IMPORTDEMO_EXACT_CHECKOUT"),"pinned comparator required")
    def test_offline_comparator_projection_and_reject_promoted_history(self):
        raw=subprocess.check_output(["git","-C",os.environ["IMPORTDEMO_EXACT_CHECKOUT"],
                                     "show",f"{replay.COMMIT}:{replay.COMPARATOR_PATH}"])
        self.assertEqual(replay.audit(raw,RECEIPT),RUNTIME)
        modified=copy.deepcopy(RECEIPT)
        modified["historical_capture"]["independently_verified_originals_for_this_capture"]=40
        with self.assertRaisesRegex(ValueError,"independent evidence"):
            replay.audit(raw,modified)
        modified=copy.deepcopy(RECEIPT)
        modified["publication_partition"]["previously_approved"]+=1
        with self.assertRaisesRegex(ValueError,"totals changed"):
            replay.audit(raw,modified)


if __name__=="__main__":
    unittest.main()
