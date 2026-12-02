"""Replay pinned public ImportDemo receipt metadata, never download FDA source data."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import argparse
import json
import re
import subprocess

COMMIT = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
REPO = "https://github.com/jhennessy-pharm3r/ImportDemo"
PINS = {
    "coverage": ("data/stago/historical/coverage.json", 296477, "523b911ed7246feed527dd28ad0c5488a11e3fd47e0f3355492634f5ae9b39a8"),
    "audit": ("data/regulated/stago_import_audit.json", 244179, "96004bd9ea90306fa0c59482ad1e851aa84c69717fdbf57e2ecdeec7053286e6"),
    "first": ("data/stago/historical/2016-01.json", 5197, "2249096404e5ef4c82e7fb2ad598b383062aaea578fbc046eb9edd7c917005d7"),
    "last": ("data/stago/historical/2026-10.json", 4233, "58fac33f74684b4f8078d85a3a7e7afed43736b07752d9c3be50f22a22e0f055"),
}
MONTHS = [f"{2016 + i // 12}-{1 + i % 12:02}" for i in range(130)]
COUNT_FIELDS = ("source_rows_scanned", "confirmed_manufacturer_fei", "manufacturer_name_review")
MEMBER_FIELDS = ("rows_scanned", "confirmed_fei", "name_or_filer_review")
AUDIT_FIELDS = ("original_all_industries_csv_rows_scanned", "confirmed_fei_line_rows", "name_review_line_rows")
COMMON_MEMBER = (
    "member", "archiveMember", "sourceMemberCompressedSha256", "sourceMemberUncompressedSha256",
    "sourceMemberCrc32", "compressedBytes", "decompressedBytes", "crcValidated", *MEMBER_FIELDS,
)
DIMENSIONS = {"by_reported_origin": "country", "by_manufacturer_fei": "fei", "by_fda_product_code": "fda_product_code"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def integer(value):
    return type(value) is int and value >= 0


def digest(value):
    return isinstance(value, str) and re.fullmatch("[0-9a-f]{64}", value) is not None


def counts(row, keys):
    v = tuple(row[key] for key in keys)
    require(all(map(integer, v)), "Invalid non-negative receipt count")
    return v


def unique_rows(rows, key):
    result = {}
    for row in rows:
        v = row[key]
        require(v in MONTHS and v not in result, "Unlisted or duplicate month in a comparator")
        result[v] = row
    return result


def same_boundary(standalone, month, receipt):
    require(standalone["month"] == month and
            all(standalone[k] == receipt[k] for k in ("official_archive_url", "archive_bytes")), "Boundary identity differs")
    compare = lambda rows: sorted(tuple(r[k] for k in COMMON_MEMBER) for r in rows)
    require(compare(standalone["source_members"]) == compare(receipt["source_members"]),
            "Boundary member subset differs")
    fields = (*COUNT_FIELDS, "total_matched_and_review_rows")
    require(counts(standalone["counts"], fields) == counts(receipt["counts"], fields),
            "Boundary count subset differs")


def reconcile(coverage, audit, first, last):
    require(coverage["as_of"] == "2026-12-01" and coverage["partial"] is True
            and coverage["required_periods"] == MONTHS and coverage["required_month_count"] == 130
            and audit["available_official_months"] == 130 and audit["full_history_complete"] is False
            and audit["schema_version"] == 1
            and audit["source_type"] == "FDA_original_all_industry_entry_document_product_line",
            "Unexpected coverage vintage or universe")
    a = unique_rows(coverage["archive_audits"], "month")
    b = unique_rows(audit["archive_audits"], "archive_month")
    verified, missing = [m for m in MONTHS if m in a], [m for m in MONTHS if m not in a]
    require(set(a) == set(b) and verified == coverage["verified_months"] == audit["source_periods"]
            and missing == coverage["missing_or_failed_months"] and len(a) == coverage["verified_month_count"],
            "Coverage and summary month membership do not reconcile")
    reg, totals = [], [0, 0, 0]
    month_counts, whole, member_only = {}, {}, []
    compressed, uncompressed, crc, bare_names = set(), set(), set(), []
    for month in MONTHS:
        common = {"month": month, "independentOriginal": "not_replayed", "independentObservedRows": None}
        if month not in a:
            reg.append({**common, "upstreamReceipt": "unknown", "upstreamMembers": None, "upstreamScannedRows": None})
            continue
        m, n = a[month]["manifest"], b[month]
        require(m["month"] == month and m["official_archive_url"] == n["official_source"] ==
                f"https://datadashboard.fda.gov/content/sdata/Shipment-Details-{month}.zip", "Incorrect receipt locator")
        zip_hash = m.get("archive_sha256")
        require(n["archive_sha256"] == zip_hash and (zip_hash is None or digest(zip_hash)),
                "Whole-archive receipt missing or inconsistent")
        require(n["published_gzip_sha256"] == m.get("compressed_rows_sha256") and
                (n["published_gzip_sha256"] is None or digest(n["published_gzip_sha256"])),
                "Published derivative hash does not reconcile")
        members = m["source_members"]
        require(members and n["source_zip_member_crc32_validated"] is True, "No member receipts or CRC status unknown")
        observed = [0, 0, 0]
        scoped_names = set()
        for member in members:
            name = member["member"]
            require(isinstance(name, str) and name and member["archiveMember"] == name and name not in scoped_names
                    and member["crcValidated"] is True, "Invalid or duplicate named member in archive")
            scoped_names.add(name)
            bare_names.append(name)
            c, u, z = (member["sourceMemberCompressedSha256"], member["sourceMemberUncompressedSha256"],
                       member["sourceMemberCrc32"])
            require(digest(c) and digest(u) and isinstance(z, str) and re.fullmatch("[0-9a-f]{8}", z)
                    and c not in compressed and u not in uncompressed, "Invalid or duplicate member digest")
            compressed.add(c)
            uncompressed.add(u)
            crc.add(z)
            observed = [x + y for x, y in zip(observed, counts(member, MEMBER_FIELDS))]
        m_counts = counts(m["counts"], COUNT_FIELDS)
        require(tuple(observed) == m_counts == counts(n, AUDIT_FIELDS)
                and sum(m_counts[1:]) == m["counts"]["total_matched_and_review_rows"]
                and sum(m_counts[1:]) <= m_counts[0]
                and m["counts"].get("filer_name_review", 0) == 0, "Member, archive and summary counts differ")
        totals = [x + y for x, y in zip(totals, m_counts)]
        month_counts[month] = m_counts[1]
        if zip_hash is None:
            member_only.append(month)
        else:
            require(zip_hash not in whole.values(), "Duplicate whole-archive hash receipt")
            whole[month] = zip_hash
        reg.append({**common, "upstreamReceipt": "members_only" if zip_hash is None else "whole_and_members",
                    "upstreamMembers": len(members), "upstreamScannedRows": m_counts[0]})
    require(list(whole) == coverage["whole_zip_sha256_months"]
            and len(whole) == coverage["whole_zip_sha256_month_count"]
            and totals == list(counts(coverage["aggregate_source_rows"], COUNT_FIELDS))
            and coverage["aggregate_source_rows"]["filer_name_review"] == 0
            and totals[0] == coverage["source_rows_fully_scanned_in_verified_months"]
            and totals == list(counts(audit, ("source_all_industry_rows_scanned",
                                             "observed_confirmed_manufacturer_fei_line_rows",
                                             "separate_name_review_line_rows"))), "Vintage totals do not reconcile")
    # Only cardinalities and month sums of three existing views of the SAME line cohort.
    # No dimensional key values or rows are published or used to infer a relationship.
    dimensions = {}
    for tag, key in DIMENSIONS.items():
        seen, monthly = set(), Counter()
        for row in audit[tag]:
            month, val, n = row["month"], row[key], row["line_rows"]
            require(month in a and isinstance(val, str) and (month, val) not in seen and integer(n) and n > 0,
                    "Unexpected or duplicate dimensional bin")
            seen.add((month, val))
            monthly[month] += n
        require(dict(monthly) == month_counts, "Dimensional bin sums do not reconcile to same cohort")
        dimensions[tag] = len(seen)
    same_boundary(first, "2016-01", a["2016-01"]["manifest"])
    same_boundary(last, "2026-10", a["2026-10"]["manifest"])
    require(len(verified) == 67 and len(missing) == 63 and len(whole) == 66 and member_only == ["2026-10"]
            and len(compressed) == 291, "Unexpected reviewed cardinality")
    return {
        "schema": "tradeintelligence.shipment-upstream-reconciliation.v1",
        "scope": "Pinned upstream receipt metadata only; materials, underlying source rows and relationships are not published.",
        "upstream": {"publisher": "ImportDemo project (not FDA original bytes)", "repository": REPO,
                     "commit": COMMIT, "coverageReportedAsOf": coverage["as_of"], "auditGeneratedAt": audit["generated_at"],
                     "objects": [{"path": p, "bytes": size, "sha256": h} for p, size, h in PINS.values()]},
        "counts": {
            "listedMonths": len(MONTHS), "upstreamReceiptMonths": len(verified), "unknownMonths": len(missing),
            "upstreamWholeAndMemberMonths": len(whole), "upstreamMemberOnlyMonths": len(member_only),
            "upstreamMemberReceipts": len(compressed), "distinctUpstreamCompressedMemberDigests": len(compressed),
            "distinctUpstreamUncompressedMemberDigests": len(uncompressed), "distinctUpstreamCrc32Strings": len(crc),
            "distinctBareMemberNames": len(set(bare_names)),
            "upstreamReportedAllIndustryRowsScanned": totals[0], "upstreamFeiSelectedLineRows": totals[1],
            "upstreamNameReviewLineRows": totals[2], "nonAdditiveUpstreamDimensionBucketCounts": dimensions,
            "independentOriginalMonthsReplayed": 0, "independentLineAdmissions": 0,
        },
        "boundaryControls": {"firstCommonFieldsMatch": "2016-01", "lastCommonFieldsMatch": "2026-10"},
        "months": reg,
    }


def decode_unique(b):
    def pairs(items):
        obj = dict(items)
        require(len(obj) == len(items), "Duplicate field in pinned JSON")
        return obj
    return json.loads(b, object_pairs_hook=pairs)


def replay(upstream):
    inputs = {}
    for key, (path, size, expected) in PINS.items():
        b = subprocess.check_output(["git", "-C", upstream, "show", f"{COMMIT}:{path}"])
        require(len(b) == size and sha256(b).hexdigest() == expected, f"Unreviewed source bytes: {path}")
        inputs[key] = decode_unique(b)
    return reconcile(**inputs)


def encode(receipt):
    return json.dumps(receipt, indent=2, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("upstream", type=Path, help="Read-only local ImportDemo Git checkout with the pinned object")
    p.add_argument("--check", type=Path)
    args = p.parse_args()
    encoded = encode(replay(args.upstream))
    if args.check:
        require(args.check.read_bytes() == encoded.encode("utf-8"), "Receipt outside pinned replay")
        print("130 listed months; 67 matched metadata receipts; 63 unknown; no FDA originals replayed")
    else:
        print(encoded, end="")
