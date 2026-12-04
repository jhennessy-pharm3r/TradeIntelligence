"""Counts-only replay of two published aggregate projections; no archive or network reads."""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
PIN = "ea81fd570c6f4cadd8531dc827f17dcda5f76f5b"
PERIODS = ("2026-08", "2026-09", "2026-10")
PINS = {
    "historicalProjection": "9e96f42d4d4ec66c815babb5d987b8e1b449a9d82887002a421b4a8ac1427945",
    "upstreamCoverageMetadata": "17cd21a99abd66aa5c0ce48f2bb68cbaa13437802f12949f221c13a7f6d69379",
    "market-index.json": "5d31c553589d74a400e727d5e73f8a3bb08b5c5d345204d69a39d1c1ee768bd3",
    "market-2026-08.json": "067c5b5510896cd31ec903baed14593abb1bee9d3d9a41ab76a5541c39bd65b6",
    "market-2026-09.json": "47e242a67249cf0b8a4ffac44ae30eb9f1b7da05dbb9ea983d3851045c8e7889",
    "market-2026-10.json": "49111e4a9117fcb7ecbe812c38aa1bbbea7f1cedd239245688f89c0183210704",
}
MARKET_PREFIX = re.compile(r"^(55|56|57|6[0-6])")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_json(path, pin_key):
    raw = path.read_bytes()
    require(sha256(raw).hexdigest() == PINS[pin_key], f"Changed pinned bytes: {pin_key}")
    return json.loads(raw)


def members(rows, market):
    keys = (("compressedSha256", "uncompressedSha256", "crc32", "sourceRows") if market else
            ("sourceMemberCompressedSha256", "sourceMemberUncompressedSha256", "sourceMemberCrc32", "rows_scanned"))
    projected = {}
    for row in rows:
        compressed, plain, crc, count = (row[k] for k in keys)
        name = row["archiveMember"]
        require(name not in projected and re.fullmatch(r"[0-9a-f]{64}", compressed) and
                re.fullmatch(r"[0-9a-f]{64}", plain) and re.fullmatch(r"[0-9a-fA-F]{8}", crc) and
                type(count) is int and count > 0 and (market or row["crcValidated"] is True),
                "Invalid or duplicate member metadata")
        projected[name] = compressed, plain, crc.lower(), count
    require(bool(projected), "Missing member metadata")
    return projected


