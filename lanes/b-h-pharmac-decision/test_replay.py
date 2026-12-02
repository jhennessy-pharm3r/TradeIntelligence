from copy import deepcopy
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import unittest
from replay import RECEIPT, read, replay, verify_metadata

BASE = json.loads(RECEIPT.read_text())
PROPOSAL = """<h1>Proposal to list medical devices supplied by Diagnostica Stago Pty Ltd</h1>
<time datetime="2024-06-13" class="date-large">13 June 2024</time>
<p>Consultation closes at 4 pm on Thursday, 25 July 2024</p>
<h2>What would the effect be?</h2><p>From 1 October 2024 under the proposed national agreement.</p>
<p>This would not be for sole supply.</p><p>Last updated: 12 June 2024</p>"""
DECISION = """<h1>Decision to list medical devices supplied by Diagnostica Stago Pty Limited</h1>
<time datetime="2024-09-24" class="date-large">24 September 2024</time>
<h2>What&nbsp;we’re&nbsp;doing</h2>
<p>Notice of approval of a listing agreement amendment with Diagnostica Stago Pty Limited.</p>
<p>Part III of Section H of the Pharmaceutical Schedule from 1 October 2024; not for sole supply.</p>
<h2>Any changes to the original proposal?</h2><p>See the
<a href="/news-and-resources/consultations-and-decisions/proposal-to-list-medical-devices-supplied-by-diagnostica-stago-pty-ltd">proposal</a>
dated 13 June 2024.</p><p>Last updated: 13 September 2024</p>"""
RIGHTS = """<a href="https://creativecommons.org/licenses/by/4.0/">Attribution (CC-BY) 4.0 International Licence</a>
<p>Does not apply to material copyrighted by a third party.</p>"""


class Replay(unittest.TestCase):
    def test_pin_and_metadata_on_minimal_fixture(self):
        data = deepcopy(BASE)
        with TemporaryDirectory() as d:
            d = Path(d)
            for where, markup in [(data["proposal"], PROPOSAL), (data["decision"], DECISION), (data["licence"], RIGHTS)]:
                pin = where["source"]
                b = markup.encode()
                (d / pin["file"]).write_bytes(b)
                pin.update(bytes=len(b), sha256=sha256(b).hexdigest())
            self.assertEqual(replay(d, data), {"originalsVerified": 3, "administrativeNotices": 2, "listingProcesses": 1})
            f = d / data["decision"]["source"]["file"]
            f.write_bytes(f.read_bytes().replace(b"24 September", b"25 September"))
            with self.assertRaisesRegex(ValueError, "digest mismatch"):
                replay(d, data)

    def test_footer_not_interchangeable_with_page_or_listing_date(self):
        data = deepcopy(BASE)
        data["decision"]["pageDate"] = data["decision"]["footerDate"]
        with self.assertRaisesRegex(ValueError, "labelled page date"):
            verify_metadata(PROPOSAL, DECISION, RIGHTS, data)
        data = deepcopy(BASE)
        data["decision"]["listingDateAsAnnounced"] = data["decision"]["pageDate"]
        with self.assertRaisesRegex(ValueError, "original announced listing date"):
            verify_metadata(PROPOSAL, DECISION, RIGHTS, data)

    def test_different_printed_supplier_not_linked_by_similarity(self):
        with self.assertRaisesRegex(ValueError, "source supplier label"):
            verify_metadata(PROPOSAL, DECISION.replace("Stago Pty Limited", "Stago NZ Limited"), RIGHTS, BASE)
        with self.assertRaisesRegex(ValueError, "explicit proposal link"):
            verify_metadata(PROPOSAL, DECISION.replace("supplied-by-diagnostica-stago", "supplied-by-other"), RIGHTS, BASE)

    def test_solo_supply_does_not_pass(self):
        with self.assertRaisesRegex(ValueError, "non-exclusive scope"):
            verify_metadata(PROPOSAL, DECISION.replace("not for sole supply", "sole supply"), RIGHTS, BASE)

    def test_different_rights_and_origin_do_not_pass(self):
        with self.assertRaisesRegex(ValueError, "issuer attribution and third-party exclusions"):
            verify_metadata(PROPOSAL, DECISION, RIGHTS.replace("third party", "Pharmac"), BASE)
        with self.assertRaisesRegex(ValueError, "unexpected source host"):
            read(Path(), {**BASE["proposal"]["source"], "url": "https://example.org/restore"})
