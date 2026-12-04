#!/usr/bin/env python3
"""Offline coverage-count audit of four reviewed projections; no originals or rows emitted."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INPUTS = {
    "parity": ("lanes/d-fda-listing-parity/receipt.json", "6b4793884c36f6f4f6aa6275dd51c06cc562d18831d1c46bf8da0c6548fa5ddc"),
    "proof": ("lanes/c04-ordinary-listing-proof-bridge/receipt.json", "fa4e763d52a822f071fe147ffc50e812f2f606b609aca716b0f0db28c2503d89"),
    "directory": ("src/stago-listing-directory.runtime.json", "0e0deb26857099bcd4e7e497749d3aa6cc9ffc16becc352ef31295f811def811"),
    "runtimeBridge": ("src/stago-listing-directory-bridge.runtime.json", "0648e11eb34a8df429cd40ed61e06050f40a202eef49a88f8ab7c3f097590f0b"),
}
PIN = "ea81fd570c6f4cadd8531dc827f17dcda5f76f5b"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_inputs(root=ROOT):
    result = {}
    for name, (path, digest) in INPUTS.items():
        raw = (root / path).read_bytes()
        require(hashlib.sha256(raw).hexdigest() == digest, f"Changed {name} input")
        result[name] = json.loads(raw)
    return result


def unique_index(rows, key):
    index = {r[key]: r for r in rows}
    require(len(index) == len(rows), "Repeated stable directory key")
    return index


def reconcile(parity, proof, directory, runtimeBridge):
    runtime = runtimeBridge
    require(parity["upstream"] == proof["upstreamDirectoryCommit"] == runtime["directoryCommit"] ==
            directory["upstream"]["commit"] == PIN, "Source vintage mismatch")
    by_id = unique_index(directory["rows"], "id")
    dispositions = unique_index(parity["dispositionRows"], "targetId")
    approved = unique_index(proof["ordinaryAuditLinks"], "existingDirectoryId")
    require(by_id.keys() == dispositions.keys() and len(by_id) == 386, "Directory/parity keysets differ")
    require(len(approved) == len(runtime["links"]) == proof["grains"]["existingDirectoryRowsWithOrdinaryProof"] == 34,
            "Ordinary proof denominator mismatch")
    require(all(v["state"] == "exact-filing-tuple-present" for v in approved.values()), "Unapproved source proof")
    expected_bridge = {(r["existingDirectoryId"], r["fei"], r["registrationListingId"], r["fileId"],
                        r["proprietaryNameId"], tuple(r["archiveLocators"])) for r in approved.values()}
    require({(*row[:5], tuple(row[5])) for row in runtime["links"]} == expected_bridge, "Runtime does not match proof")

    exact = {k for k, v in dispositions.items() if v["disposition"] == "exact-tuple-matched"}
    held = {k for k, v in dispositions.items() if v["disposition"] == "held-label-not-exact"}
    require(approved.keys() <= exact and len(exact | held) == len(dispositions), "Incorrect parity classification")
    by_group = {"ordinary_proof": set(approved), "other_exact_parity_only": exact - approved.keys(), "upstream_text_held": held}
    raw_excess = set(unique_index(parity["excessRawOccurrenceRows"], "targetId"))
    require(raw_excess <= by_group["other_exact_parity_only"] and raw_excess ==
            {k for k, v in dispositions.items() if v["originalRawOccurrences"] > v["originalDistinctListingOccurrences"]},
            "Repeated occurrence keys drifted into an unsupported population")

    metrics = {}
    for name, ids in by_group.items():
        metrics[name] = {
            "upstream_directory_keys": len(ids),
            "original_raw_name_occurrences": sum(dispositions[k]["originalRawOccurrences"] for k in ids),
            "original_distinct_listing_occurrences": sum(dispositions[k]["originalDistinctListingOccurrences"] for k in ids),
            "upstream_directory_occurrences": sum(by_id[k]["occurrences"] for k in ids),
            "keys_with_repeated_original_occurrences": len(ids & raw_excess),
        }
    require(tuple(tuple(v.values()) for v in metrics.values()) ==
            ((34, 34, 34, 34, 0), (350, 429, 421, 421, 4), (2, 2, 2, 2, 0)),
            "Aggregate partition changed")
    require(sum(v["original_raw_name_occurrences"] for v in metrics.values()) == parity["counts"]["rawExpandedOccurrences"] == 465
            and sum(v["original_distinct_listing_occurrences"] for v in metrics.values()) ==
            parity["counts"]["distinctListingTupleOccurrences"] == directory["counts"]["expandedObservations"] == 457,
            "Source-occurrence denominators differ")
    require(parity["originalOnlyKeysHeld"] == parity["upstreamOnlyKeysHeld"] == 2, "Nonexact sides must stay separately held")
    return {
        "schema_version": "c04-listing-coverage-boundary.1",
        "input_sha256": {k: digest for k, (_, digest) in INPUTS.items()},
        "upstream_commit": PIN,
        "packaged_on": runtime["packagedOn"],
        "coverage": metrics,
        "original_only_keys_separately_held": parity["originalOnlyKeysHeld"],
        "new_original_captures_or_admissions": 0,
    }


if __name__ == "__main__":
    print(json.dumps(reconcile(**read_inputs()), indent=2))
