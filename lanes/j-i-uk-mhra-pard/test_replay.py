"""Replay and scope tests for the dated MHRA reference only."""
import json
import os
from pathlib import Path
import unittest
from unittest.mock import patch

from replay import (AUTHORITY, AUTHORITY_PATH, FIRST, LICENSE, PARD, PATH, TITLE, VISIBLE_UPDATE,
                    pinned, receipt, select_api, select_visible, sha)

WARNING = "Fixture text does not represent any form of accreditation or endorsement."
REGISTER = "Fixture link to PARD."
BLOCK = f"""<div><p>{WARNING}</p><h2>Fixture</h2><p>{WARNING}</p>
<h2 id="public-register-of-manufacturers">Public register of manufacturers</h2>
<p>Fixture link to <a href="{PARD}">PARD</a>.</p></div>"""
META = (f'<h1>{TITLE}</h1><dl><dt>From:</dt><dd><a href="{AUTHORITY_PATH}">{AUTHORITY}</a></dd>'
        '<dt>Published:</dt><dd>31 December 2020</dd><dt>Last updated:</dt><dd>11 November 2026</dd></dl>'
        '<dl><dt>Last updated:</dt><dd><time datetime="2026-11-11T15:21:11Z">11 November 2026</time></dd></dl>')
FULL = f'<html><body>{META}{BLOCK}<a href="{LICENSE}">Licence</a></body></html>'.encode()


def api():
    return {"title":TITLE,"base_path":PATH,"document_type":"detailed_guide","locale":"en","withdrawn_notice":{},
            "links":{"organisations":[{"title":AUTHORITY,"base_path":AUTHORITY_PATH}]},
            "first_published_at":"2020-12-31T00:00:00+00:00",
            "public_updated_at":"2026-11-11T15:21:11+00:00","updated_at":"2026-11-24T14:33:31+00:00",
            "details":{"body":BLOCK}}


class ExactMhReference(unittest.TestCase):
    def setUp(self):
        for k,v in (("DISCLAIMER_SHA",sha(WARNING.encode())),("PUBLIC_SECTION_SHA",sha(REGISTER.encode()))):
            p=patch("replay."+k,v)
            p.start()
            self.addCleanup(p.stop)

    def test_bounded_visible_facts_match_public_metadata_not_internal_update(self):
        a=api()
        dates,content=select_api(json.dumps(a).encode())
        self.assertEqual(dates,(FIRST,VISIBLE_UPDATE))
        self.assertEqual(select_visible(FULL),(dates,content))
        a["updated_at"]="2026-11-30T00:00:00+00:00"
        self.assertEqual(select_api(json.dumps(a).encode()),(dates,content))

    def test_different_guidance_dates_or_publisher_do_not_qualify(self):
        for key,value in [("public_updated_at","2026-11-24T14:33:31Z"),
                          ("first_published_at","2020-12-30T00:00:00Z"),
                          ("base_path","/wrong"),("withdrawn_notice",{"heading":"Not the checked version"}),
                          ("links",{"organisations":[{"title":"Other","base_path":AUTHORITY_PATH}]})]:
            with self.subTest(key=key),self.assertRaises(ValueError):
                select_api(json.dumps({**api(),key:value}).encode())
        for a,b in [(b'11 November 2026',b'24 November 2026'),(b'2026-11-11T',b'2026-11-24T'),
                    (AUTHORITY.encode(),b"Another publisher")]:
            with self.subTest(a=a),self.assertRaises(ValueError):
                select_visible(FULL.replace(a,b))

    def test_mismatched_or_unpinned_public_register_binding_is_rejected(self):
        for a,b in [(PARD.encode(),b'https://example.test/'),(b'public-register-of-manufacturers',b'another-section'),
                    (b'or endorsement',b'or implies approval'),(LICENSE.encode(),b'https://example.test/licence')]:
            with self.subTest(a=a),self.assertRaises(ValueError):
                select_visible(FULL.replace(a,b))

    def test_mutated_original_api_never_admitted(self):
        with self.assertRaisesRegex(ValueError,"original|bytes changed"):
            pinned(bytes(78642))


@unittest.skipUnless(os.getenv("MHRA_PARD_ORIGINALS"),"original source copies not supplied")
class ActualMhReference(unittest.TestCase):
    def test_exact_public_documents_replay_to_committed_facts_only_receipt(self):
        r=receipt(Path(os.environ["MHRA_PARD_ORIGINALS"]))
        formatted=(json.dumps(r,ensure_ascii=False,indent=2)+"\n").encode()
        self.assertEqual(formatted,Path(__file__).with_name("receipt.json").read_bytes())
        self.assertEqual(r["coverage"],{"guidancePublicationsVerified":1,"individualRegistersQueried":0,"companyOrProductClaims":0})
        self.assertEqual(r["guidanceLastUpdatedDate"],"2026-11-11")
        self.assertNotIn("effectiveDate",r)
        self.assertNotIn("currentStatus",r)
        self.assertEqual(set(r["provenance"]),{"originalContentApi","visibleGuidance","normalizedStatementSha256","reuse"})


if __name__ == "__main__":
    unittest.main()
