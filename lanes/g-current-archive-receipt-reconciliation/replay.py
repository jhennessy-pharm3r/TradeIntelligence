"""Reconcile immutable ImportDemo metadata only; never fetch or open FDA source rows."""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

REPO = "https://github.com/jhennessy-pharm3r/ImportDemo"
CURRENT = "ea81fd570c6f4cadd8531dc827f17dcda5f76f5b"
PRIOR = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
COVERAGE = "data/stago/historical/coverage.json"
PINS = {
    "coverage": (CURRENT, COVERAGE, 561240, "17cd21a99abd66aa5c0ce48f2bb68cbaa13437802f12949f221c13a7f6d69379"),
    "prior": (PRIOR, COVERAGE, 296477, "523b911ed7246feed527dd28ad0c5488a11e3fd47e0f3355492634f5ae9b39a8"),
    "availability": (CURRENT, "data/stago/archive_availability.json", 2036, "775093f563989752802bfbe17769cc1dbb1817686f1e3d87e689187e1f7f471d"),
    "summary": (CURRENT, "data/regulated/stago_import_audit.json", 436279, "5226d629299fe1f0f2c745155d4c591238d53848c8206a41247bcbb7e4b13bb4"),
    "candidates": (CURRENT, "data/regulated/stago_historical_fei_review.json", 113985, "f3aac180aa9c24bb11b55639f59b3d7d0b19e5ca5e32b2f50dc0b042ea1c92d7"),
    "registry": (CURRENT, "data/regulated/stago_candidate_registry_review.json", 8785, "a074690afd73ddeb6e6b8abe467443904c327326629b6f27f350d88ba59f994e"),
    "first": (CURRENT, "data/stago/historical/2016-01.json", 5197, "2249096404e5ef4c82e7fb2ad598b383062aaea578fbc046eb9edd7c917005d7"),
    "last": (CURRENT, "data/stago/historical/2026-10.json", 4233, "58fac33f74684b4f8078d85a3a7e7afed43736b07752d9c3be50f22a22e0f055"),
}
MONTHS = tuple(f"{2016 + i // 12}-{1 + i % 12:02}" for i in range(130))
UNKNOWN = ("2021-07", "2025-03")
SOURCE_COUNTS = ("source_rows_scanned", "confirmed_manufacturer_fei", "manufacturer_name_review")
AUDIT_COUNTS = ("original_all_industries_csv_rows_scanned", "confirmed_fei_line_rows", "name_review_line_rows")
MEMBER_COUNTS = ("rows_scanned", "confirmed_fei", "name_or_filer_review", "rows_accepted", "rows_rejected", "unmatched")
ARCHIVE_COUNTS = (*SOURCE_COUNTS, "rows_accepted", "rows_rejected", "unmatched")
MEMBER_DIGESTS = ("sourceMemberCompressedSha256", "sourceMemberUncompressedSha256")
MEMBER_COMPARISON = ("member", "archiveMember", *MEMBER_DIGESTS, "sourceMemberCrc32", "compressedBytes",
                     "decompressedBytes", "crcValidated", *MEMBER_COUNTS[:3])
OVERLAP_PERIODS = ("2024-10", "2024-11")
ARCHIVE_STATE = "upstream_hash_reported"


def require(ok, why):
    if not ok:
        raise ValueError(why)


def values(obj, keys):
    data = tuple(obj[k] for k in keys)
    require(all(type(v) is int and v >= 0 for v in data), "Invalid aggregate count")
    return data


def digest(value, n=64):
    return isinstance(value, str) and re.fullmatch(r"[0-9a-f]{%d}" % n, value) is not None


def unique_months(rows, key):
    out = {}
    for row in rows:
        month = row[key]
        require(month in MONTHS and month not in out, "Duplicate or unlisted archive receipt month")
        out[month] = row
    return out


def common_members(manifest):
    return sorted(tuple(r[key] for key in MEMBER_COMPARISON) for r in manifest["source_members"])


def valid_fei(value):
    return isinstance(value, str) and re.fullmatch(r"[0-9]{1,10}", value) is not None


