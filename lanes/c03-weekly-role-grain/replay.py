"""Counts-only comparison of a frozen FDA reporting package and a retained archive projection."""
from collections import Counter
from hashlib import sha256
import importlib.util
from itertools import product
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
LANES = HERE.parent
FILES = {
    "scope_method": ("c03-archive-role-month-reconciliation/reconcile.py", "edb6e8fb07384df0849e2b1ef66b6ff32fdbacbd0847ae84f88172213a878bbf"),
    "weekly_method": ("c03-fda-weekly-directional-boundary/replay.py", "1d4cd63bf0bd8fce4caf4923152bb45dffb159ce578946b26c2ecc37a00028b6"),
}


def require(test, message):
    if not test:
        raise ValueError(message)


def load_method(key):
    relative, digest = FILES[key]
    path = LANES / relative
    require(sha256(path.read_bytes()).hexdigest() == digest, "Changed method pin: " + key)
    spec = importlib.util.spec_from_file_location("pinned_" + key, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def scope_bridge(inputs, validated):
    """Classify endpoints only by positive exact ordered pairs, never by an anchor alone."""
    weekly, history = inputs["weekly"], inputs["baseline"]["history"]
    matrix = weekly["pairMatrix"]
    historical = {row["fei"] for row in history["exactFeis"]}
    no_key = {row["historicalFei"] for row in weekly["heldHistoricalFeisNotSearchedAsExactRoleKeys"]}
    anchored = historical - no_key
    pair_keys = {(row["manufacturerFei"], row["importerFei"]) for row in matrix}
    require(len(matrix) == len(pair_keys) and pair_keys == set(product(anchored, repeat=2)),
            "Weekly exact ordered pair matrix changed")
    count_keys = ("manufacturerReportRows", "importerReportRows", "bothDirectionsAtPairFileGrain",
                  "distinctPairFileIds")
    exact = Counter()
    status = Counter()
    roles = set(), set()
    for row in matrix:
        counts = tuple(row[k] for k in count_keys)
        require(all(type(n) is int and n >= 0 for n in counts), "Invalid direction count")
        manufacturer, importer, both, union = counts
        require(both <= min(manufacturer, importer) and union == manufacturer + importer - both,
                "Weekly direction counts do not reconcile at pair-file grain")
        expected = "already_replayed_exact_pair" if union else "no_literal_match_in_either_replayed_file"
        require(row["status"] == expected, "Weekly pair status disagrees with direction counts")
        status[expected] += 1
        if union:
            roles[0].add(row["manufacturerFei"])
            roles[1].add(row["importerFei"])
        exact.update(dict(zip(count_keys, counts)))
    require(dict(status) == weekly["pairMatrixStatusCounts"] and all(
        exact[key] == weekly["wholeDirectionRowPartitions"][direction]["bothScopedKeys"]
        for key, direction in zip(count_keys, ("manufacturer_report", "importer_report"))
    ), "Weekly exact pair counts do not reconcile to whole-file scans")

    weights = Counter()
    for month, fei, *_, weight in inputs["runtime"]["rows"]:
        weights[fei, month] += weight

    mfr, imp = roles
    strata = {
        "positive_weekly_manufacturer_endpoint_only": mfr - imp,
        "positive_weekly_importer_endpoint_only": imp - mfr,
        "positive_weekly_endpoint_in_both_roles": mfr & imp,
        "anchored_without_positive_pair_in_matrix": anchored - (mfr | imp),
        "unknown_weekly_endpoint_no_exact_key": no_key,
    }
    require(sum(map(len, strata.values())) == len(historical)
            and set().union(*strata.values()) == historical, "Endpoint strata are not disjoint")
    coverage = {}
    for name, ids in strata.items():
        covered = [weight for (fei, _), weight in weights.items() if fei in ids]
        coverage[name] = {"historical_manufacturer_feis": len(ids),
                          "historical_positive_fei_months": len(covered),
                          "historical_weighted_manufacturer_archive_occurrences": sum(covered)}
    expected = validated["manufacturer_selected_projection"]
    for got, want in (("historical_manufacturer_feis", "fei_count"),
                      ("historical_positive_fei_months", "positive_slots"),
                      ("historical_weighted_manufacturer_archive_occurrences", "weighted_archive_occurrences")):
        require(sum(row[got] for row in coverage.values()) == expected[want],
                "Historical manufacturer partition is not exhaustive")
    return {
        "schema_version": "c03-weekly-role-grain.1",
        "input_sha256": validated["input_sha256"],
        "weekly_package_date_unzoned": weekly["memberPackagingDateUnzoned"],
        "weekly_exact_ordered_pair_matrix": {
            "checked_pairs": len(pair_keys),
            "positive_pairs": status["already_replayed_exact_pair"],
            "no_literal_match_in_pair_scope": status["no_literal_match_in_either_replayed_file"],
            "manufacturer_report_rows": exact[count_keys[0]],
            "importer_report_rows": exact[count_keys[1]],
            "manufacturer_report_only_pair_file_keys": exact[count_keys[0]] - exact[count_keys[2]],
            "importer_report_only_pair_file_keys": exact[count_keys[1]] - exact[count_keys[2]],
            "both_reporting_directions_pair_file_keys": exact[count_keys[2]],
            "distinct_ordered_pair_file_keys": exact[count_keys[3]],
        },
        "historical_manufacturer_projection_partition_by_weekly_endpoint": coverage,
        "historical_filer_occurrences": None,
        "independent_shipments_observed": None,
        "limits": [
            "Weekly endpoint roles refer only to positive exact ordered pairs in the source scope, including where only one reporting direction records the pair.",
            "Classifying an existing historical manufacturer FEI by a positive weekly endpoint does not identify historical filer activity or assign a role historically.",
            "Weekly pair×FILE identities, reporting rows and historical weighted archive occurrences are different grains. They cannot be added, matched by equal counts, or interpreted as unique shipments.",
            "An exact weekly anchor without a positive pair describes only the checked matrix. A missing exact weekly anchor leaves roles unknown.",
            "No ownership, control, operation, registered status, importer-of-record, or external trading relationship is inferred.",
        ],
    }


def replay():
    scope = load_method("scope_method")
    inputs = scope.load_inputs()
    return scope_bridge(inputs, scope.reconcile(**inputs))


def recheck_originals(originals, result):
    """Optional local proof; existing pinned originals only, identifiers not emitted."""
    week = load_method("weekly_method")
    reader = week.load_reader()
    identity, baseline, prior = (json.loads(week.get_pin(name)) for name in ("identity", "baseline", "prior"))
    published = load_method("scope_method").load_inputs()["weekly"]
    require(week.replay(originals, reader, identity, baseline, prior) == published,
            "Original weekly replay did not reproduce the pinned receipt")
    verified = {row["fei"] for row in identity["projection"]["rows"]}
    known = {key: val["fei"] for key, val in reader.filed_identities(identity, verified).items()}
    selected = {}
    for name in week.DIRECTIONS:
        _, _, selected[name], _ = week.consume_direction(reader, originals, name, known)
    left, right = (selected[name] for name in week.DIRECTIONS)
    file_ids_by_pair = {p: left.get(p, set()) | right.get(p, set()) for p in left.keys() | right.keys()}
    full_grain = sum(map(len, file_ids_by_pair.values()))
    require(full_grain == result["weekly_exact_ordered_pair_matrix"]["distinct_ordered_pair_file_keys"],
            "Local original ordered pair-file total diverged")
    return {"exact_positive_pairs": len(file_ids_by_pair),
            "exact_ordered_pair_file_keys": full_grain,
            "distinct_bare_file_ids_in_positive_pairs_only": len(set().union(*file_ids_by_pair.values()))}


if __name__ == "__main__":
    print(json.dumps(replay(), ensure_ascii=False, indent=2))
