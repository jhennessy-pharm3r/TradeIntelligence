import json
import tempfile
import unittest
from pathlib import Path

from replay import COMPANIES, CONTROLS, build


class ReplayTest(unittest.TestCase):
    def fixture(self, directory, mutate=None):
        groups = {key: [] for key in COMPANIES}
        for number, company in CONTROLS.items():
            groups[company].append(dict(original_licence_no=number, company_id=company,
                licence_name=f"Test {number}", licence_status="I", first_licence_status_dt="2000-01-01",
                end_date=None, last_refresh_dt="2026-12-07", licence_type_desc="Test"))
        groups[103099] = [dict(groups[131868][0], company_id=103099, original_licence_no=1)]
        pairs = {f"company-{key}": dict(company_id=key, company_name=name, addr_line_1="omit")
                 for key, name in COMPANIES.items()}
        pairs.update({f"licences-{key}": rows for key, rows in groups.items()})
        pairs.update({f"licence-{r['original_licence_no']}": r.copy()
                      for rows in groups.values() for r in rows if r["original_licence_no"] in CONTROLS})
        device_rows = [dict(original_licence_no=i, device_id=i + 1, trade_name=f"Device {i}",
                            first_licence_dt="2000-01-01", end_date=None) for i in (*CONTROLS, 819)]
        pairs.update({f"devices-{i}": [r.copy() for r in device_rows] for i in CONTROLS})
        if mutate:
            mutate(pairs)
        for stem, obj in pairs.items():
            for i in (1, 2):
                (directory / f"{stem}.{i}.json").write_text(json.dumps(obj))

    def test_role_date_and_no_address(self):
        with tempfile.TemporaryDirectory() as t:
            directory = Path(t)
            self.fixture(directory)
            result = build(directory)
            self.assertEqual(len(result["requestPins"]), 16)
            self.assertEqual(len(result["selectedExactDeviceRows"]), 5)
            self.assertNotIn(819, {row["original_licence_no"] for row in result["selectedExactDeviceRows"]})
            self.assertEqual(result["selectedExactLicenceRows"][0]["end_date"], None)
            self.assertNotIn("addr_line_1", json.dumps(result))

    def test_detects_byte_drift(self):
        with tempfile.TemporaryDirectory() as t:
            directory = Path(t)
            self.fixture(directory)
            p = directory / "company-103099.2.json"
            p.write_bytes(p.read_bytes() + b" ")
            with self.assertRaisesRegex(ValueError, "captures differ"):
                build(directory)

    def test_rejects_duplicate(self):
        with tempfile.TemporaryDirectory() as t:
            directory = Path(t)
            self.fixture(directory, lambda p: p["licences-131868"].append(p["licences-131868"][0]))
            with self.assertRaisesRegex(ValueError, "duplicate"):
                build(directory)

    def test_rejects_exact_parent_or_label_disagreement(self):
        with tempfile.TemporaryDirectory() as t:
            directory = Path(t)
            self.fixture(directory, lambda p: p["licence-92654"].update(company_id=131868))
            with self.assertRaisesRegex(ValueError, "92654: mismatch"):
                build(directory)

    def test_rejects_discontinued_row_without_end_date(self):
        with tempfile.TemporaryDirectory() as t:
            directory = Path(t)
            self.fixture(directory, lambda p: p["licences-138033"][0].update(licence_status="O"))
            with self.assertRaisesRegex(ValueError, "conflicting status/date"):
                build(directory)


    def test_rejects_child_projection_drift(self):
        with tempfile.TemporaryDirectory() as t:
            directory = Path(t)
            self.fixture(directory, lambda p: p["devices-92654"][0].update(trade_name="Disagreement"))
            with self.assertRaisesRegex(ValueError, "inconsistent target projection"):
                build(directory)
