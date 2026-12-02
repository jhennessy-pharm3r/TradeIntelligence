from io import BytesIO
import json
import os
from pathlib import Path
import re
import unittest
from unittest.mock import Mock, patch

from replay import (HERE, ROOT, RELEASE, RELEASE_PATH, RELEASE_REF, catalogue_coverage, build,
                    pinned_json, read_historical_release, tfda_disposition)

RX = re.compile("[0-9a-f]{64}")


class Disposition(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.receipt = json.loads((HERE/"receipt.json").read_bytes())

    def test_exclusive_disposition_counts_reconcile(self):
        catalogue = self.receipt["catalogue"]
        for group in ["datedDiscoveryRows", "usMasterRows"]:
            result = catalogue[group]
            classified = sum(n for key, n in result.items()
                             if key == "exactFileRefPageInRelease" or key.endswith("NoPromotion"))
            self.assertEqual(result["rows"], classified)
        self.assertEqual(catalogue["datedDiscoveryRows"]["rows"], 564)
        self.assertEqual(catalogue["usMasterRows"]["rows"], 129)
        s = self.receipt["sds"]
        self.assertEqual(s["notIndividuallyProbedByThatCheck"], 72)
        self.assertEqual(s["frozenIndexStringsExactlyProbed"]+s["notIndividuallyProbedByThatCheck"], 73)
        self.assertEqual(s["historicallyProbedExactStringsAcrossAllSelectors"],
                         s["frozenIndexStringsExactlyProbed"]+s["controlStringsOutsideIndexExactlyProbed"])
        self.assertEqual(s["verifiedIndividualOriginals"], 0)
        t = self.receipt["tfdaAdministrativeDisposition"]
        self.assertEqual(t["exactReportedManufacturerRows"], t["priorQualifiedInstrumentRows"]+t["otherRowsUnassessedForAdmission"])
        self.assertEqual(t["exactReportedManufacturerFullLicenseIds"],
                         t["priorQualifiedInstrumentFullLicenseIds"]+t["otherFullLicenseIdsUnassessedForAdmission"])

    def test_pointer_match_does_not_accept_ref_only_wrong_page_or_suffix(self):
        h, other = "a"*64, "c"*64
        claim = {"sourceId":"allowed", "relatedKey":"01234", "originalId":"01234", "catalogueScope":{"pdfPages":[7]}}
        sources = {"allowed":{"sha256":h,"accessMethod":"original-bytes"}}
        # Fixtures lack source names, descriptions and other technical fields.
        items = [{"source_pdf_sha256":x, "source_page":y, "reference_number":z}
                 for x,y,z in [(h,7,"01234"), (h,8,"01234"), (h,7,"01235"), (other,7,"01234"), (h,7,"01234-X")]]
        result = catalogue_coverage(items, [claim], sources)
        self.assertEqual({v for k,v in result.items() if k.endswith("NoPromotion") or k=="exactFileRefPageInRelease"},{1})

    def test_public_receipt_is_only_counts_and_provenance(self):
        r = self.receipt
        self.assertEqual(r["newCanonicalAdmissions"], 0)
        self.assertEqual(r["releaseSha256"], RELEASE)
        for section in ("ordinaryHardware", "sds", "tfdaAdministrativeDisposition"):
            self.assertTrue(all(type(v) is int and v >= 0 for v in r[section].values()))
        self.assertTrue(all(RX.fullmatch(v) for v in r["upstreamFileFingerprints"].values()))
        catalogue = r["catalogue"]
        for group in ("datedDiscoveryRows", "usMasterRows"):
            self.assertTrue(all(type(v) is int and v >= 0 for v in catalogue[group].values()))

    def test_changed_source_bytes_rejected_before_projection(self):
        with self.assertRaisesRegex(ValueError,"Unexpected JSON bytes"):
            pinned_json(b"{}", RELEASE)
        bogus = Mock(spec=Path)
        bogus.open.return_value = BytesIO(b"there are no archive bytes in this fixture")
        with self.assertRaisesRegex(ValueError,"Unexpected Taiwan FDA archive SHA-256"):
            tfda_disposition(bogus, {})

    def test_historical_input_rejects_wrong_bytes_before_any_fallback(self):
        wrong = Mock(spec=Path)
        wrong.read_bytes.return_value = b'{"claims":[{}]}'
        with patch("replay.subprocess.check_output") as git:
            with self.assertRaisesRegex(ValueError, "Unexpected historical release SHA-256"):
                read_historical_release(ROOT, wrong)
            git.assert_not_called()

    def test_default_selector_reads_exact_git_object_and_checks_digest(self):
        with patch("replay.subprocess.check_output", return_value=b"{}") as git:
            with self.assertRaisesRegex(ValueError, "Unexpected historical release SHA-256"):
                read_historical_release(ROOT)
            git.assert_called_once()
            self.assertEqual(git.call_args.args[0],
                             ["git", "-C", str(ROOT), "show", f"{RELEASE_REF}:{RELEASE_PATH}"])
        with patch("replay.subprocess.check_output", side_effect=OSError):
            with self.assertRaisesRegex(ValueError, "Historical release Git object is unavailable"):
                read_historical_release(ROOT)

    @unittest.skipUnless(all(os.getenv(k) for k in ["DISPOSITION_UPSTREAM","DISPOSITION_TFDA_FIRST","DISPOSITION_TFDA_SECOND"]),
                         "independent original archives and upstream Git unavailable to offline default tests")
    def test_exact_frozen_originals_replay_receipt(self):
        result = build(*[Path(os.environ[k]) for k in ["DISPOSITION_UPSTREAM","DISPOSITION_TFDA_FIRST","DISPOSITION_TFDA_SECOND"]])
        self.assertEqual(result, self.receipt)

    @unittest.skipUnless(all(os.getenv(k) for k in ["DISPOSITION_UPSTREAM","DISPOSITION_TFDA_FIRST",
                                                    "DISPOSITION_TFDA_SECOND","DISPOSITION_CURRENT_ROOT"]),
                         "integration replay requires retained originals and the current 122-finding checkout")
    def test_current_checkout_replays_only_the_immutable_archived_release(self):
        inputs = [Path(os.environ[k]) for k in ["DISPOSITION_UPSTREAM","DISPOSITION_TFDA_FIRST","DISPOSITION_TFDA_SECOND"]]
        root = Path(os.environ["DISPOSITION_CURRENT_ROOT"])
        current = root/RELEASE_PATH
        live = pinned_json(current.read_bytes(), "ce78d4e9a1db6e8b9040de3550693e6165c41e178059b5b5f9d94bc148d990d9")
        self.assertEqual((len(live["claims"]), len(live["sources"])), (122, 50))
        archived = read_historical_release(root)
        self.assertEqual((len(archived["claims"]), len(archived["sources"])), (110, 40))
        self.assertEqual(build(*inputs, root=root), self.receipt)
        with self.assertRaisesRegex(ValueError, "Unexpected historical release SHA-256"):
            build(*inputs, root=root, historical_file=current)
