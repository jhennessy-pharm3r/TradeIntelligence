#!/usr/bin/env python3
"""Close the bounded seven-key FDA weekly reporting matrix; no entry or private data."""

import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import importlib.util
from itertools import product
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PINS = {
    "identity": ("lanes/c-fda-identity/registration-identity-receipt.json", 9035,
                 "4cfc1199efdb4e17220d8900397e969ce69adbf0396e25ce0708335af740ccfd"),
    "baseline": ("docs/audits/data-consolidation-baseline-2026-12-03.json", 32940,
                 "95400c1d6c168db1d784d3eaa57981179f8fc7a87aea41cd73d7f870c5c5ee89"),
    "prior": ("lanes/c03-fda-registered-import-reporting/receipt.json", 8986,
              "d151c91ce9ff27b5c8b4788c4a452d2a158e756539ddad6a258449f5cee396a5"),
    "reader": ("lanes/c03-fda-registered-import-reporting/replay.py", 14985,
               "9b5a884e296d3c4cd5dae8e9632f6ec5100491e05c9a886a9787227d72eded3b"),
}
DIRECTIONS = {
    "manufacturer_report": ("ESTABLISHMENT_REG_KEY", "IMPORTER_REG_KEY"),
    "importer_report": ("MANUFACTURER_REG_KEY", "REG_KEY"),
}
PARTITIONS = ("bothScopedKeys", "knownManufacturerKeyOnly", "knownImporterKeyOnly", "neitherScopedKey")


def require(ok, message):
    if not ok:
        raise ValueError(message)


def get_pin(role):
    path, size, digest = PINS[role]
    b = (ROOT / path).read_bytes()
    require(len(b) == size and sha256(b).hexdigest() == digest, "Changed bounded source pin: " + role)
    return b


def load_reader():
    get_pin("reader")
    spec = importlib.util.spec_from_file_location("pinned_registration_replay", ROOT / PINS["reader"][0])
    reader = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(reader)
    return reader


def numeric_key(key):
    return isinstance(key, str) and bool(key) and key.isascii() and key.isdecimal() and key[0] != "0"


def consume_direction(reader, directory, kind, scope):
    left, right = DIRECTIONS[kind]
    counts = Counter()
    selected, boundary = defaultdict(set), defaultdict(set)

    def visit(line, _locator):
        mfr, imp = line[left], line[right]
        known_manufacturer, known_importer = mfr in scope, imp in scope
        if not (known_manufacturer or known_importer):
            counts["neitherScopedKey"] += 1
            return
        file_id = line["KEY_VAL"]
        require(all(map(numeric_key, (mfr, imp, file_id))), "Selected row lacks literal exact keys")
        pair = (mfr, imp)
        if known_manufacturer and known_importer:
            counts["bothScopedKeys"] += 1
            destination = selected[pair]
        else:
            role = "knownManufacturerKeyOnly" if known_manufacturer else "knownImporterKeyOnly"
            counts[role] += 1
            destination = boundary[pair]
        require(file_id not in destination, "Same direction has repeated exact pair × FILE ID")
        destination.add(file_id)

    source = reader.consume(directory, kind, visit)
    require(sum(counts.values()) == source["logicalDataRecords"] and
            sum(map(len, selected.values())) == counts["bothScopedKeys"] and
            sum(map(len, boundary.values())) == counts["knownManufacturerKeyOnly"] + counts["knownImporterKeyOnly"],
            "Direction row accounting does not reconcile")
    return source, {k:counts[k] for k in PARTITIONS}, selected, boundary


def make_matrix(fei_by_key, in_scope, prior_counts):
    """Use FILE IDs only within full ordered registration pairs."""
    mfr, imp = (in_scope[kind] for kind in DIRECTIONS)
    require(set(mfr) | set(imp) <= set(product(fei_by_key, repeat=2)), "Evidence escaped exact matrix scope")
    report, total_ids = [], set()
    reproduced = set()
    for pair in product(sorted(fei_by_key, key=fei_by_key.get), repeat=2):
        manufacturer_key, importer_key = pair
        a, b = mfr.get(pair, set()), imp.get(pair, set())
        counts = (len(a), len(b), len(a & b), len(a | b))
        fei_pair = fei_by_key[manufacturer_key], fei_by_key[importer_key]
        if fei_pair in prior_counts:
            require(counts == prior_counts[fei_pair], "Previously checked pair did not reconcile")
            reproduced.add(fei_pair)
            status = "already_replayed_exact_pair"
            total_ids |= a | b
        else:
            status = "new_scoped_directional_observation" if a or b else "no_literal_match_in_either_replayed_file"
        report.append({"manufacturerFei": fei_pair[0], "importerFei": fei_pair[1],
                       "manufacturerReportRows": counts[0], "importerReportRows": counts[1],
                       "bothDirectionsAtPairFileGrain": counts[2], "distinctPairFileIds": counts[3],
                       "status": status})
    require(reproduced == set(prior_counts), "Prior pairs are not fully included in the exact matrix")
    return report, total_ids


