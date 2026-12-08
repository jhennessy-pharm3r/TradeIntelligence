import json
from pathlib import Path
import tempfile
import unittest
from hashlib import sha256

from coverage import build


class CoverageTest(unittest.TestCase):
    def fixture(self, folder, mutate=None):
        def device(licence, sid, end=None):
            return dict(original_licence_no=licence,device_id=sid,trade_name="Fixture",
                        first_licence_dt="2000-01-02",end_date=end)
        rows=[device(1,20,"2001-01-18"),device(2,20),device(9,55)]
        sources = {
            "licences-50": [dict(original_licence_no=i,company_id=50,licence_status="I") for i in (1,2)],
            "devices-1": rows,
            "devices-2": [r.copy() for r in reversed(rows)]
        }
        if mutate:
            mutate(sources)
        pins = {}
        for key,value in sources.items():
            raw=json.dumps(value).encode("utf8")
            for i in (1,2):
                (folder/f"{key}.{i}.json").write_bytes(raw)
            pins[key]=dict(bytes=len(raw),sha256=sha256(raw).hexdigest())
        return {"authority":"Health Canada","capturedUtcDate":"2026-12-08","requestPins":pins,
                "companyCohorts":[dict(companyId=50,filedName="Fixture",licences=2)],
                "selectedExactDeviceRows":rows[:1],"deviceRequestRawCounts":{"1":len(rows),"2":len(sources["devices-2"])}}

    def test_preserves_repeated_code_and_child_dates(self):
        with tempfile.TemporaryDirectory() as d:
            folder=Path(d)
            result=build(self.fixture(folder),folder)
            self.assertEqual((result["licenceDevicePairs"], result["distinctInternalDeviceIds"]),(2,1))
            self.assertEqual(result["companies"][0]["activeParentDeviceHasEnd"],1)
            self.assertEqual(result["companies"][0]["activeParentDeviceNoEnd"],1)

    def test_rejects_identical_duplicate_tuple(self):
        with tempfile.TemporaryDirectory() as d:
            folder=Path(d)
            with self.assertRaisesRegex(ValueError,"duplicate pair"):
                build(self.fixture(folder,lambda sources:sources["devices-1"].append(sources["devices-1"][0])),folder)

    def test_rejects_exact_projection_disagreement(self):
        with tempfile.TemporaryDirectory() as d:
            folder=Path(d)
            with self.assertRaisesRegex(ValueError,"projections disagree"):
                build(self.fixture(folder,lambda sources:sources["devices-2"][1].update(trade_name="Mismatch")),folder)

    def test_rejects_pinned_bytes_change(self):
        with tempfile.TemporaryDirectory() as d:
            folder=Path(d)
            receipt=self.fixture(folder)
            p=folder/"devices-1.1.json"
            p.write_bytes(p.read_bytes()+b" ")
            with self.assertRaisesRegex(ValueError,"Original mismatch"):
                build(receipt,folder)
