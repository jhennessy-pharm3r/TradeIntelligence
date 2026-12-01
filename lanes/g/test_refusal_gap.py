import json
from pathlib import Path
import unittest
from unittest.mock import patch

from probe_refusal_gap import check_month, month_list, parse_selection, parse_summary

BASE=Path(__file__).parent

def summary(country, count):
    return json.dumps({"ROWCOUNT":1,"DATA":{"ISO_CNTRY_CODE":[country],"NAME":[country],"REF_COUNT":[count]}}).encode()

def html(lines):
    return ("<p>Refusal Actions by FDA as Recorded in OASIS for France</p>"
            '<div id="lgRefusalOptions">' + "".join(
                f'<loption value="202-ABC-{i}|4|2|">{line}</loption>' for i,line in enumerate(lines)
            )+"</div>").encode()

class GapTests(unittest.TestCase):
    def test_summary_fails_closed_on_count_mismatch(self):
        self.assertEqual(parse_summary(summary("FR",2)),{"FR":2})
        with self.assertRaises(ValueError):
            parse_summary(summary("FR",2).replace(b'"ROWCOUNT": 1',b'"ROWCOUNT": 2'))

    def test_selection_exact_fei_and_name_and_expected_count(self):
        selected="3003565434 || Diagnostica Stago - Taverny Site || 81GGN || 13-Jul-2014 || value"
        wrong_name=selected.replace("Diagnostica Stago - Taverny Site","Other Company")
        self.assertEqual(len(parse_selection(html([selected,wrong_name]),"FR","2014-07",2)),1)
        with self.assertRaisesRegex(ValueError,"does not reconcile"):
            parse_selection(html([selected]),"FR","2014-07",2)
        with self.assertRaisesRegex(ValueError,"unexpected country"):
            parse_selection(html([selected]),"IE","2014-07",1)
        with self.assertRaisesRegex(ValueError,"requested period"):
            parse_selection(html([selected]),"FR","2015-07",1)

    def test_blocking_response_is_unknown_not_zero(self):
        with patch("probe_refusal_gap.request",return_value=({"status":403},None)):
            c=check_month("2014-01")["countries"]
            self.assertTrue(all(x["state"]=="unknown" and x["rows_scanned"] is None and x["matched"] is None for x in c))
        with patch("probe_refusal_gap.request",side_effect=[({"status":200},summary("FR",7)),({"status":503},None)]):
            fr,ie=check_month("2014-01")["countries"]
            self.assertEqual(fr["expected_from_summary"],7)
            self.assertIsNone(fr["rows_scanned"])
            self.assertEqual(ie["state"],"report_no_results")
            self.assertEqual(ie["rows_scanned"],0)

    def test_receipt_coverage_scope_and_semantics(self):
        r=json.loads((BASE/"refusal-gap-probe.json").read_text())
        self.assertEqual([x["period"] for x in r["periods"]],month_list())
        self.assertEqual(r["totals"]["attempted_country_months"],240)
        self.assertEqual(r["totals"]["reconciled_country_months"]+r["totals"]["unknown_country_months"],240)
        self.assertIsNone(r["national_group_totals_proven"])
        self.assertIsNone(r["refusal_rate"])
        self.assertFalse(r["published_dashboard_ui_observation"]["verified_export_bytes"])
        self.assertEqual(r["totals"]["positive_controls_reconciled"],2)
        self.assertEqual(r["totals"]["exact_unique_id_observations"],len({x["id"] for x in r["trade_observations"]}))

if __name__=="__main__":
    unittest.main()