def reconcile(coverage, prior, availability, summary, candidates, registry, first, last):
    listed = list(MONTHS)
    require(coverage["as_of"] == candidates["as_of"] == "2026-12-02"
            and prior["as_of"] == "2026-12-01" and coverage["partial"] is True
            and availability == {"count": 130, "earliest": MONTHS[0], "latest": MONTHS[-1], "periods": listed}
            and coverage["required_periods"] == prior["required_periods"] == listed
            and coverage["required_month_count"] == summary["available_official_months"] == 130
            and summary["full_history_complete"] is False and summary["schema_version"] == 1
            and summary["source_type"] == "FDA_original_all_industry_entry_document_product_line",
            "Unexpected source vintage, grain, or listed universe")
    current = unique_months(coverage["archive_audits"], "month")
    old = unique_months(prior["archive_audits"], "month")
    reported = unique_months(summary["archive_audits"], "archive_month")
    found = [m for m in MONTHS if m in current]
    missing = [m for m in MONTHS if m not in current]
    require(set(current) == set(reported)
            and found == coverage["verified_months"] == summary["source_periods"] == candidates["source_periods"]
            == coverage["whole_zip_sha256_months"]
            and tuple(missing) == tuple(coverage["missing_or_failed_months"]) == UNKNOWN
            and len(found) == coverage["verified_month_count"] == coverage["whole_zip_sha256_month_count"] == 128
            and len(old) == 67 and set(old) <= set(current),
            "Archive coverage, availability and summary membership differ")
    months, totals_by_month, zip_sha = [], {}, set()
    members_by_payload = defaultdict(list)
    compressed_hash, uncompressed_hash, crc32 = set(), set(), set()
    for month in MONTHS:
        common = {"month": month, "independentOriginalState": "not_replayed", "independentObservedRows": None}
        if month not in current:
            months.append({**common, "upstreamReceiptState": "unknown", "archive": None, "counts": None})
            continue
        m, n = current[month]["manifest"], reported[month]
        require(m["month"] == month and m["official_archive_url"] == n["official_source"] ==
                f"https://datadashboard.fda.gov/content/sdata/Shipment-Details-{month}.zip", "Wrong receipt locator")
        z = m["archive_sha256"]
        require(digest(z) and z == n["archive_sha256"] and z not in zip_sha
                and values(m, ("archive_bytes",))[0] > 0
                and m["source_members"] and n["source_zip_member_crc32_validated"] is True
                and m["publication_status"] == "full ZIP SHA-256 and all member CRCs verified; matched rows only"
                and n["published_gzip_sha256"] is None and m.get("compressed_rows_sha256") is None,
                "Invalid or duplicate archive digest, member validation or derivative state")
        zip_sha.add(z)
        local_names, member_sums = set(), [0] * len(MEMBER_COUNTS)
        for r in m["source_members"]:
            c, u = (r[k] for k in MEMBER_DIGESTS)
            crc, name = r["sourceMemberCrc32"], r["member"]
            counts = values(r, MEMBER_COUNTS)
            scanned, fei, name_review, accepted, rejected, unmatched = counts
            require(isinstance(name, str) and name and name not in local_names and r["archiveMember"] == name
                    and r["crcValidated"] is True and digest(c) and digest(u) and digest(crc, 8)
                    and min(values(r, ("compressedBytes", "decompressedBytes"))) > 0
                    and scanned == accepted + rejected and accepted == fei + name_review + unmatched,
                    "Invalid member receipt, arithmetic or scoped name")
            local_names.add(name)
            compressed_hash.add(c)
            uncompressed_hash.add(u)
            crc32.add(crc)
            members_by_payload[(c, u)].append((month, name, crc, r["compressedBytes"], r["decompressedBytes"], counts))
            member_sums = [a + b for a, b in zip(member_sums, counts)]
        values_for_month = values(m["counts"], ARCHIVE_COUNTS)
        require(tuple(member_sums) == values_for_month and values_for_month[:3] == values(n, AUDIT_COUNTS)
                and sum(values_for_month[1:3]) == m["counts"]["total_matched_and_review_rows"]
                and values(m["counts"], ("filer_name_review", "duplicate_source_ids")) == (0, 0),
                "Archive, member and summary counts diverge")
        totals_by_month[month] = values_for_month
        if month in old:
            prior_m = old[month]["manifest"]
            require(prior_m["archive_bytes"] == m["archive_bytes"]
                    and common_members(prior_m) == common_members(m)
                    and values(prior_m["counts"], SOURCE_COUNTS) == values_for_month[:3]
                    and (prior_m.get("archive_sha256") == z if month != "2026-10"
                         else prior_m.get("archive_sha256") is None),
                    "Prior 67-month common fields did not remain stable")
        months.append({**common, "upstreamReceiptState": ARCHIVE_STATE,
                       "archive": {"sha256ReportedByUpstream": z, "bytesReportedByUpstream": m["archive_bytes"],
                                   "memberReceipts": len(local_names)},
                       "counts": dict(zip(("scannedRows", "manufacturerFeiSelectedLines", "manufacturerNameReviewLines",
                                           "acceptedRows", "rejectedRows", "unmatchedRows"), values_for_month))})
    totals = tuple(map(sum, zip(*totals_by_month.values())))
    require(totals[:3] == (618060224, 13239, 2257)
            == values(coverage["aggregate_source_rows"], SOURCE_COUNTS)
            == values(summary, ("source_all_industry_rows_scanned",
                                "observed_confirmed_manufacturer_fei_line_rows", "separate_name_review_line_rows"))
            and totals[0] == coverage["source_rows_fully_scanned_in_verified_months"]
            and totals[4] == 1 and coverage["aggregate_source_rows"]["filer_name_review"] == 0,
            "Unexpected archive-scoped totals")
    duplicate_pairs = [(k, s) for k, s in members_by_payload.items() if len(s) > 1]
    require(len(members_by_payload) == len(compressed_hash) == len(uncompressed_hash) == len(crc32) == 555
            and sum(map(len, members_by_payload.values())) == 556 and len(duplicate_pairs) == 1,
            "Unexpected payload duplication or incompatible member digest equality")
    (dc, du), occurrences = duplicate_pairs[0]
    x, y = occurrences
    require((x[0], y[0]) == OVERLAP_PERIODS and x[1] != y[1] and x[2:] == y[2:]
            and x[-1][:3] == (1351782, 35, 0), "Reviewed cross-archive overlap changed")
    verified_keys, by_month = set(), Counter()
    for row in summary["by_manufacturer_fei"]:
        month, key = row["month"], row["fei"]
        line_count = values(row, ("line_rows",))[0]
        require(month in current and valid_fei(key) and (month, key) not in verified_keys and line_count > 0,
                "Unexpected or duplicated FEI-count bin")
        verified_keys.add((month, key))
        by_month[month] += line_count
    feis = {key for _, key in verified_keys}
    require(dict(by_month) == {m: v[1] for m, v in totals_by_month.items()}
            and len(feis) == 10 and len(verified_keys) == 594
            and values(summary, ("verified_customs_htsus_links", "verified_material_level_import_links",
                                 "verified_product_level_import_links")) == (0, 0, 0), "Upstream FEI rollup differs")
    candidate_feis = set()
    candidate_tot = 0
    for row in candidates["records"]:
        key = row["fei"]
        line_count = values(row, ("line_rows",))[0]
        periods = row["observed_archive_months"]
        require(valid_fei(key) and key not in feis and key not in candidate_feis and line_count > 0
                and len(periods) == len(set(periods)) and set(periods) and set(periods) <= set(found)
                and row["relationship_status"] == "manufacturer_name_review_only"
                and row["physical_address_status"] == "not_verified"
                and row["group_ownership_at_record_date_verified"] is False,
                "Candidate was duplicated or promoted beyond reported scope")
        candidate_feis.add(key)
        candidate_tot += line_count
    require((len(candidate_feis), candidate_tot, 0) == (30, totals[2], 0)
            == values(candidates, ("additional_distinct_candidate_FEIs", "original_unresolved_candidate_name_lines",
                                   "manufacturer_name_rows_without_valid_fei")), "Name-review bins disagree")
    registry_feis = set()
    for row in registry["records"]:
        key = row["fei"]
        require(key in candidate_feis and key not in registry_feis
                and values(row, ("current_fda_registration_match_count",)) == (0,)
                and row["current_fda_registration_rows"] == []
                and row["group_ownership_and_current_operation_verified"] is False, "Older registry subset differs")
        registry_feis.add(key)
    require(len(registry_feis) == registry["candidate_FEIs"] == 22
            and registry["candidate_current_registry_matches"] == 0
            and len(registry["candidate_source_periods"]) == 56
            and set(registry["candidate_source_periods"]) <= set(found), "Registry subset vintage differs")
    for month, standalone in ((MONTHS[0], first), (MONTHS[-1], last)):
        m = current[month]["manifest"]
        require(standalone["month"] == month and standalone.get("archive_sha256") is None
                and standalone["official_archive_url"] == m["official_archive_url"]
                and standalone["archive_bytes"] == m["archive_bytes"]
                and common_members(standalone) == common_members(m)
                and values(standalone["counts"], SOURCE_COUNTS) == totals_by_month[month][:3],
                "Legacy standalone boundary does not match shared fields")
    return {
        "schema": "tradeintelligence.upstream-fda-archive-receipt-v2",
        "upstream": {"repository": REPO, "commit": CURRENT, "priorCommit": PRIOR, "reportedAsOf": coverage["as_of"],
                     "auditGeneratedAt": summary["generated_at"],
                     "objects": [{"commit": v[0], "path": v[1], "bytes": v[2], "sha256": v[3]} for v in PINS.values()]},
        "scope": "Public upstream receipt metadata only. Not an independent FDA replay or a count of unique source lines.",
        "summary": {"listedMonths": len(MONTHS), "upstreamFullZipHashMonths": len(zip_sha),
                    "unknownMonths": len(missing), "newReceiptMonthsSincePrior": len(current) - len(old),
                    "priorPeriodUpgradedFromMemberOnly": "2026-10",
                    "upstreamMemberReceipts": 556, "distinctUpstreamCompressedDigests": 555,
                    "distinctUpstreamUncompressedDigests": 555,
                    "upstreamArchiveScopedScannedRows": totals[0],
                    "upstreamArchiveScopedManufacturerFeiSelectedLines": totals[1],
                    "upstreamArchiveScopedManufacturerNameReviewLines": totals[2],
                    "upstreamArchiveScopedRejectedRows": totals[4],
                    "upstreamDistinctSelectionFeiKeys": len(feis),
                    "upstreamDistinctCandidateFeiKeys": len(candidate_feis),
                    "olderUpstreamRegistrySubsetChecked": len(registry_feis),
                    "olderUpstreamRegistrySubsetNotChecked": len(candidate_feis - registry_feis),
                    "independentFDAOriginalMonthsReplayed": 0, "independentFDALineAdmissions": 0},
        "overlap": {"months": list(OVERLAP_PERIODS), "compressedSha256": dc, "uncompressedSha256": du,
                    "upstreamRowsScannedPerOccurrence": x[-1][0], "upstreamManufacturerFeiLinesPerOccurrence": x[-1][1],
                    "upstreamNameReviewLinesPerOccurrence": x[-1][2],
                    "rule": "Byte-equal member payload appears at two locators. Keep archive totals; do not report ecosystem-wide deduplication."},
        "boundaryControls": {"legacyCommonFieldsMatch": [MONTHS[0], MONTHS[-1]],
                             "legacyWholeZipHashesPresent": False},
        "months": months,
    }


def decode(payload):
    def unique(fields):
        obj = dict(fields)
        require(len(obj) == len(fields), "Duplicate field in input")
        return obj
    return json.loads(payload, object_pairs_hook=unique)


def load_inputs(path):
    result = {}
    for key, (commit, locator, size, expected) in PINS.items():
        payload = subprocess.check_output(["git", "-C", path, "show", f"{commit}:{locator}"])
        require(len(payload) == size and sha256(payload).hexdigest() == expected, f"Unreviewed bytes: {locator}")
        result[key] = decode(payload)
    return result


def encode(receipt):
    return json.dumps(receipt, ensure_ascii=False, indent=2) + "\n"


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("checkout", type=Path, help="Local read-only Git object store containing both ImportDemo source pins")
    p.add_argument("--check", type=Path)
    args = p.parse_args()
    output = encode(reconcile(**load_inputs(args.checkout)))
    if args.check:
        require(args.check.read_bytes() == output.encode(), "Receipt does not replay byte-for-byte")
        print("130 months; 128 upstream whole-ZIP receipts; 2 unknown; 1 cross-archive member payload repeat; no independent admissions")
    else:
        print(output, end="")
