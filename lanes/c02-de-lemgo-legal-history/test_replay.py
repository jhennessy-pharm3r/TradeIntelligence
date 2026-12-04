import copy
import hashlib
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import replay

ORIGINALS = os.environ.get("LEMGOGLEIF_ORIGINALS")
HERE = Path(__file__).resolve().parent
FIXTURE_REFERENCE = "Synthetic narrative field for replay tests"


def exception(kind):
    return {"data": {"type": "reporting-exceptions", "attributes": {
        "lei": replay.LEI, "category": replay.SCOPES[kind], "reason": "NO_KNOWN_PERSON",
        "reference": FIXTURE_REFERENCE,
        "validFrom": None, "validTo": None,
    }}}


class ScopeTests(unittest.TestCase):
    def setUp(self):
        fixture_digest = hashlib.sha256(FIXTURE_REFERENCE.encode("utf-8")).hexdigest()
        digest_policy = patch.object(replay, "SOURCE_REFERENCE_SHA256", fixture_digest)
        digest_policy.start()
        self.addCleanup(digest_policy.stop)

    def test_distinct_direct_and_ultimate_are_exceptions_not_parent_edges(self):
        cases = [replay.exception_record(exception(kind), kind) for kind in replay.SCOPES]
        self.assertEqual([case["category"] for case in cases], list(replay.SCOPES.values()))
        self.assertTrue(all(case["parentLegalEntityIdentifier"] is None for case in cases))
        self.assertTrue(all(case["validFromAsSupplied"] is case["validToAsSupplied"] is None for case in cases))

    def test_swapped_exception_category_does_not_match(self):
        with self.assertRaisesRegex(ValueError, "wrong exception category"):
            replay.exception_record(exception("direct"), "ultimate")

    def test_named_parent_or_effective_date_not_admitted(self):
        for key in ("validFrom", "parent"):
            data = exception("direct")
            data["data"]["attributes"][key] = "unverified-mutation"
            with self.assertRaisesRegex(ValueError, "exception time or parent shape"):
                replay.exception_record(data, "direct")

    def test_free_text_drift_does_not_admit_new_parent_claim(self):
        data = exception("direct")
        data["data"]["attributes"]["reference"] = "An unverified entity"
        with self.assertRaisesRegex(ValueError, "reference changed"):
            replay.exception_record(data, "direct")

    def test_receipt_has_no_street_operational_or_equity_data(self):
        report = (HERE / "receipt.json").read_text()
        data = json.loads(report)
        self.assertFalse(data["parentNamesOrOwnershipResolved"])
        self.assertEqual(data["counts"]["knownIdentityKeysRechecked"], 1)
        self.assertEqual(data["counts"]["newParentRelationships"], 0)
        self.assertEqual(data["counts"]["newRegisteredAddressPoints"], 0)
        self.assertEqual(set(data["gleifIdentity"]), {
            "lei", "registeredNameAsReported", "registrationIdentifierAsReported",
            "registeredMunicipalityAsReported", "country", "entityStatusFieldAsReported",
            "leiRegistrationStatusFieldAsReported", "leiInitialRegistrationTimestamp",
            "leiRecordLastUpdateTimestamp", "authorityCode", "court", "register",
        })
        self.assertNotRegex(report, r'"(street|address|postalCode|legalAddress|contact|ownershipPercent)"\s*:|Synthetic narrative field')
        self.assertNotEqual(data["excludedPeerKey"]["registerIdentifier"], replay.REGISTER_KEY)


@unittest.skipUnless(ORIGINALS, "Set LEMGOGLEIF_ORIGINALS to the retained official files")
class ExactSourceTests(unittest.TestCase):
    def test_both_exact_api_capture_sets_and_single_authority_dictionary(self):
        orig = Path(ORIGINALS)
        report = json.loads((HERE / "receipt.json").read_text())
        self.assertEqual(replay.replay(orig), report)
        with tempfile.TemporaryDirectory() as workspace:
            temp = Path(workspace)
            for name in replay.SOURCES:
                source = orig / (name if name.endswith(".csv") else name.replace(".json", ".second.json"))
                (temp / name).symlink_to(source)
            self.assertEqual(replay.replay(temp), report)

    def test_later_parent_and_duesseldorf_are_not_the_exact_record(self):
        data = json.loads((Path(ORIGINALS) / "lemgo.json").read_text())
        for admitted in ("register-key", "parent-link"):
            with self.subTest(admitted=admitted):
                tampered = copy.deepcopy(data)
                if admitted == "register-key":
                    tampered["data"]["attributes"]["entity"]["registeredAs"] = "HRB 65801"
                    pattern = "wrong register identity"
                else:
                    tampered["data"]["relationships"]["direct-parent"]["links"]["related"] = "https://example.invalid"
                    pattern = "reporting-exception link only"
                with self.assertRaisesRegex(ValueError, pattern):
                    replay.entity_record(tampered)