def reconcile(history, source, index, shards):
    require(history["upstreamCommit"] == index["upstream"] == PIN and
            history["tier"] == index["tier"] == "reviewed-upstream", "Wrong source snapshot or tier")
    selected_feis = {r[1] for r in history["rows"]}
    require(len(selected_feis) == 10 and tuple(p["period"] for p in index["periods"]) == PERIODS,
            "Changed scoped cohort")
    require(len(set(archive["month"] for archive in source["archive_audits"])) == len(source["archive_audits"]),
            "Repeated historical archive month")
    h = {x["month"]: x["manifest"] for x in source["archive_audits"] if x["month"] in PERIODS}
    hr = {x["month"]: x for x in history["months"] if x["month"] in PERIODS}
    require(h.keys() == hr.keys() == shards.keys() == set(PERIODS), "Changed period coverage")

    result = []
    distinct_member_digests = set()
    for idx in index["periods"]:
        m = idx["period"]
        shard, historical, historical_period = shards[m], h[m], hr[m]
        require(shard["period"] == historical["month"] == m and
                shard["sourceUrl"] == idx["sourceUrl"] == historical["official_archive_url"] and
                idx["sha256"] == PINS[idx["file"]] and idx["file"] == f"market-{m}.json" and
                historical["archive_sha256"] == historical_period["zipSha256"], "Wrong period or source pin")
        older = members(historical["source_members"], market=False)
        market = members(shard["weeklySources"], market=True)
        require(older == market == members(idx["weeklySources"], market=True), "Reported source member sets differ")
        distinct_member_digests.update(v[1] for v in market.values())
        all_rows = sum(v[3] for v in market.values())
        require(all_rows == shard["sourceRows"] == idx["sourceRows"] == historical_period["sourceRows"] ==
                historical["counts"]["source_rows_scanned"], "Reporting denominators differ")
        m_rows = shard["rows"]
        h_rows = [row for row in history["rows"] if row[0] == m]
        for rows in (m_rows, h_rows):
            require(all(len(r) == 6 and type(r[-1]) is int and r[-1] > 0 for r in rows) and
                    len({tuple(r[:-1]) for r in rows}) == len(rows), "Invalid or duplicate aggregate group")
        market_weights = sum(r[-1] for r in m_rows)
        mfr_weights = sum(r[-1] for r in h_rows)
        require(all(MARKET_PREFIX.match(r[1]) for r in m_rows) and len(m_rows) == shard["groups"] == idx["groups"] and
                market_weights == shard["selectedRows"] == idx["selectedRows"] ==
                sum(w["selectedRows"] for w in shard["weeklySources"]), "Market selection differs")
        name_review = historical["counts"]["manufacturer_name_review"]
        require(mfr_weights == historical["counts"]["confirmed_manufacturer_fei"] == historical_period["exact"] and
                name_review == historical_period["candidates"] and historical["counts"]["filer_name_review"] == 0,
                "Historical projection differs")
        market_at_selected_feis = sum(r[-1] for r in m_rows if r[0] in selected_feis)
        historical_in_market_prefixes = sum(r[-1] for r in h_rows if MARKET_PREFIX.match(r[3]))
        require(market_at_selected_feis == historical_in_market_prefixes == 0,
                "Scoped cohort exclusion no longer reproduces; reassess before drawing conclusions")
        result.append({"archive_month": m, "matched_reported_members": len(market),
                       "shared_upstream_all_industry_rows_reported_scanned": all_rows,
                       "market_group_bins": len(m_rows), "market_weighted_occurrences": market_weights,
                       "historical_selected_manufacturer_group_bins": len(h_rows),
                       "historical_selected_manufacturer_weighted_occurrences": mfr_weights,
                       "historical_separate_manufacturer_name_review_occurrences": name_review,
                       "market_weighted_occurrences_at_selected_manufacturer_feis": market_at_selected_feis,
                       "historical_selected_manufacturer_occurrences_in_market_prefix_scope": historical_in_market_prefixes})

    sums = Counter()
    for item in result:
        sums.update({k:v for k,v in item.items() if k != "archive_month"})
    require(sums["matched_reported_members"] == len(distinct_member_digests) == 13 and
            (sums["shared_upstream_all_industry_rows_reported_scanned"], sums["market_weighted_occurrences"],
             sums["market_group_bins"]) == tuple(index["totals"][k] for k in ("sourceRows", "selectedRows", "groups")),
            "Combined denominator or Market totals differ")
    return {
        "schema_version": "c03-market-archive-denominator.1", "upstream_commit": PIN, "input_sha256": PINS,
        "market_fda_industry_prefixes": ["55", "56", "57", "60–66"], "archive_months": result, "totals": dict(sums),
        "independent_original_archives_replayed": False, "historical_filer_role_occurrences": None,
        "limits": [
            "Same reported member name, compressed and uncompressed fingerprints, CRC and row count; original FDA bytes were not independently replayed.",
            "Shared all-industry denominator is counted once at archive-occurrence grain. Selected Market and historical projections are differently filtered; do not add them to create a new Market or company population.",
            "No overlap observed at the selected manufacturer FEIs and Market prefix scope in these three reviewed upstream months. Not company or industry absence, unique shipments, product identity, ownership, a customs classification, or legal origin.",
            "Manufacturer name-review counts remain a different tier. A source's zero filer-name-review candidates is not a verified count of importers or filer activity.",
        ],
    }


def inputs(coverage, market_folder):
    return (read_json(ROOT / "src/stago-history/runtime.json", "historicalProjection"),
            read_json(coverage, "upstreamCoverageMetadata"),
            read_json(market_folder / "market-index.json", "market-index.json"),
            {m: read_json(market_folder / f"market-{m}.json", f"market-{m}.json") for m in PERIODS})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--coverage", required=True, type=Path, help="Pinned public upstream coverage metadata")
    parser.add_argument("--market-data", required=True, type=Path, help="Existing built data folder")
    args = parser.parse_args()
    print(json.dumps(reconcile(*inputs(args.coverage, args.market_data)), indent=2, ensure_ascii=False))
