from copy import deepcopy
from hashlib import sha256
import unittest

from replay import RECEIPT, project, verify


def fixture():
    # Reconstruct only expected public field types and scoped locators from
    # the receipt, filling unselected name hits with synthetic controls.
    p = RECEIPT["projection"]
    d = {"company.json": {**p["company"], "postal_code": "omit-fixture", "other_contact": "omit-fixture"}}
    for licence in p["licences"]:
        d[f"licence-{licence['original_licence_no']}.json"] = {**licence, "licence_status": "omit-fixture"}
    for name, c in p["nameSearchReceipts"].items():
        d[name] = [{"trade_name": "Fixture near match"} for _ in range(c["returnedRows"])]
    for c in p["emptyQueryControls"]:
        d[c["source"]] = []
    for e in p["equipment"]:
        row = e["device"]
        q = e["searchLocator"]
        d[q["source"]][q["recordIndex"]] = row
        q = e["independentLocator"]
        d[q["source"]] = row if q["recordIndex"] is None else [row]
        for item in e["identifiers"]:
            row = {k: v for k, v in item.items() if k not in ("source", "recordIndex")}
            d.setdefault(item["source"], {})[item["recordIndex"]] = row
    for key, value in tuple(d.items()):
        if key.startswith("deviceidentifier-"):
            d[key] = [v for _, v in sorted(value.items())]
    return deepcopy(d)


class ScopeTests(unittest.TestCase):
    def test_exact_projection_and_field_allowlist(self):
        x = fixture()
        self.assertEqual(project(x), RECEIPT["projection"])
        x["dn-sta-r-max.json"][2] = {"trade_name": "STA R MAX 2", "original_licence_no": 97027, "device_id": 825185}
        x["dn-sta-compact-max.json"][2] = {"trade_name": "STA COMPACT MAX CAP PIERCING"}
        self.assertEqual(project(x), RECEIPT["projection"])

    def test_company_or_licence_not_an_exact_match(self):
        for source, field, value in (
            ("company.json", "company_id", 103100), ("company.json", "company_name", "DIAGNOSTICA STAGO"),
            ("licence-69138.json", "company_id", 103100), ("licence-97027.json", "original_licence_no", 69138),
        ):
            x = fixture()
            x[source][field] = value
            with self.subTest(source=source, field=field), self.assertRaises(ValueError):
                project(x)

    def test_missing_max3_control_changed_exact_name_or_crossed_old_parent(self):
        for mutate in (
            lambda x: x["model-rmax3.json"].append({"trade_name": "STA R MAX 3"}),
            lambda x: x["dn-sta-r-max.json"][0].update(trade_name="STA R MAX 3"),
            lambda x: x["dn-sta-r-max-archived.json"][0].update(original_licence_no=97027),
            lambda x: x["device-812253.json"].update(original_licence_no=69138),
            lambda x: x["dn-sta-compact-max.json"].append(x["dn-sta-compact-max.json"][0]),
        ):
            x = fixture()
            mutate(x)
            with self.assertRaises(ValueError):
                project(x)

    def test_identifier_requires_exact_pair_date_and_unique_tuple(self):
        for mutate in (
            lambda x: x["deviceidentifier-812253.json"][0].update(original_licence_no=14329),
            lambda x: x["deviceidentifier-812253.json"][0].update(end_date=None),
            lambda x: x["deviceidentifier-812253.json"][0].update(first_licence_dt="2015-12-30"),
            lambda x: x["deviceidentifier-591477.json"][0].update(device_id=1007616),
            lambda x: x["deviceidentifier-1007616.json"].append(x["deviceidentifier-1007616.json"][0]),
        ):
            x = fixture()
            mutate(x)
            with self.assertRaises(ValueError):
                project(x)

    def test_hash_detects_equal_length_drift(self):
        original = b"[]"
        pin = {"bytes": len(original), "sha256": sha256(original).hexdigest()}
        verify(original, pin, "fixture")
        with self.assertRaisesRegex(ValueError, "Changed Health Canada response"):
            verify(b"{}", pin, "fixture")
