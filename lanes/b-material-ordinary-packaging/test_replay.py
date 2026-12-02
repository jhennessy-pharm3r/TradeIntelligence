import json
import os
from pathlib import Path
import unittest
from unittest.mock import patch
from replay import HERE, LICENCE_URL, SOURCE, observed, project, verify

ORIGINALS = os.environ.get("PACKAGING_ORIGINALS")


class ProjectionTest(unittest.TestCase):
    def test_fixed_source_only_receipt(self):
        receipt = json.loads((HERE/"receipt.json").read_bytes())
        self.assertEqual(project(), receipt)
        self.assertEqual(receipt["coverage"], {
            "selectedPackagingExamples": 5, "documentedReferenceExamples": 5,
            "heldSelectedExamples": 0, "verifiedProductMaterialAssociations": 0, "assessments": 0})
        self.assertEqual(receipt["source"]["reuse"]["url"], LICENCE_URL)
        self.assertEqual(receipt["source"]["reuse"]["separateLicenceOriginal"], "not-retained-http-403")
        self.assertEqual(receipt["source"]["dateBasis"], "visible publisher update, not effective date")

    def test_allowlisted_identifiers_and_fields_only(self):
        rows = project()["examples"]
        self.assertEqual({r["materialId"] for r in rows},
                         {"corrugated-cardboard", "pet", "glass", "aluminium", "steel"})
        wanted = {"materialId", "canonicalName", "abbreviation", "materialClass", "packagingFamily",
                  "associationKind", "evidenceStatus", "sourceId", "locator", "sourceUpdatedDate",
                  "exactProductAssociation", "regulatoryAssessment", "limit"}
        for row in rows:
            self.assertEqual(set(row), wanted)
            self.assertEqual(set(row["locator"]), {"section", "anchor"})
            self.assertEqual(row["sourceId"], SOURCE)
            self.assertEqual(row["associationKind"], "generic-published-example")
            self.assertEqual(row["evidenceStatus"], "documented-reference")
            self.assertIsNone(row["exactProductAssociation"])
            self.assertEqual(row["regulatoryAssessment"], "not-assessed")

    def test_shared_packaging_label_does_not_resolve_material(self):
        tins = [r for r in project()["examples"] if r["packagingFamily"] == "Food tins"]
        self.assertEqual([r["materialId"] for r in tins], ["aluminium", "steel"])
        self.assertNotEqual(tins[0]["locator"], tins[1]["locator"])

    def test_wrong_bytes_fail_before_parsing(self):
        with patch.object(Path, "read_bytes", return_value=b"<html>wrong original</html>"):
            with self.assertRaisesRegex(ValueError, "first: not the retained exact original"):
                verify(Path("not-used"))


@unittest.skipUnless(ORIGINALS, "Set PACKAGING_ORIGINALS for private retained sources")
class SourceTest(unittest.TestCase):
    def test_both_unchanged_public_sources_replay(self):
        actual = verify(Path(ORIGINALS))
        self.assertEqual(actual, project())

    def test_a_same_word_outside_its_rightful_section_does_not_qualify(self):
        html = (Path(ORIGINALS)/"first"/"defra-classifications.html").read_text()
        changed = html.replace('id="steel-classification"', 'id="other-classification"', 1)
        self.assertNotEqual(html, changed)
        with self.assertRaisesRegex(ValueError, "Steel: classification"):
            observed(changed)

    def test_no_site_wide_assumption_without_publication_notice(self):
        html = (Path(ORIGINALS)/"first"/"defra-classifications.html").read_text()
        changed = html.replace("This publication is licensed under the terms of the Open Government Licence v3.0",
                               "This publication has no established reuse licence", 1)
        self.assertNotEqual(html, changed)
        with self.assertRaisesRegex(ValueError, "publication-specific reuse"):
            observed(changed)
