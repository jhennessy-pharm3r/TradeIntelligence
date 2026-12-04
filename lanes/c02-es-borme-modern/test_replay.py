import json
import os
from pathlib import Path
import unittest
from replay import COMPANY,HERE,RIGHTS,SHEET,SPECS,cve,record,replay

class TestBorme(unittest.TestCase):
    def fixture(self,spec):
        return (f'Núm. {spec["issue"]} {spec["printedGazetteDate"]} Pág. {spec["printedPage"]}\n'
                f'{spec["noticeNumber"]} - {COMPANY}\n'
                'Nombramientos. SYNTHETIC-DO-NOT-PROJECT. '
                f'Datos registrales. {SHEET}, I/A {spec["registerEntryNumber"]} ({spec["printedEntryDate"]}).\n'
                '00000 - PEER ONLY S.L.\nCambio de domicilio social. SYNTHETIC-NEIGHBOR.\n'
                f'cve: {cve(spec)}\n')

    @unittest.skipUnless(os.getenv("BORME_MODERN_ORIGINALS"), "two private capture sets not supplied")
    def test_both_exact_original_sets(self):
        a, b=(Path(s) for s in os.environ["BORME_MODERN_ORIGINALS"].split(":"))
        original=json.loads((HERE/"receipt.json").read_text())
        for spec in (*SPECS,RIGHTS):
            name=spec["file"]
            self.assertEqual((a/name).read_bytes(),(b/name).read_bytes())
        self.assertEqual(replay(a),original)
        self.assertEqual(replay(b),original)

    def test_person_and_neighbor_content_not_projected(self):
        spec=SPECS[0]
        output=json.dumps(record(self.fixture(spec),spec))
        self.assertNotIn("SYNTHETIC",output)
        self.assertNotIn("domicilio",output)

    def test_neighbor_label_or_key_cannot_fill_exact_notice(self):
        spec=SPECS[1]
        fake=self.fixture(spec).replace("Nombramientos.","Other.").replace("Cambio de domicilio social.","Nombramientos.")
        with self.assertRaisesRegex(ValueError,"appointment label"):
            record(fake,spec)
        fake=self.fixture(spec).replace(SHEET,"H B 414824").replace("SYNTHETIC-NEIGHBOR.",
            f'{SHEET}, I/A {spec["registerEntryNumber"]} ({spec["printedEntryDate"]}).')
        with self.assertRaisesRegex(ValueError,"wrong corporate sheet"):
            record(fake,spec)

    def test_wrong_name_date_and_duplicate(self):
        spec=SPECS[-1]
        f=self.fixture(spec)
        for new in (f.replace(COMPANY,"PEER COMPANY SL."), f.replace(spec["printedEntryDate"],"24.09.26"),
                    f+f'{spec["noticeNumber"]} - {COMPANY}\n',f.replace(spec["printedPage"],"11111")):
            with self.assertRaises(ValueError):
                record(new,spec)

    def test_four_distinct_entries_and_different_clocks(self):
        receipt=json.loads((HERE/"receipt.json").read_text())
        events=[record(self.fixture(spec), spec) for spec in SPECS]
        self.assertEqual(receipt["coverage"]["exactNotices"],4)
        self.assertEqual(receipt["coverage"]["priorOfficeEpisodeNoticesNotCounted"],2)
        self.assertEqual(events,receipt["events"])
        self.assertEqual(len({r["registerEntryNumber"] for r in events}),4)
        self.assertTrue(all(r["recordedOn"]<r["publishedOn"] for r in events))
