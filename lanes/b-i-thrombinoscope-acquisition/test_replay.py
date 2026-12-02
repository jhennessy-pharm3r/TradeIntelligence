import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from replay import (ACQUIRER, CARRY_DAY, EXACT_LINK, TARGET, US_DAY, RelevantBlocks,
                    build, legacy_scope, read_blocks, statement, timeline)


def opening(day=US_DAY, actor=ACQUIRER, wording=EXACT_LINK):
    return f"{day}, nonprojected dateline text — {actor} (DSI), {wording}."


class HistoricalAcquisition(unittest.TestCase):
    def test_source_specific_locator_accepts_only_expected_summary(self):
        p=RelevantBlocks("issuer-us.html")
        p.feed(f'<p>{opening()}</p><div class="summary">{opening()}</div>')
        statement(p.blocks,US_DAY,CARRY_DAY)
        self.assertEqual(len(p.blocks),1)
        p=RelevantBlocks("issuer-pr-carriage.html")
        p.feed(f'<p><strong>{CARRY_DAY},</strong> {ACQUIRER} (DSI), {EXACT_LINK}</p>')
        statement(p.blocks,CARRY_DAY,US_DAY)

    def test_changed_day_buyer_target_or_proposal_fails(self):
        for changed in [opening(CARRY_DAY),opening(actor="Diagnostica Stago SAS"),
                        opening(wording=EXACT_LINK.replace(TARGET,"Synapse")),
                        opening(wording=EXACT_LINK.replace("recently finalized","proposes")),
                        opening()+f" {CARRY_DAY}"]:
            with self.subTest(changed=changed),self.assertRaises(ValueError):
                statement([changed],US_DAY,CARRY_DAY)
        for blocks in [[opening(),opening()], [US_DAY+", text only",ACQUIRER + " (DSI), " + EXACT_LINK]]:
            with self.assertRaises(ValueError):
                statement(blocks,US_DAY,CARRY_DAY)

    def test_timeline_has_year_only_and_both_named_strings(self):
        x="2009: public timeline — Synapse* and Thrombinoscope* acquisition"
        timeline([x])
        for rows in [[x,x],[x.replace("2009","2010")],[x.replace("Synapse*","Another firm")],["not this section: "+x]]:
            with self.assertRaises(ValueError):
                timeline(rows)

    def test_wrong_upstream_and_wrong_original_before_extraction(self):
        with self.assertRaisesRegex(ValueError,"frozen discovery"):
            legacy_scope(b'{"events":[]}')
        with TemporaryDirectory() as folder:
            file=Path(folder)/"issuer-us.html"
            file.write_text('<div class="summary">'+opening()+'</div>')
            with self.assertRaisesRegex(ValueError,"unreviewed original"):
                read_blocks(Path(folder),file.name)

    @unittest.skipUnless(os.getenv("THROMB_ACQ_ORIGINALS") and os.getenv("THROMB_ACQ_LEGACY"),
                         "exact originals and frozen upstream data not supplied")
    def test_both_exact_reports_do_not_create_a_closing_date(self):
        value=build(Path(os.environ["THROMB_ACQ_LEGACY"]).read_bytes(),
                    Path(os.environ["THROMB_ACQ_ORIGINALS"]))
        actual=(json.dumps(value,ensure_ascii=False,indent=2)+"\n").encode()
        self.assertEqual(actual,Path(__file__).with_name("receipt.json").read_bytes())
        result=value["namedAcquisitionStatement"]
        self.assertEqual(result["firstPartyHostDateline"],"2011-07-01")
        self.assertEqual(result["thirdPartyCarriedCopyDateline"],"2010-09-23")
        self.assertEqual(value["yearOnlyContext"]["reportedYear"],2009)
        self.assertIsNone(result["exactLegalClosingDate"])
        self.assertFalse(result["transactionInstrumentVerified"])
        self.assertEqual(value["coverage"]["issuerAcquisitionTopics"],1)
