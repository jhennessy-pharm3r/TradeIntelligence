"""Offline refusal archive/report date-scope inventory, outputting only bounded counts."""
import datetime as dt
from hashlib import sha256
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[2]
PINS = {
    "national": ("9bbfb44c5735c6523f52647215c1f96e558b1d2c:lanes/g/release.json", "5b20a51219f01aea1bf77ebd5d66ec79141519665b3fb46cbc32f94273609465"),
    "fr_ie": ("2c5990cea0750d5f9ceccb327bebf0a314b5c895:lanes/g/refusal-gap-probe.json", "f164442826b06f6684a9c761835009c19934700565f7b7d3ed76afc624601882"),
    "de_early": ("lanes/g-de-legacy-refusals-2014-18/receipt.json", "78e4379f6c40328df50598fac44d20d261998fb9b37a64c3fabae14cf4557af2"),
    "de_late": ("lanes/g-de-legacy-refusals/receipt.json", "b2ed8b5379c62762095695dfbbf2be8baec5d1ede8a1c192dd9b00d219537cec"),
    "release": ("public/data/release.json", "ce78d4e9a1db6e8b9040de3550693e6165c41e178059b5b5f9d94bc148d990d9"),
    "2002-2006": ("lanes/g-2002-06-filed-fei/runtime.json", "34715fad09d662136ef65f959aeb99bef19422bdd78b197f0fe70a25920f9d00"),
    "2007-2010": ("lanes/g-2007-10-filed-fei/runtime.json", "49e04ff56b395e08b07f718e39a99064487cfd5a425e135d496721c5f2562931"),
    "2011-2013": ("lanes/g-2011-13-filed-fei/runtime.json", "0a0b4c9ece5bc23e662efb002d19769d23917f8859b91cc2511eb3cecee79e85"),
    "2024-present": ("lanes/g-2024-fixed-filed-fei/runtime.json", "dba380a0faeb18e0b6c847a721952ee67932c98e6d6e0ec0f641947e973f5e67"),
}
WINDOWS = ((2014,2018),(2019,2023))
COUNTRIES = ("FR","IE","DE")


def require(ok, why):
    if not ok:
        raise ValueError(why)


def load():
    result = {}
    for key,(path,digest) in PINS.items():
        raw = subprocess.check_output(("git","show",path),cwd=ROOT) if ":" in path else (ROOT/path).read_bytes()
        require(sha256(raw).hexdigest() == digest, "Changed source: "+key)
        result[key] = json.loads(raw)
    return result


def rollup(window, bins, fields, no_match_label, empty_label):
    expected = {f"{year:04d}-{month:02d}" for year in range(window[0],window[1]+1) for month in range(1,13)}
    actual = [row["period"] for row in bins]
    require(len(actual)==len(set(actual)) and set(actual)==expected, "Missing or repeated report country-month")
    total = populated = empty = 0
    for row in bins:
        state, scanned, _, matches = [row.get(k) for k in fields]
        stated = row.get(fields[2])
        require(type(scanned) is int and scanned >= 0 and
                ((type(matches) is int and matches == 0) or matches == []),
                "Changed scoped report counts")
        if state == no_match_label:
            require(scanned > 0 and type(stated) is int and stated==scanned, "A screened report must reconcile source rows")
            populated += 1
        elif state == empty_label:
            require(scanned == 0 and stated in (None,0), "Reconciled empty report must not contain rows")
            empty += 1
        else:
            raise ValueError("Unrecognized or unreconciled report state")
        total += scanned
    return {"country_months":len(expected), "screened_nonempty_months":populated,
            "reconciled_report_empty_months":empty, "screened_rows_in_this_report_scope":total,
            "matched_exact_target_rows_in_this_report_scope":0}


