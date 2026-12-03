"""Offline synthetic tests; no publisher calls or original archive rows."""
import csv
import io
import json
import tempfile
import unittest
import urllib.error
import zipfile
from pathlib import Path
from unittest.mock import patch

import recheck


MONTH = "2021-07"
URL = recheck.SHIP + "Shipment-Details-" + MONTH + ".zip"
HEADER = ("Entry/DOC/Line", "Manufacturer FEI Number", "Manufacturer Legal Name",
          "Filer FEI Number", "Filer Legal Name", "Product Code", "Country Of Origin")
M_SELECTED, F_SELECTED = sorted(recheck.KNOWN)[:2]
M_CANDIDATE, F_CANDIDATE = sorted(recheck.CANDIDATES)[:2]


class Response(io.BytesIO):
    status = 200

    def __init__(self, payload, length=None):
        super().__init__(payload)
        self.headers = {} if length is None else {"Content-Length": str(length)}
        self.reads = 0

    def geturl(self):
        return URL

    def read(self, size=-1):
        self.reads += 1
        return super().read(size)


def csv_bytes(rows):
    stream = io.StringIO(newline="")
    writer = csv.writer(stream)
    writer.writerow(HEADER)
    writer.writerows(rows)
    return stream.getvalue().encode()


def zip_bytes(rows, damaged_second=False, invalid_directory=False):
    if invalid_directory:
        return b"not a valid archive"
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_STORED) as z:
        z.writestr("WEEK - 29.csv", csv_bytes(rows))
        if damaged_second:
            z.writestr("WEEK - 30.csv", csv_bytes(
                [("synthetic-crc-victim", M_SELECTED, "", F_SELECTED, "", "AA1", "US")]))
    data = output.getvalue()
    if damaged_second:
        # Flip one stored payload byte after the CRC was written. The first
        # member is intact and would otherwise contribute selected counts.
        data = data.replace(b"synthetic-crc-victim", b"synthetic-crc-Victim")
    return data


def fixture_rows():
    return [
        ("synthetic-key-1", M_SELECTED, "STAGO alias", F_SELECTED, "", "AA1", "US"),
        ("synthetic-key-1", M_CANDIDATE, "", "", "HEMOSONICS fictional", "AA2", "FR"),
        ("synthetic-key-3", "", "LABORATOIRE STAGO fictional", F_CANDIDATE, "", "AA3", "DE"),
        ("synthetic-key-4", "", "Unmatched role", F_SELECTED, "", "AA4", "US"),
        ("synthetic-key-5", M_SELECTED, "", "", "Unmatched role", "AA1", "US"),
        ("synthetic-key-6", "", "Unmatched role", "", "Unmatched role", "AA5", "US"),
        ("synthetic-key-7", M_SELECTED),  # Too short; neither role is screened.
    ]


class ReceiptTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)

    def assert_held(self, result):
        self.assertEqual(result["state"], "unavailable_or_validation_failed")
        self.assertIsNone(result["observedCount"])
        for forbidden in ("counts", "roleScreen", "members", "groups",
                          "selectedDistinctBusinessKeyCount", "selectedDistinctPayloadRows"):
            self.assertNotIn(forbidden, result)

    def get_archive(self, raw):
        with patch.object(recheck.OPENER, "open", return_value=Response(raw, len(raw))) as opened:
            result = recheck.scan_gap(MONTH, self.root)
            opened.assert_called_once()
        return result

    def budget(self, response, kind, limit, observed, times=None):
        with patch.object(recheck.OPENER, "open", return_value=response) as opened:
            with patch.object(recheck.time, "monotonic", side_effect=times,
                              return_value=0):
                with self.assertRaises(recheck.DownloadBudgetError) as exc:
                    recheck.download(URL, self.root / "test.zip", max_bytes=4, max_seconds=2)
        opened.assert_called_once()
        result = recheck.failure(URL, exc.exception, stage="transfer")
        self.assert_held(result)
        self.assertEqual((result["failureStage"], result["failureReason"], result["httpStatus"]),
                         ("transfer", kind, 200))
        self.assertEqual((result["budgetLimit"], result["budgetObserved"]), (limit, observed))
        self.assertNotIn("downloadReceipt", result)

    def test_declared_byte_cap_stops_without_reading(self):
        response = Response(b"abcde", 5)
        self.budget(response, "declared-byte-limit", 4, 5)
        self.assertEqual(response.reads, 0)

    def test_streamed_byte_cap_is_distinct_from_declared(self):
        self.budget(Response(b"abcde"), "streamed-byte-limit", 4, 5)

    def test_elapsed_cap_when_transferred_bytes_are_under_bound(self):
        self.budget(Response(b"abc"), "elapsed-time-limit", 2, 2.25, [0, 2.25])

    def test_elapsed_cap_even_if_deadline_passes_after_last_data_block(self):
        self.budget(Response(b"abc", 3), "elapsed-time-limit", 2, 2.25, [0, 1, 2.25])

    def test_403_is_one_attempt_held_and_unknown(self):
        err = urllib.error.HTTPError(URL, 403, "Forbidden", None, None)
        with patch.object(recheck.OPENER, "open", side_effect=err) as opened:
            result = recheck.scan_gap(MONTH, self.root)
        opened.assert_called_once()
        self.assert_held(result)
        self.assertEqual((result["failureStage"], result["failureReason"], result["httpStatus"]),
                         ("transfer", "http-response-error", 403))
        self.assertNotIn("downloadReceipt", result)

    def test_request_timeout_is_not_budget_elapsed(self):
        err = urllib.error.URLError(TimeoutError("connection timed out"))
        with patch.object(recheck.OPENER, "open", side_effect=err) as opened:
            result = recheck.scan_gap(MONTH, self.root)
        opened.assert_called_once()
        self.assert_held(result)
        self.assertEqual((result["failureStage"], result["failureReason"], result["httpStatus"]),
                         ("transfer", "request-timeout", None))

    def test_crc_failure_keeps_complete_transfer_but_no_counts_for_any_member(self):
        raw = zip_bytes(fixture_rows(), damaged_second=True)
        result = self.get_archive(raw)
        self.assert_held(result)
        self.assertEqual((result["failureStage"], result["failureReason"], result["httpStatus"]),
                         ("archive-validation", "archive-member-crc32-mismatch", 200))
        self.assertEqual(result["failedMemberIndex"], 2)
        self.assertEqual(result["downloadReceipt"]["bytes"], len(raw))
        self.assertEqual(result["downloadReceipt"]["sha256"], recheck.digest(raw))
        self.assertNotIn("synthetic-", json.dumps(result))

    def test_invalid_zip_is_not_crc_mismatch(self):
        result = self.get_archive(zip_bytes([], invalid_directory=True))
        self.assert_held(result)
        self.assertEqual((result["failureStage"], result["failureReason"]),
                         ("archive-validation", "archive-validation-failed"))
        self.assertNotIn("failedMemberIndex", result)

    def test_all_malformed_rows_do_not_certify_zero(self):
        result = self.get_archive(zip_bytes([("malformed",)]))
        self.assert_held(result)
        self.assertIn("No structurally valid data rows", result["message"])

    def test_roles_partition_screened_rows_without_losing_overlaps(self):
        result = self.get_archive(zip_bytes(fixture_rows()))
        self.assertEqual(result["state"], "original-archive-screened")
        missing = {"selected-fei": 2, "identity-review-fei": 1, "name-lead": 1, "no-match": 2}
        roles = result["roleScreen"]
        self.assertEqual(roles["manufacturer"], missing)
        self.assertEqual(roles["filer"], missing)
        self.assertEqual(roles["screenedOccurrences"], 6)
        self.assertEqual(roles["rejectedOccurrences"], 1)
        self.assertEqual(roles["bothRoles"], 3)
        self.assertEqual(roles["eitherRole"], 5)
        self.assertEqual(sum(p["occurrences"] for p in roles["rolePairCounts"]), 6)
        self.assertIn({"manufacturerTier": "identity-review-fei", "filerTier": "name-lead",
                       "occurrences": 1}, roles["rolePairCounts"])
        self.assertEqual(result["counts"], {
            "scanned": 7, "rejected": 1, "unmatched": 1, "known-manufacturer-fei": 2,
            "candidate-manufacturer-fei": 1, "manufacturer-name-lead": 1,
            "filer-role-lead-only": 1,
        })
        self.assertEqual(sum(row[-1] for row in result["groups"]), 5)
        self.assertEqual(result["selectedDistinctBusinessKeyCount"], 4)
        self.assertEqual(result["selectedDistinctPayloadRows"], 5)
        receipt = json.dumps(result)
        for hidden in ("synthetic-key-", F_SELECTED, F_CANDIDATE, "HEMOSONICS fictional"):
            self.assertNotIn(hidden, receipt)

    def test_valid_scope_can_observe_zero_matching_rows(self):
        result = self.get_archive(zip_bytes([("synthetic-zero", "", "", "", "", "AA5", "US")]))
        self.assertEqual(result["state"], "original-archive-screened")
        self.assertEqual(result["roleScreen"]["screenedOccurrences"], 1)
        self.assertEqual(result["roleScreen"]["eitherRole"], 0)
        self.assertEqual(result["groups"], [])


if __name__ == "__main__":
    unittest.main()
