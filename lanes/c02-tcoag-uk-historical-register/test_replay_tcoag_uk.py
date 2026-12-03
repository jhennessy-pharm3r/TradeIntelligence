import json
import os
import unittest
from pathlib import Path

from replay_tcoag_uk import HERE, NAME, PEER, PEER_NAME, PREVIOUS, TARGET, SOURCES, reconcile, replay

RECEIPT = json.loads((HERE/"receipt.json").read_bytes())


def company(name=NAME,number=TARGET):
    return f'<h1>{name}</h1><p id="company-number">Company number {number}</p>'


def dummy_sources():
    return {
      "overview.html":company()+
        '<dd id="company-status">Dissolved</dd><dd id="cessation-date">24 December 2013</dd>'+
        '<dd id="company-creation-date">2 September 2002</dd><table id="previousNameTable">'+
        '<tr><td id="previous-name-1">'+PREVIOUS+'</td><td id="previous-date-1">02 Sep 2002 - 09 Jun 2010</td></tr>'+
        '</table><div>excluded-private-fixture</div>',
      "history.html":company()+
        '<tr><td>09 Jun 2010</td><td>RESOLUTIONS</td><td>Resolutions RES15 ‐ Change company name resolution on 2010-05-04</td></tr>'+
        '<tr><td>09 Jun 2010</td><td>CONNOT</td><td>Change of name notice</td></tr>'+
        '<tr><td>10 Sep 2013</td><td>GAZ1(A)</td><td>First Gazette notice for voluntary strike-off</td></tr>'+
        '<tr><td>24 Dec 2013</td><td>GAZ2(A)</td><td>Final Gazette dissolved via voluntary strike-off</td></tr>',
      "peer.html":company(PEER_NAME,PEER),
      "closing.html":"Press Release dated May 5, 2010 ... announced that it had closed its deal to dispose of its coagulation business to the Stago Group",
      "july.html":"Press Release dated July 29, 2010 Quarter 2 Results ... divestiture of the coagulation product line which was effective from 30 April 2010 ... at the end of the first month of the quarter — 30 April 2010",
      "fy2010.html":"For the fiscal year ended December 31, 2010 ... unutilised net operating losses in France, Germany and UK were transferred to Diagnostica Stago on April 30, 2010 following their purchase of Trinity Biotech S.à.r.l., Trinity Biotech GmbH and Trinity Biotech (UK Sales) Limited respectively.",
    }


class TcoagUKReplayTests(unittest.TestCase):
    def setUp(self):
        self.pages = dummy_sources()

    def test_separate_legal_unit_and_event_clocks(self):
        result = reconcile(self.pages)
        self.assertEqual(result, {key:RECEIPT[key] for key in result})
        self.assertNotIn("excluded-private-fixture", json.dumps(result))
        self.assertNotEqual(result["ukRegister"]["companyNumber"],result["distinctPeerControl"]["companyNumber"])
        self.assertIsNone(result["sellerReportedContext"]["exactUKShareTransferOrLegalClosingDate"])
        self.assertIsNone(result["sellerReportedContext"]["exactUKBuyerIdentifier"])

    def test_number_and_name_must_coincide_in_both_peers(self):
        self.pages["peer.html"] = company(PEER_NAME,TARGET)
        with self.assertRaisesRegex(ValueError,"exact company identity"):
            reconcile(self.pages)
        self.pages["peer.html"] = company(PEER_NAME,PEER)
        self.pages["overview.html"] = self.pages["overview.html"].replace(NAME,PEER_NAME)
        with self.assertRaisesRegex(ValueError,"exact company identity"):
            reconcile(self.pages)

    def test_resolution_date_cannot_be_replaced_by_notice_date(self):
        self.pages["history.html"] = self.pages["history.html"].replace("2010-05-04","2010-06-09")
        with self.assertRaisesRegex(ValueError,"filing anchor: RESOLUTIONS"):
            reconcile(self.pages)

    def test_first_notice_is_not_final_or_duplicated(self):
        self.pages["history.html"] = self.pages["history.html"].replace("GAZ2(A)","GAZ1(A)")
        with self.assertRaisesRegex(ValueError,"filing anchor: GAZ2"):
            reconcile(self.pages)
        history = dummy_sources()["history.html"]
        self.pages["history.html"] = history+history[history.index("<tr>"):]
        with self.assertRaisesRegex(ValueError,"filing anchor"):
            reconcile(self.pages)

    def test_tax_date_does_not_substitute_seller_reported_effective_date(self):
        self.pages["july.html"] = self.pages["july.html"].replace("which was effective from 30 April","which was effective from 29 April")
        with self.assertRaisesRegex(ValueError,"July scoped effective-date"):
            reconcile(self.pages)
        self.pages["july.html"] = dummy_sources()["july.html"]
        self.pages["fy2010.html"] = self.pages["fy2010.html"].replace("unutilised net operating losses","different matter")
        with self.assertRaisesRegex(ValueError,"tax-transfer"):
            reconcile(self.pages)

    def test_exact_set_and_both_original_replays(self):
        self.assertEqual({x["fileName"] for x in RECEIPT["originals"]},set(SOURCES))
        del self.pages["peer.html"]
        with self.assertRaisesRegex(ValueError,"exact capture set"):
            reconcile(self.pages)
        paths = os.getenv("TCOAG_UK_ORIGINALS")
        if not paths:
            self.skipTest("No original capture directories provided")
        for directory in paths.split(os.pathsep):
            self.assertEqual(replay(Path(directory)), RECEIPT)
