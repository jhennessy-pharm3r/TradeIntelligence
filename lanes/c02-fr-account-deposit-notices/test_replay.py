import copy
import json
import os
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from replay import BIO, DETAIL, FIELDS, HERE, HGD, TARGETS, endpoint, project, replay

RECEIPT = json.loads((HERE / "receipt.json").read_text())


def fixture(siren):
    rows = []
    for number, (close, key) in enumerate(TARGETS[siren].items()):
        notice = next(row for row in RECEIPT["notices"] if row["noticeId"] == key)
        rows.append({"id": key, "parution": notice["bulletinNumber"], "dateparution": notice["noticePublicationDate"],
                     "numeroannonce": notice["noticeNumber"], "typeavis": "annonce", "familleavis": "dpc", "registre": [siren],
                     "depot": json.dumps({"dateCloture": close, "typeDepot": "Comptes annuels et rapports"}),
                     "url_complete": DETAIL + key})
    for n in range(4 - len(rows)):
        key = "C20240182" + str(91000 + n)
        rows.append({"id": key, "parution": "20240182", "dateparution": "2024-09-19", "numeroannonce": 91000 + n,
                     "typeavis": "annonce", "familleavis": "dpc", "registre": [siren],
                     "depot": '{"dateCloture":"2022-12-31","typeDepot":"Comptes annuels et rapports"}',
                     "url_complete": DETAIL + key})
    return {"total_count": len(rows), "results": rows}


class BodaccDepositReplay(unittest.TestCase):
    def test_original_pairs(self):
        arg = os.environ.get("BODACC_DEPOSIT_ORIGINALS")
        if not arg:
            self.skipTest("retained captures not supplied")
        a, b = map(Path, arg.split(os.pathsep))
        self.assertEqual(replay(a), RECEIPT)
        self.assertEqual(replay(b), RECEIPT)
        for siren in TARGETS:
            name = f"bodacc-{siren}.json"
            self.assertEqual((a / name).read_bytes(), (b / name).read_bytes())

    def test_exact_issuer_notice_dates_not_ownership_or_financial_contents(self):
        self.assertEqual(project(fixture(HGD), HGD) + project(fixture(BIO), BIO), RECEIPT["notices"])
        for row in RECEIPT["notices"]:
            self.assertEqual(set(row), {"siren", "fiscalCloseAsFiled", "noticePublicationDate", "noticeId",
                                        "bulletinNumber", "noticeNumber", "noticeType", "officialNoticeUrl"})
        self.assertEqual(RECEIPT["coverage"]["verifiedOwnershipEdges"], 0)
        self.assertEqual(RECEIPT["coverage"]["verifiedINPIAccountBodies"], 0)

    def test_query_server_side_excludes_raw_addresses_people_and_content(self):
        for siren in TARGETS:
            query = parse_qs(urlsplit(endpoint(siren)).query)
            self.assertEqual(query["select"], [FIELDS])
            self.assertEqual(query["limit"], ["20"])
            self.assertIn('registre = "' + siren + '"', query["where"][0])
            self.assertIn('familleavis = "dpc"', query["where"][0])

    def test_bogus_keys_non_target_scope_and_deposit_kind_fail_closed(self):
        for key, bad in (("registre", [BIO]), ("parution", "20250129"), ("id", "C202501266860"),
                         ("typeavis", "rectificatif"), ("familleavis", "modification"),
                         ("depot", '{"dateCloture":"2024-12-31","typeDepot":"other"}')):
            fake = fixture(HGD)
            fake["results"][0][key] = bad
            with self.subTest(key=key), self.assertRaises(ValueError):
                project(fake, HGD)
        fake = fixture(HGD)
        fake["results"][3] = copy.deepcopy(fake["results"][0])
        with self.assertRaises(ValueError):
            project(fake, HGD)

    def test_bad_chronology_unexpected_fields_and_missing_notices_fail_closed(self):
        for key, value in (("dateparution", "2024-12-31"), ("listepersonnes", "SYNTHETIC-NOT-ADMITTED")):
            fake = fixture(HGD)
            fake["results"][0][key] = value
            with self.subTest(key=key), self.assertRaises(ValueError):
                project(fake, HGD)
        fake = fixture(HGD)
        fake["results"].pop()
        with self.assertRaises(ValueError):
            project(fake, HGD)
