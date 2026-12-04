import copy
import json
from pathlib import Path
import tempfile
import unittest

import replay


class EvidenceTest(unittest.TestCase):
    def setUp(self):
        self.inputs = replay.read_inputs(replay.ROOT)

    def test_exact_measured_projection_and_boundaries(self):
        receipt = json.loads(Path(__file__).with_name("receipt.json").read_text())
        result = replay.derive(self.inputs)
        self.assertEqual(result, receipt)
        self.assertEqual(result["counts"], {
            "examinedScopedDirectoryRows": 3,
            "resolvedExactExistingPortfolioFilingEdges": 3,
            "matchedHistorical510kDecisions": 2,
            "matchedHistoricalDeNovoDecisions": 1,
            "newStandaloneInstrumentIdentities": 0,
            "eligibleCatalogueCrosswalkRowsInThisReplay": 0,
        })
        self.assertEqual(result["catalogueDisposition"]["state"], "held-not-assessed")
        self.assertEqual(
            {(r["fdaApplicationKey"], r["fdaDecision"]["date"]) for r in result["existingFilingEdges"]},
            {("DEN180017", "2019-03-12"), ("K201513", "2020-08-21"), ("K213917", "2022-11-29")},
        )

    def test_output_allowlist_not_source_names_or_unapproved_crosswalks(self):
        for row in self.inputs["portfolio"]["publicApplicationEdges"]:
            if row["application"] in replay.EXPECTED:
                row.update(fakeCatalogue="WITHHELD-REF", udiOrdinals=["WITHHELD-UDI"])
        for row in self.inputs["listings"]["rows"]:
            row.update(rawName="WITHHELD-RAW-NAME", privateLocation="WITHHELD-LOCATION")
        result = replay.derive(self.inputs)
        self.assertNotIn("WITHHELD-", json.dumps(result))
        for row in result["existingFilingEdges"]:
            self.assertEqual(set(row), {
                "directoryId", "portfolioListingOrdinal", "portfolioDecisionOrdinal",
                "fdaListingLogicalRecord", "fdaProductCodeLogicalRecord", "fdaFiledRoleLogicalRecord",
                "fdaReportedEstablishmentTypeId", "fdaApplicationKey", "fdaDecision", "disposition",
            })
            self.assertEqual(set(row["fdaDecision"]), {"pathway", "code", "date", "priorEvidenceLogicalRecord"})

    def test_wrong_fei_role_or_admission_rejected(self):
        for key, value, nested, error in (
            ("scopeFei", "3014240199", False, "scope"),
            ("reportedEstablishmentTypeId", "6", True, "reported role"),
            ("instrumentIdentityAdmitted", True, True, "instrument promotion"),
        ):
            with self.subTest(key=key):
                inputs = copy.deepcopy(self.inputs)
                target = inputs["listings"]["rows"][0] if nested else inputs["listings"]
                target[key] = value
                with self.assertRaisesRegex(ValueError, error):
                    replay.derive(inputs)

    def test_wrong_cross_authority_pathway_code_date_or_locator_rejected(self):
        for key, value in (("productCodeAsPrinted", "QFS"),
                           ("decisionDate", "2019-03-13"),
                           ("decisionKey", "DEN180018")):
            with self.subTest(key=key):
                inputs = copy.deepcopy(self.inputs)
                inputs["denovo"]["official"][key] = value
                with self.assertRaisesRegex(ValueError, "decision|De Novo"):
                    replay.derive(inputs)
        target = next(r for r in self.inputs["device510k"]["decisions"] if r["kNumber"] == "K201513")
        target["recordNumber"] += 1
        with self.assertRaisesRegex(ValueError, "original locator"):
            replay.derive(self.inputs)

    def test_no_near_key_or_duplicate_listing_control(self):
        self.inputs["listings"]["rows"][0]["applicationAsFiled"] = "K213917A"
        with self.assertRaisesRegex(ValueError, "one exact row"):
            replay.derive(self.inputs)
        duplicate = replay.read_inputs(replay.ROOT)
        duplicate["listings"]["rows"][0]["applicationAsFiled"] = "K201513"
        with self.assertRaisesRegex(ValueError, "one exact row"):
            replay.derive(duplicate)

    def test_reverse_collision_and_swapped_ordinal_rejected(self):
        edges = self.inputs["portfolio"]["publicApplicationEdges"]
        for field in ("listingOrdinals", "decisions"):
            with self.subTest(field=field):
                data = copy.deepcopy(self.inputs)
                fake = {"application": "K000001", "decisions": [], "listingOrdinals": []}
                fake[field] = next(r[field] for r in edges if r["application"] == "K201513")
                data["portfolio"]["publicApplicationEdges"].append(fake)
                with self.assertRaisesRegex(ValueError, "reverse index"):
                    replay.derive(data)
        a, b = (next(r for r in edges if r["application"] == k) for k in ("K201513", "K213917"))
        a["decisions"], b["decisions"] = b["decisions"], a["decisions"]
        with self.assertRaisesRegex(ValueError, "typed listing/decision locator"):
            replay.derive(self.inputs)

    def test_digest_change_in_source_or_rights_handoff_fails_closed(self):
        paths = [p for p, _ in replay.PINS.values()] + [replay.CATALOGUE_HANDOFF[0]]
        for mutation in (paths[0], paths[-1]):
            with self.subTest(mutation=mutation), tempfile.TemporaryDirectory() as tmp:
                temp = Path(tmp)
                for path in paths:
                    target = temp / path
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes((replay.ROOT / path).read_bytes() + (b" " if mutation == path else b""))
                with self.assertRaisesRegex(ValueError, "digest changed|rights handoff changed"):
                    replay.read_inputs(temp)


if __name__ == "__main__":
    unittest.main()