def prior_relationship_counts(receipt):
    def four(counts):
        return tuple(counts[k] for k in ("manufacturerReportRows", "importerReportRows",
                                         "bothReportingDirections", "distinctPairFileIds"))
    importer = receipt["importerAsFiled"]["fei"]
    control = receipt["priorPositiveControl"]
    out = {(item["manufacturerAsFiled"]["fei"], importer): four(item["counts"])
           for item in receipt["additionalPairs"]}
    require(len(out) == 3 and (control["manufacturerFei"], importer) not in out and
            control["notInAdditionalTotals"] is True, "Existing role subtotal is not distinct from control")
    out[control["manufacturerFei"], importer] = four(control["counts"])
    return out


def held_boundary_summary(outside, known_keys, admitted_files, registration, listing):
    # Do not serialize boundary registration keys or FILE IDs. A shared FILE ID
    # alone is not a counterpart crosswalk.
    source_by_kind = {kind: defaultdict(dict) for kind in DIRECTIONS}
    for kind, pairs in outside.items():
        for (mfr, imp), ids in pairs.items():
            require((mfr in known_keys) != (imp in known_keys), "Expected one scoped key at the evidence boundary")
            scoped_role = "reportedManufacturer" if mfr in known_keys else "reportedImporter"
            known_key, other_key = (mfr, imp) if mfr in known_keys else (imp, mfr)
            source_by_kind[kind][known_keys[known_key], scoped_role][other_key] = ids
    out = []
    scope_roles = set(source_by_kind["manufacturer_report"]) | set(source_by_kind["importer_report"])
    for fei, role in sorted(scope_roles):
        a, b = (source_by_kind[kind].get((fei, role), {}) for kind in DIRECTIONS)
        held_keys = a.keys() | b.keys()
        common, shared_file_ids, union, listed_matches = 0, set(), set(), 0
        for key in held_keys:
            left, right = a.get(key, set()), b.get(key, set())
            common += len(left & right)
            union.update(left | right)
            shared_file_ids.update((left | right) & admitted_files)
            listed_matches += len((left | right) & listing.get(key, {}).keys())
        out.append({"scopeEndpointFei": fei, "scopeEndpointRole": role, "unresolvedCounterpartyFei": None,
                    "distinctUnresolvedCounterpartyRegistrationKeys": len(held_keys),
                    "manufacturerReportRows": sum(map(len, a.values())), "importerReportRows": sum(map(len, b.values())),
                    "bothDirectionsAtPairFileGrain": common,
                    "distinctFilesAtUnresolvedEndpoint": len(union),
                    "bareFileIdsAlsoInReviewedExactPairs": len(shared_file_ids),
                    "exactCounterpartyRegistrationAddressRows": sum(registration[key] for key in held_keys),
                    "listingRowsWithExactUnresolvedRegistrationKey": sum(sum(listing[key].values()) for key in held_keys),
                    "listingKeyFilePairsMatchingHeldReports": listed_matches,
                    "status": "held_unresolved_counterparty_not_promoted"})
    return out


