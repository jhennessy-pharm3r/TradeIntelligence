"""Reproducible source-grounded controls for the bounded extra-EU27 market snapshot."""

from copy import deepcopy
import csv
import io
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import replay

HERE=Path(__file__).resolve().parent
VALUES=[185476884,221199445,225156235,221016141,253673523,
        844563566,994936693,995503372,980880793,1027308879]


def fixture():
    dimensions=replay.EXPECTED_NESTED_KEYS
    labels={"freq":{"A":"Annual"},"reporter":{replay.REPORTER:replay.REPORTER_LABEL},
            "partner":{replay.PARTNER:replay.PARTNER_LABEL},"product":replay.PRODUCTS,
            "flow":{"1":"IMPORT"},"indicators":{replay.INDICATOR:replay.INDICATOR},
            "time":dict(zip(replay.YEARS,replay.YEARS,strict=True))}
    return {
        "class":"dataset","version":"2.0","source":"ESTAT","label":replay.TITLE,
        "updated":replay.UPDATE,"id":list(replay.AXES),
        "size":[len(dimensions[k]) for k in replay.AXES],
        "dimension":{k:{"category":{"index":dict(zip(v,range(len(v)),strict=True)),"label":labels[k]}}
                     for k,v in dimensions.items()},
        "value":{str(i):v for i,v in enumerate(VALUES)},
        "extension":{"id":replay.DATAFLOW,"agencyId":"ESTAT","version":replay.DATA_VERSION,
                     "datastructure":{"id":replay.DATAFLOW,"agencyId":"ESTAT","version":replay.DSD_VERSION},
                     "annotation":[{"type":"UPDATE_DATA","date":replay.UPDATE}]},
    }


def csv_fixture():
    out=io.StringIO(newline="")
    writer=csv.writer(out)
    writer.writerow(replay.CSV_COLUMNS)
    for (p,y),val in replay.from_json(fixture()).items():
        writer.writerow(["ESTAT:DS-045409(1.0)",replay.CSV_UPDATE,"A",replay.REPORTER,
                         replay.PARTNER,p,"1",replay.INDICATOR,y,val])
    return out.getvalue()


class SnapshotTest(unittest.TestCase):
    def test_exact_dual_format_counts_and_scope(self):
        j=json.loads((HERE/"receipt.json").read_text())
        self.assertEqual(j["counts"],{"includedProducts":2,"includedYears":5,"matchedObservations":10,
                                     "missingSelectedObservations":0})
        self.assertEqual(j["dataset"]["version"],"1.0")
        self.assertEqual(j["dataset"]["structureVersion"],"6.7")
        self.assertEqual(j["dataset"]["dataUpdatedAsPrinted"],replay.UPDATE)
        self.assertEqual(j["scope"]["reporterCode"],"EU27_2020")
        self.assertEqual(j["scope"]["partnerCode"],"EXT_EU27_2020")
        self.assertEqual(j["scope"]["years"],[2021,2022,2023,2024,2025])
        self.assertEqual([p["valueEuros"] for p in j["observations"]],VALUES)
        self.assertEqual({p["productCode"] for p in j["observations"]},{"901811","901812"})
        self.assertEqual(replay.from_json(fixture()),replay.from_csv(csv_fixture()))
        for p in j["observations"]:
            self.assertEqual(set(p),{"productCode","productLabel","statisticalYear","valueEuros"})

    def test_missing_is_not_zero_and_wrong_axes_fail_closed(self):
        j=fixture()
        j["value"]["0"]=0
        self.assertEqual(replay.from_json(j)[("901811","2021")],0)
        del j["value"]["0"]
        with self.assertRaisesRegex(ValueError,"never fill absent data with zero"):
            replay.from_json(j)
        for rejected in (None,True,-1,1.23,"25"):
            j=fixture()
            j["value"]["4"]=rejected
            with self.assertRaisesRegex(ValueError,"wrong published EUR value"):
                replay.from_json(j)
        j=fixture()
        j["size"][2]=2
        with self.assertRaisesRegex(ValueError,"wrong JSON-stat cube"):
            replay.from_json(j)
        j=fixture()
        j["status"]={"0":"c"}
        with self.assertRaisesRegex(ValueError,"flagged JSON"):
            replay.from_json(j)
        j=fixture()
        j["dimension"]["partner"]["category"]["index"]={replay.NEGATIVE:0}
        with self.assertRaisesRegex(ValueError,"unexpected category order/axes"):
            replay.from_json(j)

    def test_csv_duplicates_blanks_or_wrong_indicators_are_rejected(self):
        text=csv_fixture()
        changes=(text+text.splitlines()[1]+"\n",
                 text.replace(",2021,185476884",",2021,"),
                 text.replace(replay.PARTNER,replay.NEGATIVE),
                 text.replace(replay.INDICATOR,"QUANTITY_IN_KG"))
        for bad in changes:
            with self.assertRaises(ValueError):
                replay.from_csv(bad)

    def test_empty_wrong_partner_never_creates_rows_or_accepts_unknown_files(self):
        doc=fixture()
        doc["size"][2]=0
        doc["dimension"]["partner"]["category"]={"index":{},"label":{}}
        doc["extension"]["positions-with-no-data"]={"partner":[]}
        doc["value"]={}
        replay.check_unavailable(doc)
        with self.assertRaisesRegex(ValueError,"wrong JSON-stat cube"):
            replay.from_json(doc)
        nonempty=deepcopy(doc)
        nonempty["value"]["0"]=0
        with self.assertRaisesRegex(ValueError,"not to be silently treated"):
            replay.check_unavailable(nonempty)
        with TemporaryDirectory() as td:
            (Path(td)/"exact-equipment.json").write_bytes(bytes(2185))
            with self.assertRaisesRegex(ValueError,"unapproved bytes"):
                replay.read_pinned(Path(td),"exact-equipment.json")

    @unittest.skipUnless(os.environ.get("EUROSTAT_COMEXT_ORIGINALS"),"requires exact official response bodies")
    def test_original_snapshot_replay(self):
        originals=Path(os.environ["EUROSTAT_COMEXT_ORIGINALS"])
        self.assertEqual(replay.replay(originals),json.loads((HERE/"receipt.json").read_text()))


if __name__=="__main__":
    unittest.main()
