from dataclasses import dataclass
import json
import os
from pathlib import Path
import tempfile
import unittest

import replay


ORIGINALS = os.environ.get("MDEL_PROVENANCE_ORIGINALS")


class SourceQuestionTests(unittest.TestCase):
    def test_exact_final_instrument_only(self):
        check = replay.observation
        for day in ("2026-06-17", "2026-10-29", "2026-11-30", "2026-12-01", "2026-12-02"):
            with self.subTest(day=day):
                self.assertEqual(check("establishment-record", "gazette-final", day),
                                 "instrument-commencement-source")
        self.assertEqual(check("establishment-record", "gazette-final", "2026-06-04"), "insufficient")
        self.assertEqual(check("establishment-record", "gazette-final", "2026-06-16"), "insufficient")

    def test_correction_not_backdated_and_bulletins_not_equivalent_to_final_law(self):
        check = replay.observation
        self.assertEqual(check("establishment-record", "hc-earlier", "2026-10-29"),
                         "earlier-bulletin-only")
        for day in ("2026-10-30", "2026-12-01", "2026-12-02"):
            with self.subTest(day=day):
                self.assertEqual(check("establishment-record", "hc-earlier", day),
                                 "superseded-date-source")
        self.assertEqual(check("establishment-record", "hc-correction", "2026-10-29"), "insufficient")
        self.assertEqual(check("establishment-record", "hc-correction", "2026-10-30"),
                         "correction-only-not-instrument")
        self.assertEqual(check("establishment-record", "gazette-issue", "2026-12-01"), "insufficient")

    def test_wrong_grain(self):
        for witness in ("gazette-final", "hc-earlier", "hc-correction"):
            self.assertEqual(replay.observation("device-record", witness, "2026-12-01"), "wrong-grain")
        self.assertEqual(replay.observation("device", "gazette-final", "2026-12-01"), "insufficient")

    def test_unknown_inputs(self):
        for day in (None, 20261201, "2026-December-01", "20261201", "2026-02-30",
                    "2026-12-01T00:00:00Z", "2026-12-03", "2026-12-14"):
            self.assertEqual(replay.observation("establishment-record", "gazette-final", day), "insufficient")
        for witness in (None, [], "hc-guidance", "federal-law-reuse", "establishment-record", "mdall", "Gazette-Final"):
            self.assertEqual(replay.observation("establishment-record", witness, "2026-12-01"), "insufficient")

    def test_projection_does_not_become_a_licence_ledger_or_applicability_interval(self):
        receipt = json.loads(replay.RECEIPT.read_text())
        timeline = receipt["chronology"]
        self.assertEqual(timeline["instrumentCommencementOn"], "2026-12-01")
        self.assertEqual(timeline["earlierBulletinReportedCommencementOn"], "2026-12-14")
        self.assertTrue(all(timeline[k] is None for k in
                            ("licenceValidityFrom", "licenceValidityUntil", "regulationEndDate")))
        self.assertEqual(receipt["counts"]["actualLicencesOrCompanyRecords"], 0)
        self.assertEqual(receipt["counts"]["canonicalFindingsAdded"], 0)
        self.assertEqual(receipt["counts"]["publishedSourceBodies"], 0)
        self.assertEqual(receipt["held"][0]["httpStatus"], 301)
        self.assertNotIn("hc-guidance", receipt["sources"])


@dataclass
class FakeLanding:
    text: str
    links: list
    descriptions: list


@unittest.skipUnless(ORIGINALS, "set MDEL_PROVENANCE_ORIGINALS to the parent of first/repeat private captures")
class ExactReceipts(unittest.TestCase):
    def setUp(self):
        self.root = Path(ORIGINALS)
        self.receipt = json.loads(replay.RECEIPT.read_text())

    def test_replay_both_exact_capture_sets(self):
        one = replay.verify(self.root / "first", self.receipt)
        two = replay.verify(self.root / "repeat", self.receipt)
        self.assertEqual(one, two)
        self.assertEqual(one["instrumentCommencementOn"], one["correctionBulletinReportedCommencementOn"])
        self.assertEqual(one["gazetteClockAnchor"], "registration")
        self.assertEqual(one["earlierBulletinReportedAnchor"], "publication")

    def test_wrong_exact_body_fails_before_semantic_projection(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory)
            for p in (self.root / "first").glob("*.html"):
                (target / p.name).write_bytes(p.read_bytes())
            p = target / "gazette-final.html"
            p.write_bytes(p.read_bytes().replace(b"180th", b"181st", 1))
            with self.assertRaisesRegex(ValueError, r"gazette-final: not a retained exact original"):
                replay.verify(target, self.receipt)

    def test_visible_source_controls_do_not_accept_wrong_anchor_or_swapped_notice(self):
        pages = {key: replay.primary((self.root / "first" / (key+".html")).read_bytes())
                 for key in self.receipt["sources"]}
        final = pages["gazette-final"]
        wrong = FakeLanding(final.text.replace("they are registered.", "they are published.", 1),
                            final.links, final.descriptions)
        with self.assertRaisesRegex(ValueError, "section 10"):
            replay.chronology({**pages, "gazette-final": wrong})
        with self.assertRaisesRegex(ValueError, "correction bulletin"):
            replay.chronology({**pages, "hc-correction": pages["hc-earlier"]})

    def test_retrieval_variants_verified_not_republished(self):
        sources = self.receipt["sources"]
        matched = 0
        for key, spec in sources.items():
            first = (self.root / "first" / (key+".html")).read_bytes()
            repeat = (self.root / "repeat" / (key+".html")).read_bytes()
            one, two = replay.primary(first), replay.primary(repeat)
            self.assertEqual((one.text, one.links, one.descriptions), (two.text, two.links, two.descriptions))
            self.assertEqual(first.decode("utf-8", "replace").count(chr(65533)), spec["utf8ReplacementCharacters"])
            matched += first == repeat
            if first != repeat:
                a, b = first.splitlines(), repeat.splitlines()
                self.assertEqual(len(a), len(b))
                differences = [(x, y) for x, y in zip(a, b) if x != y]
                self.assertEqual(len(differences), 1)
                self.assertTrue(all(b"s.go-mpulse.net/boomerang/" in line for line in differences[0]))
        self.assertEqual(matched, 3)


if __name__ == "__main__":
    unittest.main()
