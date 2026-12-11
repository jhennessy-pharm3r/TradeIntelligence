import csv
import hashlib
import io
import json
import os
from zipfile import ZipFile
import unittest
from collections import Counter
from pathlib import Path

R = json.loads(Path(__file__).with_name("receipt.json").read_text())

class OutsideListingEvidence(unittest.TestCase):
    def test_source_pins(self):
        self.assertEqual(R["packageDate"], "2026-12-07")
        for s in R["sourceFiles"]:
            self.assertRegex(s["sha256"], r"^[a-f0-9]{64}$")
            self.assertRegex(s["memberSHA256"], r"^[a-f0-9]{64}$")
            self.assertRegex(s["crc32"], r"^[a-f0-9]{8}$")
        self.assertIn("registration_listing", {s["table"] for s in R["sourceFiles"]})

    def test_exact_scope(self):
        rows = R["outsideRows"]
        self.assertEqual(Counter(row["outsideFEI"] for row in rows), {"1181121": 1, "3001644026": 3, "3006198300": 5})
        self.assertEqual(len({row["outsideListing"] for row in rows}), 9)
        for r in rows:
            self.assertRegex(r["filedApplication"], r"^K\d{6}$")
            self.assertTrue(r["scopedListings"])
            self.assertNotIn(r["outsideListing"], {s["id"] for s in r["scopedListings"]})
            self.assertTrue(r["filedRoles"])

    @unittest.skipUnless(os.environ.get("FDA_OUTSIDE_ARCHIVES"), "set original FDA ZIP directory")
    def test_native_rows(self):
        base = Path(os.environ["FDA_OUTSIDE_ARCHIVES"])
        targets = {
            "Registration": ({r["outsideRegistrationRow"] for r in R["outsideRows"]}, "cp1252"),
            "registration_listing": ({ix for r in R["outsideRows"] for ix in [r["outsideListingRow"], *[s["row"] for s in r["scopedListings"]]]}, "utf-8-sig"),
        }
        rows_by = {}
        for table, (ids, encoding) in targets.items():
            pin = next(s for s in R["sourceFiles"] if s["table"] == table)
            path = base / (table + ".zip")
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), pin["sha256"])
            with ZipFile(path) as z, z.open(pin["member"]) as f:
                rows_by[table] = {n: row for n, row in enumerate(csv.DictReader(io.TextIOWrapper(f, encoding=encoding), delimiter="|"), 2) if n in ids}
            self.assertEqual(set(rows_by[table]), ids)
        for item in R["outsideRows"]:
            reg = rows_by["Registration"][item["outsideRegistrationRow"]]
            self.assertEqual(reg["FEI_NUMBER"], item["outsideFEI"])
            self.assertEqual(reg["NAME"], item["outsideFiledName"])
            for id_key, number in [(item["outsideListing"], item["outsideListingRow"]), *[(x["id"], x["row"]) for x in item["scopedListings"]]]:
                row = rows_by["registration_listing"][number]
                self.assertEqual(row["REGISTRATION_LISTING_ID"], id_key)
                self.assertEqual(row["PREMARKET_SUBMISSION_NUMBER"], item["filedApplication"])

    def test_not_claimed_as_ownership_or_runtime(self):
        self.assertEqual(R["runtimeRows"], 0)
        for word in ("ownership", "trading partner", "device equivalence", "imports"):
            self.assertIn(word, R["scope"])
        stage = next(r for r in R["outsideRows"] if r["outsideListing"] == "360686")
        self.assertEqual((stage["outsideFEI"], stage["filedApplication"]), ("3001644026", "K993332"))
        self.assertIn("143997", {s["id"] for s in stage["scopedListings"]})
