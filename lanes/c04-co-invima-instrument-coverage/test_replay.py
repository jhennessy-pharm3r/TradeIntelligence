import json
import os
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from replay import HERE, REG, CERT, OWNER, ROLE_COUNTS, endpoints, observed_count, replay, roles, source_metadata

RECEIPT = json.loads((HERE / "receipt.json").read_text())


class OpenCoverageTests(unittest.TestCase):
    def test_retained_exact_capture_pairs(self):
        paths = os.environ.get("INVIMA_COVERAGE_ORIGINALS")
        if not paths:
            self.skipTest("retained source sets not supplied")
        a, b = map(Path, paths.split(os.pathsep))
        for path in (a, b):
            self.assertEqual(replay(path), RECEIPT)
        for name in endpoints():
            self.assertEqual((a / f"{name}.json").read_bytes(), (b / f"{name}.json").read_bytes())

    def test_queries_only_select_counts_or_company_role_aggregates(self):
        for key, link in endpoints().items():
            parsed = urlsplit(link)
            if "/api/views/" in parsed.path:
                self.assertIn(parsed.path.rsplit("/",1)[-1], {REG,CERT})
                continue
            q = parse_qs(parsed.query)
            if key == "aggregate":
                self.assertEqual(q["$select"], ["nombre_rol,rol,count(*) as row_count"])
                self.assertEqual(q["$group"], ["nombre_rol,rol"])
            else:
                self.assertEqual(q["$select"], ["count(*) as matching_rows"])
            self.assertNotRegex(q["$select"][0], "titular|usos|direccion|producto|registro_sanitario|radicado")

    def test_empty_error_conflicting_or_changed_count_is_not_zero(self):
        self.assertEqual(observed_count([{"matching_rows":"0"}], 0), 0)
        for broken in ([], None, [{"matching_rows":None}], {"error":403}, [{"matching_rows":"1"}],
                       [{"matching_rows":"0"}, {"matching_rows":"0"}]):
            with self.subTest(broken=broken), self.assertRaises(ValueError):
                observed_count(broken, 0)
        self.assertEqual(observed_count([{"matching_rows":"49"}],49), 49)

    def test_distinct_literal_manufacturer_groups_not_merged_or_inferred(self):
        records = [{"nombre_rol":k,"rol":"FABRICANTE","row_count":str(v)} for k,v in ROLE_COUNTS.items()]
        self.assertEqual(roles(records), {"literalCompanyRoleStrings":5,"manufacturerSourceRows":36})
        for changed in (records+[records[0]],records[:3]+records[-1:], [{**records[0],"rol":"IMPORTADOR"},*records[1:]]):
            with self.assertRaises(ValueError):
                roles(changed)

    def test_exact_rights_and_distinct_source_clocks(self):
        r = {"id":REG,"attribution":OWNER,"licenseId":"CC_40_BY_SA","publicationStage":"published",
             "rowsUpdatedAt":1794832189}
        self.assertEqual(source_metadata(r,REG)["lastDataUpdateUtc"],"2026-11-16T12:29:49Z")
        for k,v in (("licenseId",None),("id",CERT),("rowsUpdatedAt","2026-12-04"),("publicationStage","draft")):
            with self.subTest(k=k), self.assertRaises(ValueError):
                source_metadata({**r,k:v},REG)
        self.assertEqual(RECEIPT["publishedDeviceOrRuntimeRecords"],0)
