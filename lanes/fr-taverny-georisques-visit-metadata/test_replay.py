"""Negative controls for exact administrative identifiers and inspection date grain."""

import json
import os
from pathlib import Path
import unittest

import replay

HERE=Path(__file__).resolve().parent


def fixture(rows=None):
    if rows is None:
        rows=[("2025-03-25","unrelated issue label 2025-04-12"),
              ("2024-03-29","unrelated issue label 2024-04-22")]
    return ("<h2>DIAGNOSTICA STAGO<sup> (1)</sup></h2><p>Taverny</p>"
            "<dl><dt>Numéro d'établissement :</dt><dd>0006510732</dd>"
            "<dt>SIRET :</dt><dd>30515140900078</dd></dl>"
            "<table><caption>Installations classées - DIAGNOSTICA STAGO - Inspections</caption>"
            "<tr><th>Date inspection</th><th>Rapport</th></tr>"+
            "".join(f'<tr><td>{d}</td><td><a href="#unopened">{label}</a></td></tr>' for d,label in rows)+
            "</table>")


class ScopeTest(unittest.TestCase):
    def test_exact_keyed_table_takes_dates_from_column_and_not_report_label(self):
        self.assertEqual(replay.parse_detail(fixture()),["2025-03-25","2024-03-29"])
        for bad in (fixture().replace("Date inspection","Date de publication"),
                    fixture().replace("2024-03-29</td>","2024-04-22</td>"),
                    fixture().replace("2024-03-29</td>","2025-03-25</td>"),
                    fixture().replace("30515140900078","30515140900144"),
                    fixture().replace("</dl>","<dt>SIRET :</dt><dd>30515140900078</dd></dl>"),
                    fixture().replace("0006510732","656510732")):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                replay.parse_detail(bad)

    def test_local_corroboration_specific_keys_do_not_join_same_firm(self):
        municipal="DIAGNOSTICA STAGO\nTAVERNY rue Constantin Pecqueur\nSIRET 305 151 409 00078\n"
        district=("SIRET Raison sociale DE L'ENTREPRISE Libellé de voie N°\n"
                  "30515140900144  DIAGNOSTICA STAGO  TEST STREET ONE  -\n"
                  "30515140900078  DIAGNOSTICA STAGO  TEST STREET TWO  -\n")
        self.assertTrue(replay.parse_municipal(municipal))
        self.assertTrue(replay.parse_district(district))
        self.assertTrue(replay.sirene_negative(replay.ROOT/replay.SIRENE_PATH))
        for bad in (district.replace("30515140900144","30515140900078"),
                    district.replace("TEST STREET ONE","TEST STREET TWO"),
                    district.replace("30515140900078","99999999900078")):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                replay.parse_district(bad)
        with self.assertRaises(ValueError):
            replay.parse_municipal(municipal.replace("00078","00144"))

    def test_checked_metadata_only_and_capture_limits(self):
        doc=json.loads((HERE/"receipt.json").read_text())
        self.assertEqual(doc["counts"],{"acceptedEstablishmentIdentifiers":1,"acceptedVisitDates":2,
                                       "distinctNotJoinedControl":1,"inspectionReportsRetrieved":0})
        fields=doc["metadata"]
        self.assertEqual(fields["georisquesEstablishmentNumber"],"0006510732")
        self.assertEqual(fields["siretAsDisplayed"],"30515140900078")
        self.assertEqual(set(fields),{"firmAsDisplayed","municipality","jurisdiction",
            "georisquesEstablishmentNumber","siretAsDisplayed","establishmentLocator","visitLocator",
            "visitsAsListed","reportIssueDate","reportPublicationDate","publisherRecordUpdateDate"})
        self.assertEqual(set(doc["negativeControl"]["separateSiret"].split()),{"30515140900144"})
        self.assertFalse(doc["negativeControl"]["linkedToGeorisquesRecord"])
        self.assertFalse(doc["negativeControl"]["directoryOriginalAccepted"])
        self.assertEqual(doc["negativeControl"]["directDirectoryHttpStatus"],403)
        self.assertTrue(all(fields[k] is None for k in ("reportIssueDate","reportPublicationDate","publisherRecordUpdateDate")))
        self.assertEqual({r["visitDate"] for r in fields["visitsAsListed"]},set(replay.VISITS))
        self.assertEqual({x["file"]:x["matchingOrdinaryCaptures"] for x in doc["provenance"]},
                         {"detail.html":2,"cgu.html":1,"terms.html":2,"municipal.pdf":2,"district.pdf":2})

    @unittest.skipUnless(os.environ.get("TAVERNY_GEORISQUES_ORIGINALS"),"five exact official captures required")
    def test_original_exact_replay(self):
        originals=Path(os.environ["TAVERNY_GEORISQUES_ORIGINALS"])
        self.assertEqual(replay.replay(originals,replay.ROOT/replay.SIRENE_PATH),
                         json.loads((HERE/"receipt.json").read_text()))


if __name__=="__main__":
    unittest.main()