def reconcile(d):
    audit = d["national"]["import_refusals"]
    canonical = d["release"]["tradeCoverage"]
    missing, original, last = [], [], None
    for a in audit["archives"]:
        period = a["period"]
        if a["status"] == "blocked":
            require(a["counts"] is None and a["archive_sha256"] is None, "Blocked national group is not measured")
            missing.append(period)
            continue
        require(a["status"]=="independent_original_replay" and period in d, "Unexpected national group")
        r=d[period]
        first, end = dt.date.fromisoformat(a["source_date_min"]),dt.date.fromisoformat(a["source_date_max"])
        require(first<=end and (last is None or last<first), "Overlapping national date envelopes")
        last=end
        require(a["counts"]["accepted"]==r["rows"] and
                (first.isoformat(),end.isoformat(),a["archive_sha256"],a["member_sha256"])==
                (r["archive"]["firstRefusalDate"],r["archive"]["lastRefusalDate"],r["archive"]["zipSha256"],r["archive"]["memberSha256"]),
                "National original and displayed reader differ")
        original.append({"archive_group":period,"first_recorded_refusal_date":first.isoformat(),
                         "last_recorded_refusal_date":end.isoformat(),"source_lines_screened":r["rows"]})
    require(missing==canonical["refusalMissing"]==["2014-2018","2019-2023"] and
            len(original)==canonical["refusalGroupsReplayed"]==audit["independently_replayed_group_count"]==4 and
            len(original)+len(missing)==canonical["refusalGroupsAttempted"]==audit["attempted_group_count"]==6 and
            last.isoformat()=="2026-10-23", "National archive coverage changed")
    fr_ie=d["fr_ie"]
    require(fr_ie["national_group_totals_proven"] is None and fr_ie["refusal_rate"] is None and
            not fr_ie["trade_observations"] and len(fr_ie["periods"]) == 120 and
            all(sorted(b["country"] for b in p["countries"])==["FR","IE"] for p in fr_ie["periods"]),
            "Country reports cannot supply national counts")
    other=[{**b,"period":p["period"]} for p in fr_ie["periods"] for b in p["countries"]]
    de_sources=(d["de_early"],d["de_late"])
    require(all(x["scope"]["country_selection"]=="DE" for x in de_sources) and
            len({(x["scope"]["target_exact_fei"],x["scope"]["target_exact_reported_name"]) for x in de_sources})==1,
            "German exact-target scope changed")
    scopes=[]
    for window,de in zip(WINDOWS,de_sources):
        key=f"{window[0]}-{window[1]}"
        for country in COUNTRIES:
            if country=="DE":
                metrics=rollup(window,de["report_bins"],("state","rows_checked","summary_germany_rows","exact_matches"),
                               "reconciled_report_rows","no_germany_rows_in_report")
            else:
                selected=[row for row in other if row["country"]==country and window[0]<=int(row["period"][:4])<=window[1]]
                metrics=rollup(window,selected,("state","rows_scanned","expected_from_summary","matched"),
                               "country_month_reconciled","report_no_results")
            scopes.append({"nominal_gap_window":key,"bounded_report_country":country,**metrics})
    france_ireland=[x for x in scopes if x["bounded_report_country"]!="DE"]
    report=canonical["scopedRefusalReport"]
    require(sum(x["screened_rows_in_this_report_scope"] for x in france_ireland)==report["linesScreened"]==4014 and
            sum(x["country_months"] for x in france_ireland)==report["reconciled"]==240 and
            report["exactMatches"]==0 and report["controls"]==2, "Scoped deployed report changed")
    slots=sum(x["country_months"] for x in scopes)
    nonempty=sum(x["screened_nonempty_months"] for x in scopes)
    empty=sum(x["reconciled_report_empty_months"] for x in scopes)
    require(slots==nonempty+empty==360 and nonempty==354 and empty==6, "Scoped lookup denominator changed")
    return {
        "schema_version":"c03-refusal-date-grain.1", "input_sha256":{k:x[1] for k,x in PINS.items()},
        "national_original_groups_attempted":6, "national_original_groups_with_reviewed_replay":4,
        "national_replay_observed_date_envelopes":original,
        "missing_national_groups":[{"nominal_window":p,"national_source_row_count":None} for p in missing],
        "scoped_reports":scopes, "distinct_scoped_country_month_lookups":slots,
        "scoped_nonempty_screened_lookups":nonempty,"scoped_reconciled_report_empty_lookups":empty,
        "new_canonical_refusal_records":0, "national_refusal_rate_or_shipment_denominator":None,
        "limits":[
            "Report empty is an executed scoped report finding, not absence of all national or company activity.",
            "A nonempty scoped report screened with no target match and an empty report are separate outcomes.",
            "Report countries, manufacturer identity contexts, and national source envelopes are distinct. Do not substitute or total the underlying report row counts as a national measure.",
            "Date bounds are observed recorded refusal dates, not proof of uninterrupted coverage; the fixed 2024-present file is bounded through October 23, 2026.",
            "Positive controls are prior witnesses outside the gap evaluation, not new records. No shipment or importer role inferred.",
        ],
    }


if __name__ == "__main__":
    print(json.dumps(reconcile(load()), indent=2))
