from copy import deepcopy
import csv
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from replay import (
    CONTROLS, HEADER, MANUFACTURER, MFR_COUNTRY, SCOPE, TECH,
    approved_row, summarize, verify,
)


def row(reg, **edits):
    name, holder = SCOPE[reg]
    values = dict(zip(HEADER, [
        reg, "not-for-output-fixture", TECH, "not-for-output-fixture", name, "01234567890123",
        holder, MANUFACTURER, MFR_COUNTRY, "01/12/2025", "not-for-output-fixture", "11/30/2026 19:00:00",
    ], strict=True))
    return {**values, **edits}


def lines(rows, append_raw=""):
    output = StringIO()
    writer = csv.writer(output, delimiter=";", lineterminator="\n")
    writer.writerow(HEADER)
    for r in rows:
        writer.writerow([r[k] for k in HEADER])
    return StringIO(output.getvalue()+append_raw)


class ReceiptTests(unittest.TestCase):
    def test_names_preserved_and_no_excluded_field(self):
        p = summarize(lines([row(reg) for reg in SCOPE]))
        self.assertEqual([r["commercialLabelAsShown"] for r in p["registrationSourceRows"]],
                         ["FAMÍLIA STA COMPACT MAX", "STA R MAX", "FAMILIA STA COMPACT MAX®"])
        self.assertEqual([r["registrationPublicationDate"] for r in p["registrationSourceRows"]], ["2025-12-01"]*3)
        self.assertEqual(p["snapshotRefreshField"]["isoLocalWithoutZone"], "2026-11-30T19:00:00")
        self.assertIsNone(p["snapshotRefreshField"]["timeZone"])
        self.assertEqual(p["boundedScope"]["distinctRegistrationNumbers"], 3)
        self.assertEqual(p["boundedScope"]["distinctHolderLabels"], 2)
        self.assertNotIn("not-for-output-fixture", str(p))
        self.assertNotIn("01234567890123", str(p))

    def test_exact_role_manufacturer_country_and_dates(self):
        good = row("81457600063")
        for key, value in (
            ("NOME_FABRICANTE", good["DETENTOR_REGISTRO_CADASTRO"]),
            ("NOME_FABRICANTE", MANUFACTURER+"."),
            ("NOME_PAIS_FABRIC", "BRASIL"),
            ("NOME_PAIS_FABRIC", ""),
            ("NOME_TECNICO", "Other fixture class"),
            ("DETENTOR_REGISTRO_CADASTRO", SCOPE["80102511327"][1]),
            ("NOME_COMERCIAL", "STA R MAX 3"),
            ("DT_PUB_REGISTRO_CADASTRO", "04/12/2026"),
            ("DT_PUB_REGISTRO_CADASTRO", "2025-12-01"),
        ):
            with self.subTest(key=key, value=value), self.assertRaises(ValueError):
                approved_row({**good, key:value}, 2)

    def test_duplicates_and_other_exact_name_do_not_silently_merge(self):
        good = [row(reg) for reg in SCOPE]
        for extra in (
            deepcopy(good[0]),
            {**good[0], "NOME_PAIS_FABRIC": "BRASIL"},
            {**good[0], "NUMERO_REGISTRO_CADASTRO": "99999999999"},
        ):
            with self.subTest(extra=extra), self.assertRaises(ValueError):
                summarize(lines(good+[extra]))

    def test_control_is_only_literal_commercial_label_and_structure(self):
        good = [row(reg) for reg in SCOPE]
        p = summarize(lines(good+[
            {**good[0], "NUMERO_REGISTRO_CADASTRO": "99999999999", "NOME_COMERCIAL": "FIXTURE STA R MAX 3"},
        ], '123;"bad"suffix\n'))
        self.assertEqual(p["fileCoverage"]["quarantinedPhysicalLines"][0]["physicalLineIncludingHeader"], 6)
        self.assertEqual(p["fileCoverage"]["structurallyParsedRows"], 4)
        self.assertEqual([c["exactCaseInsensitiveRowsInParsedCommercialField"] for c in p["commercialLabelControls"]], [0,0])
        q = summarize(lines(good+[
            {**good[0], "NUMERO_REGISTRO_CADASTRO": "99999999999", "NOME_COMERCIAL": CONTROLS[0].lower()},
        ]))
        self.assertEqual(q["commercialLabelControls"][0]["exactCaseInsensitiveRowsInParsedCommercialField"],1)
        with self.assertRaisesRegex(ValueError, "intersects"):
            summarize(lines(good, '"BAD"1;81457600063\n'))

    def test_wrong_bytes_fail(self):
        with TemporaryDirectory() as tmp:
            p=Path(tmp,"original.csv")
            p.write_bytes(b"fixture")
            with self.assertRaisesRegex(ValueError,"Changed source bytes"):
                verify(p,{"bytes":7,"sha256":"0"*64})
