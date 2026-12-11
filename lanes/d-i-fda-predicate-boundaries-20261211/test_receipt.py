import csv
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import unittest
from zipfile import ZipFile

RECEIPT = json.loads(Path(__file__).with_name("receipt.json").read_text())

class FdaPredicateReceiptTest(unittest.TestCase):
    def test_roles_remain_distinct(self):
        links = {r["submission"]: r["predicate"] for r in RECEIPT["comparisons"]}
        self.assertEqual(links, {"K061805": "K990302", "K211485": "K003870"})
        instruments = RECEIPT["separateInstrumentMentions"]["filedNumbers"]
        self.assertEqual(len(set(instruments)), 6)
        self.assertTrue(set(links.values()).isdisjoint(instruments))
        self.assertEqual(RECEIPT["runtimeChanges"], 0)

    @unittest.skipUnless(os.environ.get("FDA_PMN96_ARCHIVE"), "set pinned FDA archive path")
    def test_archive_roles_and_dates(self):
        path = Path(os.environ["FDA_PMN96_ARCHIVE"])
        pin = RECEIPT["premarketArchive"]
        self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), pin["sha256"])
        witnessed = set()
        with ZipFile(path) as z:
            with z.open(pin["member"]) as f:
                for ix, r in enumerate(csv.DictReader(io.TextIOWrapper(f, encoding="cp1252"), delimiter="|"), start=2):
                    for item in RECEIPT["comparisons"]:
                        if ix != item["predicateArchiveRow"]:
                            continue
                        self.assertEqual(r["KNUMBER"], item["predicate"])
                        witnessed.add(r["KNUMBER"])
                        self.assertEqual(" ".join(r["APPLICANT"].split()), item["predicateApplicantAsFiled"])
                        self.assertEqual(r["DECISIONDATE"], "/".join(item["predicateDecisionDate"].split("-")[1:]+item["predicateDecisionDate"].split("-")[:1]))
                        self.assertEqual(r["PRODUCTCODE"], item["predicateProductCode"])

        self.assertEqual(witnessed, {x["predicate"] for x in RECEIPT["comparisons"]})

    @unittest.skipUnless(os.environ.get("FDA_REVIEW_PDF_DIR"), "set directory containing the pinned original FDA review PDFs")
    def test_review_pages(self):
        base = Path(os.environ["FDA_REVIEW_PDF_DIR"])
        def extract(path, a, b):
            return subprocess.check_output(["pdftotext", "-layout", "-f", str(a), "-l", str(b), str(path), "-"], text=True)
        for x in RECEIPT["comparisons"]:
            path = base / (x["submission"]+".pdf")
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), x["reviewSha256"])
            lo, hi = x["physicalPages"][0], x["physicalPages"][-1]
            text = extract(path, lo, hi)
            self.assertRegex(text, r"(?i)predicate")
            self.assertIn(x["predicate"], text)
        analyzer = RECEIPT["separateInstrumentMentions"]
        page = extract(base/(analyzer["submission"]+".pdf"), analyzer["physicalPage"], analyzer["physicalPage"])
        self.assertEqual(set(re.findall(r"\bK\d{6}\b", page)) & set(analyzer["filedNumbers"]), set(analyzer["filedNumbers"]))
