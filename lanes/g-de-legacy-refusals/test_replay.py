"""No-network negatives and frozen receipt shape for the exact Germany report lane."""
import json
from pathlib import Path
import unittest

from replay import (CONTROL_MONTH, COUNTRY, FEI, MONTHS, NAME, compare_control,
                    german_count, month_report, official_control_rows, parse_rows)

HERE = Path(__file__).parent


def summary(code="DE", label="Germany", count=1):
    return json.dumps({"ROWCOUNT": 1, "DATA": {
        "ISO_CNTRY_CODE": [code], "NAME": [label], "REF_COUNT": [count]
    }}).encode()


def row(key="ENTRY|2|1|", fei=FEI, name=NAME, date="01-Jan-2019"):
    return f'<loption value="{key}">{fei} || {name} || source-field || {date} || display-key</loption>'


def selection(*rows, country="Germany"):
    block = "".join(rows)
    return (f"<p>Refusal Actions by FDA as Recorded in OASIS for {country}</p>"
            f"<div id='lgRefusalOptions'>{block}</div>"
            f"<div id='smallDuplicate'>{block}</div>").encode()


def fixture(s, d):
    def fetch(_url, values):
        return s if values["action"] == "facades.getCountryProductList" else d
    return fetch


def http(data, code=200):
    return {"http_status": code}, data


class GermanyRefusalReportTests(unittest.TestCase):
    def test_count_missing_or_wrong_label_is_not_assumed(self):
        self.assertEqual(german_count(summary()), 1)
        self.assertEqual(german_count(summary("LV", "Latvia")), 0)
        for raw in (b'{"ROWCOUNT":3,"DATA":{}}', summary(label="France"), summary(count=-1)):
            with self.assertRaises((KeyError, ValueError)):
                german_count(raw)

    def test_primary_group_only_and_exact_identity(self):
        rows = selection(row(), row("ENTRY-B|2|1|", name="different as-filed label"),
                         row("ENTRY-C|2|1|", fei="0000000000"))
        result, keys = month_report("2019-01", fixture(http(summary(count=3)), http(rows)))
        self.assertEqual(len(keys), 3)
        self.assertEqual(result["rows_checked"], 3)
        self.assertEqual(result["same_fei_different_name"], 1)
        self.assertEqual(len(result["exact_matches"]), 1)
        self.assertEqual(result["exact_matches"][0]["refusal_date"], "2019-01-01")
        self.assertNotIn("ENTRY", json.dumps(result))
        self.assertNotIn("different as-filed label", json.dumps(result))

    def test_wrong_scope_date_duplicate_and_malformed_shape_fail(self):
        for html, count in (
            (selection(row(), country="France"), 1), (selection(row(date="01-Feb-2019")), 1),
            (selection(row(), row()), 2), (selection(row("short|line")), 1),
            (selection(row()), 2), (selection(row()) * 2, 1),
        ):
            with self.assertRaises(ValueError):
                parse_rows(html, "2019-01", count)

    def test_transport_and_structural_unknown_are_not_zero(self):
        ok = http(summary())
        for data in (fixture(http(None, None), ok), fixture(ok, http(None, 403)),
                     fixture(ok, http(b"not report")), fixture(http(summary(label="France")), ok)):
            scoped, rows = month_report("2019-01", data)
            self.assertEqual(scoped["state"], "unknown")
            self.assertIsNone(scoped["rows_checked"])
            self.assertIsNone(scoped["exact_matches"])
            self.assertIsNone(rows)
        scoped, rows = month_report("2019-01", fixture(http(summary("LV", "Latvia")), ok))
        self.assertEqual(scoped["state"], "no_germany_rows_in_report")
        self.assertEqual(scoped["rows_checked"], 0)
        self.assertEqual(rows, {})

    def test_positive_control_distinguishes_disagreement(self):
        with self.assertRaises(ValueError):
            official_control_rows(b"wrong archive")
        with self.assertRaises(ValueError):
            compare_control({}, {"a": ("1", "Name")})
        counts = compare_control({"a": ("1", "Name"), "b": ("1", "Other")}, {"a": ("1", "Name"), "b": ("2", "Other")})
        self.assertEqual(counts["matched_exact_key_fei_name"], 1)
        self.assertEqual(counts["shared_key_identity_differences"], 1)

    def test_frozen_receipt_reconciles_exact_scope_without_underlying_rows(self):
        data = json.loads((HERE / "receipt.json").read_bytes())
        rows = data["report_bins"]
        good = [b for b in rows if b["rows_checked"] is not None]
        self.assertEqual([b["period"] for b in rows], list(MONTHS))
        self.assertEqual(data["scope"]["country_selection"], COUNTRY)
        self.assertEqual(data["scope"]["target_exact_fei"], FEI)
        self.assertEqual(data["positive_control"]["report"]["period"], CONTROL_MONTH)
        self.assertEqual(data["positive_control"]["matched_exact_key_fei_name"], 42)
        self.assertEqual(data["source_checks"]["advertised_archive"]["http_status"], 404)
        self.assertEqual(data["counts"], {
            "attempted": 60, "reconciled": 60, "unknown": 0, "report_rows_checked": 1752,
            "scoped_exact_report_line_matches": 0, "same_fei_different_name_rows_not_matched": 0,
        })
        self.assertEqual(data["counts"]["reconciled"], len(good))
        self.assertEqual(data["counts"]["unknown"], len(rows) - len(good))
        self.assertEqual(data["counts"]["report_rows_checked"], sum(b["rows_checked"] for b in good))
        self.assertEqual(data["counts"]["scoped_exact_report_line_matches"], sum(len(b["exact_matches"]) for b in good))
        for row_bin in rows:
            if row_bin["rows_checked"] is None:
                self.assertIsNone(row_bin["exact_matches"])
            else:
                self.assertEqual(row_bin["rows_checked"], row_bin["summary_germany_rows"])
                self.assertRegex(row_bin["summary"]["sha256"], r"^[0-9a-f]{64}$")
                for hit in row_bin["exact_matches"]:
                    self.assertEqual(set(hit), {"refusal_date", "source_line_key_sha256"})
            self.assertNotIn("raw_rows", row_bin)
