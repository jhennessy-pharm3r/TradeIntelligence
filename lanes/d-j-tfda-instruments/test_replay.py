import csv
import io
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import replay


class TfdaReplay(unittest.TestCase):
    def fixture(self, edit=lambda row: row):
        rows = []
        for key, name in replay.NAMES.items():
            rows.extend([[key, name + "\r\n", "2020/01/01", "DIAGNOSTICA STAGO S.A.S.", "do not publish"] for _ in range(2)])
        rows.append(["衛部醫器輸壹字第024009號", "unrelated fixture", "2020/01/01", "unrelated", "do not publish"])
        f = io.StringIO(newline="")
        w = csv.writer(f)
        w.writerow((*replay.FIELDS, "untrusted extra"))
        w.writerows(edit(rows))
        f.seek(0)
        return csv.reader(f, strict=True)

    def test_exact_full_id_with_multiline_label_and_distinct_record_physical_locations(self):
        coverage, records = replay.projection(self.fixture())
        self.assertEqual(coverage, dict(logicalDataRows=13,selectedSourceRows=12,selectedPermitKeys=6,
                                       suffixOnlyUnrelatedRowsExcluded=1,unselectedRows=1))
        first = records[0]
        self.assertEqual(first["englishLabelAsFiled"], replay.NAMES[first["licenceIdAsFiled"]])
        self.assertEqual(first["locators"], [
            dict(logicalRecordIncludingHeader=2,physicalLineAtEnd=3),
            dict(logicalRecordIncludingHeader=3,physicalLineAtEnd=5)])
        self.assertNotIn("do not publish", str(records))

    def test_duplicate_allowed_fields_must_agree(self):
        def change(rows):
            rows[0][2] = "2020/01/02"
            return rows
        with self.assertRaisesRegex(ValueError,"identity/date conflict"):
            replay.projection(self.fixture(change))

    def test_full_key_missing_even_if_suffix_match_present(self):
        def change(rows):
            return [r for r in rows if r[0]!="衛署醫器輸字第024009號"]
        with self.assertRaisesRegex(ValueError,"exactly two"):
            replay.projection(self.fixture(change))

    def test_new_instrument_name_and_invalid_date_fail_closed(self):
        for column, value, error in [(1,"Wrong model","Unexpected printed instrument identity"),
                                      (2,"2026/02/29","day is out of range"),
                                      (3,"Different company","Unexpected manufacturer")]:
            def change(rows):
                rows[0][column] = value
                return rows
            with self.assertRaisesRegex(ValueError,error):
                replay.projection(self.fixture(change))

    def test_changed_archive_is_not_accepted(self):
        with TemporaryDirectory() as d:
            archive = Path(d)/"changed.zip"
            archive.write_bytes(b"Different vintage")
            with self.assertRaisesRegex(ValueError,"Changed TFDA original"):
                replay.replay(archive)
