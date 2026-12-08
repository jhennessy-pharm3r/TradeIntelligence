import json
import tempfile
import unittest
from pathlib import Path

from replay import exact, without_award_urls


class ReplayTests(unittest.TestCase):
    def test_mirror_normalization_does_not_discard_supplier_or_document_type(self):
        award = {"releases": [{"awards": [{"suppliers": [{"id": "one"}], "documents": [
            {"url": "not-retained", "documentType": "awardNotice"}
        ]}]}]}
        clean = without_award_urls(award)["releases"][0]["awards"][0]
        self.assertEqual(clean["suppliers"], [{"id": "one"}])
        self.assertEqual(clean["documents"], [{"documentType": "awardNotice"}])
        self.assertIn("url", award["releases"][0]["awards"][0]["documents"][0])

    def test_hash_mismatch_fails_closed(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "award.json"
            p.write_text(json.dumps({"results": ["not pinned"]}))
            with self.assertRaisesRegex(ValueError, "bytes differ"):
                exact(p, {"bytes": 27, "sha256": "0" * 64})
