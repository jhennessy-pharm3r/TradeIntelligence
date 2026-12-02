import csv
import io
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import replay


class ItalyReplay(unittest.TestCase):
    def fixture(self, change=lambda rows: rows):
        rows=[["1",k,"2025-01-01 00:00:00",replay.MARK,n,"W0202020102" if i<4 else "W0202029099"]
              for i,(k,n) in enumerate(replay.NAMES.items())]
        rows += [["2","1836853","2025-01-01 00:00:00",replay.MARK,"Excluded fixture","W0202020102"],
                 ["1","101","2025-01-01 00:00:00",replay.MARK,"Excluded fixture",replay.ACCESSORY],
                 ["1","102","2025-01-01 00:00:00","Someone else","Excluded fixture","W0202020102"]]
        f=io.StringIO(newline="")
        w=csv.writer(f,delimiter=";")
        w.writerow((*replay.FIELDS,""))
        w.writerows(change(rows))
        f.seek(0)
        return csv.reader(f,delimiter=";",strict=True)

    def test_exact_full_scope_and_label_do_not_collapse_ids(self):
        scope,rows=replay.projection(self.fixture())
        self.assertEqual(scope,dict(logicalDataRows=13,exactManufacturerRows=12,ordinaryInstrumentSourceRows=10,
            automaticInstrumentRows=4,otherInstrumentRows=6,separateHardwareAccessoryRowsExcluded=1,
            unselectedFileRows=3,otherExactManufacturerRowsUnselected=2))
        self.assertEqual([r["registerKey"] for r in rows if r["labelAsFiled"]=="ST GENESIA"],["1/2172798","1/2294393"])
        self.assertNotIn("Excluded fixture",str(rows))

    def test_same_number_different_type_never_replaces_exact_key(self):
        with self.assertRaisesRegex(ValueError,"Missing reviewed exact"):
            replay.projection(self.fixture(lambda rows:rows[1:]))

    def test_duplicate_and_new_in_scope_rows_fail_closed(self):
        with self.assertRaisesRegex(ValueError,"Duplicate or invalid"):
            replay.projection(self.fixture(lambda rows:rows+[rows[0][:]]))
        with self.assertRaisesRegex(ValueError,"needs eligibility review"):
            replay.projection(self.fixture(lambda rows:rows+[["1","32","2025-01-01 00:00:00",replay.MARK,"new device","W0202020102"]]))

    def test_malformed_shape_and_non_midnight_precision_changes_fail(self):
        with self.assertRaisesRegex(ValueError,"Malformed"):
            replay.projection(self.fixture(lambda rows:rows+[rows[0][:-1]]))
        def change(rows):
            rows[0][2]="2025-01-01 01:00:00"
            return rows
        with self.assertRaisesRegex(ValueError,"Unexpected source report date"):
            replay.projection(self.fixture(change))

    def test_changed_original_rejected_before_opening(self):
        with TemporaryDirectory() as d:
            p=Path(d)/"changed.zip"
            p.write_bytes(b"new archive")
            with self.assertRaisesRegex(ValueError,"Changed Italy CSV ZIP"):
                replay.replay(p,p)
