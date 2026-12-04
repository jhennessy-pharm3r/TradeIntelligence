"""Offline exact FEI-width boundary for one pinned public FDA Registration archive."""
import argparse
from collections import Counter, defaultdict
import csv
from hashlib import sha256
import io
import json
from pathlib import Path
import re
import zipfile

ROOT = Path(__file__).resolve().parents[2]
PINS = {
    "baseline": ("docs/audits/data-consolidation-baseline-2026-12-03.json", "95400c1d6c168db1d784d3eaa57981179f8fc7a87aea41cd73d7f870c5c5ee89"),
    "prior": ("docs/audits/stago-original-coverage-recheck-2026-12-03.json", "cdad08f9da404bb137b3b7de1ece0547051b51323d924bfb1c585dd3d50c4b8d"),
    "parity": ("lanes/d-fda-listing-parity/receipt.json", "6b4793884c36f6f4f6aa6275dd51c06cc562d18831d1c46bf8da0c6548fa5ddc"),
}
ZIP_SHA = "6b6f3f62e4cbb101bf6d52a90087dbeb6314138e4de4dd7a58c75dbde5976cfd"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sources():
    docs = []
    for label, (path, pin) in PINS.items():
        raw = (ROOT / path).read_bytes()
        require(sha256(raw).hexdigest() == pin, f"Changed {label} evidence pin")
        docs.append(json.loads(raw))
    return docs


def partition(h):
    selected = {r["fei"] for r in h["exactFeis"]}
    candidates = {r["fei"] for r in h["candidateFeis"]}
    previous = {r["fei"] for r in h["candidateFeis"] if r["coveredByOlderCurrentRegistryCheck"]}
    omitted = candidates - previous
    require(len(selected) == len(h["exactFeis"]) == 10 and len(candidates) == len(h["candidateFeis"]) == 30 and
            not selected & candidates and len(previous) == 22 and len(omitted) == 8 and
            all(re.fullmatch(r"[1-9][0-9]*", key) for key in selected | candidates),
            "Changed exact historical cohort")
    return selected, previous, omitted


def scan(text, cohorts):
    selected, previously, omitted = cohorts
    keys = selected | previously | omitted
    rows = csv.reader(text, delimiter="|")
    header = next(rows)
    require(len(header) == len(set(header)) == 15 and {"FEI_NUMBER", "REG_KEY", "ADDRESS_TYPE_ID"} <= set(header),
            "Changed Registration column set")
    feicol, regcol, rolecol = (header.index(k) for k in ("FEI_NUMBER", "REG_KEY", "ADDRESS_TYPE_ID"))
    seen, held, pairs = Counter(), [], defaultdict(set)
    for loc, row in enumerate(rows, 2):
        if not any(row):
            continue
        seen["logical_nonblank_rows"] += 1
        if len(row) > len(header) and not any(row[len(header):]):
            row = row[:len(header)]
            seen["extra_empty_trailing_field_aligned"] += 1
        if len(row) != len(header):
            # This is a literal-token identity boundary only. Do not repair or admit the row.
            tokens = {word for field in row for word in re.findall(r"[0-9]+", field)}
            hit = len(keys & tokens)
            require(hit == 0, "Width-held row could contain a scoped exact FEI")
            held.append({"logical_record_including_header": loc, "fields": len(row),
                         "expected_fields": len(header), "scoped_exact_numeric_token_hits": hit, "admitted": False})
            continue
        seen["aligned_exact_field_rows_screened"] += 1
        fei, reg, role = (row[n] for n in (feicol, regcol, rolecol))
        if fei in keys:
            require(bool(re.fullmatch(r"[1-9][0-9]*", reg)), "Scoped row has invalid registration key")
            pairs[fei,role,reg].add(loc)
    require(seen["aligned_exact_field_rows_screened"] + len(held) == seen["logical_nonblank_rows"],
            "Source row accounting differs")
    tiers = {}
    for name, members in zip(("selected_historical_manufacturer", "candidate_prior_check", "candidate_previously_omitted"), cohorts):
        matched = {(f, r, k): visits for (f, r, k), visits in pairs.items() if f in members}
        f_only = {(f,k) for f,r,k in matched if r == "F"}
        nonf = {(f,k) for f,r,k in matched if r != "F"}
        tiers[name] = {
            "reviewed_fei_keys": len(members), "distinct_feis_with_any_exact_aligned_field_match":len({f for f,_,_ in matched}),
            "filed_f_address_rows":sum(len(v) for (_,r,_),v in matched.items() if r=="F"),
            "other_address_type_rows":sum(len(v) for (_,r,_),v in matched.items() if r!="F"),
            "other_address_fei_registration_keys_also_in_f_address_rows":len(nonf & f_only),
            "distinct_exact_fei_registration_keys":len(f_only | nonf),
        }
    return dict(seen), held, tiers


def replay(archive_path, docs):
    baseline, prior, parity = docs
    data = archive_path.read_bytes()
    require(len(data) == 2094568 and sha256(data).hexdigest() == ZIP_SHA, "Changed Registration archive bytes")
    witness = next(x for x in parity["sources"] if x["table"] == "Registration")
    require(witness["sha256"] == prior["registry"]["sourceSha256"] == ZIP_SHA, "Prior archive pins disagree")
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        require(z.namelist() == ["Registration.txt"], "Changed Registration member list")
        info = z.getinfo("Registration.txt")
        require(info.date_time[:3] == (2026,11,30) and witness["packagingDate"] == [2026,11,30] and
                f"{info.CRC:08x}" == witness["memberCrc32"] and info.file_size == witness["memberBytes"],
                "Changed package date or member metadata")
        member = z.read(info)
    require(sha256(member).hexdigest() == witness["memberSha256"], "Changed Registration member digest")
    seen, held, tiers = scan(io.StringIO(member.decode("cp1252", errors="strict"), newline=""), partition(baseline["history"]))
    require(seen == {"logical_nonblank_rows":45129, "aligned_exact_field_rows_screened":45128,
                     "extra_empty_trailing_field_aligned":1} and len(held) == 1 and
            (held[0]["logical_record_including_header"], held[0]["fields"], held[0]["expected_fields"]) == (12837,16,15),
            "Unexpected accounting or quarantine")
    expected = ((10,7,7,4,4,7), (22,0,0,0,0,0), (8,0,0,0,0,0))
    require(tuple(tuple(v.values()) for v in tiers.values()) == expected, "Exact FEI scope no longer reconciles")
    return {
        "schema_version":"c03-fixed-weekly-fei-scope.1", "source":witness["url"], "zip_sha256":ZIP_SHA,
        "member_sha256":witness["memberSha256"], "member_crc32":witness["memberCrc32"], "source_package_date_unzoned":"2026-11-30",
        "input_sha256":{k:digest for k,(_,digest) in PINS.items()}, "rows":seen, "excluded_width_held_records":held,
        "historical_retained_cohort_scanned_by_exact_fei_only":tiers,
        "limits":[
            "One fixed weekly FDA package only. No registry query beyond its exact FEI field; no names, affiliates or loose matches.",
            "No literal token hit in the width-held row is not a corrected parse, source status or a new observation.",
            "Address role labels are as filed. Four non-F rows have existing F-address FEI/registration keys, not extra identities.",
            "No current registration status, historical registration interval, operations, ownership, legal importer activity, or shipment absence is determined.",
        ],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--registration", required=True, type=Path, help="Already retained pinned public Registration.zip")
    args = parser.parse_args()
    print(json.dumps(replay(args.registration, sources()), indent=2))