def replay(directory, reader, identity, baseline, prior):
    historical = {item["fei"] for item in baseline["history"]["exactFeis"]}
    verified = {item["fei"] for item in identity["projection"]["rows"]}
    require(len(historical) == 10 and len(verified) == 7 and verified < historical,
            "Known FEI denominator has changed")
    unsearched = historical - verified
    exact = reader.filed_identities(identity, verified)
    known = {key: val["fei"] for key, val in exact.items()}
    input_reports, occurrences, in_scope, outside = [], {}, {}, {}
    for kind in DIRECTIONS:
        source, counts, selected, boundary = consume_direction(reader, directory, kind, known)
        input_reports.append(source)
        occurrences[kind], in_scope[kind], outside[kind] = counts, selected, boundary

    unresolved_keys = set()
    for pairs in outside.values():
        for pair in pairs:
            unresolved_keys.update(set(pair) - known.keys())

    registration, listing = Counter(), defaultdict(Counter)
    selected, excluded = {}, set()

    def filed(row, loc):
        require(row["FEI_NUMBER"] not in unsearched, "A held historical FEI is now in the exact key file")
        if row["REG_KEY"] in unresolved_keys:
            registration[row["REG_KEY"]] += 1
        reader.accept_filed(row, loc, exact, selected, excluded)

    def listed(row, _loc):
        if row["REG_KEY"] in unresolved_keys:
            listing[row["REG_KEY"]][row["KEY_VAL"]] += 1

    scope_tokens = unsearched | verified | known.keys() | unresolved_keys
    registration_source = reader.consume(directory, "registration", filed, scope_tokens)
    listing_source = reader.consume(directory, "listing", listed)
    require(selected == exact, "Exact FDA role keys diverged from pinned filed facility identities")
    reviewed = prior_relationship_counts(prior)
    matrix, matched_files = make_matrix(known, in_scope, reviewed)
    boundary = held_boundary_summary(outside, known, matched_files, registration, listing)
    require(sum(x["manufacturerReportRows"] for x in matrix) == occurrences["manufacturer_report"]["bothScopedKeys"]
            and sum(x["importerReportRows"] for x in matrix) == occurrences["importer_report"]["bothScopedKeys"],
            "Exact direction totals diverged from full table reconciliation")
    prior_inputs = [registration_source, *input_reports, listing_source]
    require({s["kind"]: (s["sha256"], s["logicalDataRecords"]) for s in prior_inputs} ==
            {s["kind"]: (s["sha256"], s["logicalDataRecords"]) for s in prior["originals"]},
            "Reused exact original-source metadata diverged from prior receipt")
    return {"schemaVersion": 1, "scope": "Pinned weekly FDA registered-importer reporting only; no Shipment Details or refusal observations.",
            "authority": "U.S. Food and Drug Administration", "publisherLayout": reader.LAYOUT,
            "memberPackagingDateUnzoned": prior["memberPackagingDateUnzoned"],
            "reviewedOnUtc": "2026-12-03",
            "upstreamReceipts": [{"role": role, "path": path, "bytes": size, "sha256": h}
                                 for role, (path, size, h) in PINS.items()],
            "originalSources": prior_inputs,
            "wholeDirectionRowPartitions": occurrences,
            "scopeIdentityCounts": {"historicalSelectedFeis": len(historical), "exactWeeklyFiledFeis": len(known),
                                    "historicalFeisWithoutExactRoleKey": len(unsearched),
                                    "matchedNonFacilityAddressRowsExcluded": len(excluded)},
            "pairMatrix": matrix,
            "pairMatrixStatusCounts": dict(Counter(m["status"] for m in matrix)),
            "selfRoleControls": len(known),
            "heldHistoricalFeisNotSearchedAsExactRoleKeys": [{"historicalFei": f, "weeklyRoleKey": None,
                "manufacturerReportRows": None, "importerReportRows": None}
                for f in sorted(unsearched)],
            "outsideMatrixHeldReporting": boundary,
            "independentShipmentsObserved": None,
            "limits": ["No literal directed result is a zero within the two replayed files and seven selected registration keys only.",
                       "An unresolved key and shared FILE IDs do not establish a dated identity bridge or assign a counterpart.",
                       "No report pairing establishes actual imports, importer-of-record, prior or current registration status, ownership, sites, products, tariffs, or trading partner status. Packaging date is not a role effective date."]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archives", required=True, type=Path, help="Existing legitimate local copy of four pinned public FDA ZIPs")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", type=Path)
    mode.add_argument("--output", type=Path)
    args = parser.parse_args()
    result = replay(args.archives, load_reader(), *(json.loads(get_pin(k)) for k in ("identity", "baseline", "prior")))
    receipt = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
    if args.check:
        require(args.check.read_text(encoding="utf-8") == receipt, "Exact matrix receipt did not reproduce")
    else:
        args.output.write_text(receipt, encoding="utf-8")


if __name__ == "__main__":
    main()
