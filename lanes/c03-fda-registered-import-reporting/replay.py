#!/usr/bin/env python3
"""Replay four pinned FDA listing-era archives locally; no entry or contact data."""

import argparse
from collections import Counter, defaultdict
import csv
from hashlib import sha256
import io
import json
from pathlib import Path
import re
import zipfile

HERE = Path(__file__).resolve().parent
FDA = "https://www.accessdata.fda.gov/premarket/ftparea/"
LAYOUT = ("https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/"
          "establishment-registration-and-medical-device-listing-files-download")
DISCOVERY_COMMIT = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
DISCOVERY_PATH = "data/stago/importer_relationships/normalized.json"
DISCOVERY_SHA = "d7cb94ac5d234b56e173d4d4fc3f4aae6c9c0f319d509e2ddae338b8e9370522"
ANCHORS = {
    "filed": ("c-fda-identity/registration-identity-receipt.json", 9035,
              "4cfc1199efdb4e17220d8900397e969ce69adbf0396e25ce0708335af740ccfd"),
    "prior": ("gh-fda-declared-pair/receipt.json", 4164,
              "95bbfb295a76a511d9a7b499b4f6fd6b262e5e07da2ad06e8c87853d5b7508a0"),
}
ARCHIVES = {
    "registration": ("Registration", 2094568, "6b6f3f62e4cbb101bf6d52a90087dbeb6314138e4de4dd7a58c75dbde5976cfd",
                     ("REG_KEY", "FEI_NUMBER", "ADDRESS_TYPE_ID", "ISO_COUNTRY_CODE")),
    "manufacturer_report": ("Reg_Imp_ID_by_Manu", 1277199, "b21bcab768593b6023213613e4dc13ed8a6ece564b443641d16cc9cf7b1e4480",
                            ("KEY_VAL", "IMPORTER_REG_KEY", "ESTABLISHMENT_REG_KEY")),
    "importer_report": ("Manu_ID_by_Imp", 1117397, "0c8fd2bc3c892bc48c638d75e88dbae8a41205e135596c2827f519af0f1615c7",
                        ("KEY_VAL", "REG_KEY", "MANUFACTURER_REG_KEY")),
    "listing": ("registration_listing", 3140317, "a1f858ff7b5d155c2cf1d5182f83a6d23b906a616f933aa1142e9688c2c12a2d",
                ("REGISTRATION_LISTING_ID", "REG_KEY", "KEY_VAL")),
}
PERIOD = (2026, 11, 30)
IMPORTER_KEY = "12815"
IMPORTER_FEI = "2245451"
CONTROL_FEI = "3001573851"
ADDITIONAL_FEIS = {"3003565434", "3003943960", "3008386529"}


def require(ok, why):
    if not ok:
        raise ValueError(why)


def valid_key(key):
    return isinstance(key, str) and re.fullmatch("[1-9][0-9]*", key) is not None


def pinned(content, size, expected, context):
    require(len(content) == size and sha256(content).hexdigest() == expected,
            f"Changed evidence bytes: {context}")
    return content


def discovery_keys(raw):
    obj = json.loads(pinned(raw, 5918, DISCOVERY_SHA, "discovery keys"))
    keys = {(row["manufacturer_fei"], row["importer_fda_registration_key"]) for row in obj["records"]}
    require(len(obj["records"]) == len(keys) == 4
            and keys == {(m, IMPORTER_KEY) for m in ADDITIONAL_FEIS | {CONTROL_FEI}},
            "Expected exact four discovery keys only")
    return keys


def consume(directory, kind, visit, scope_tokens=()):
    stem, size, digest, allowed = ARCHIVES[kind]
    path = directory / (stem + ".zip")
    blob = pinned(path.read_bytes(), size, digest, kind)
    with zipfile.ZipFile(io.BytesIO(blob)) as archive:
        member = stem + ".txt"
        require(archive.namelist() == [member], "Unexpected exact archive member")
        meta = archive.getinfo(member)
        require(meta.date_time[:3] == PERIOD, "Mixed or changed members' packaging dates")
        quarantine, corrected = [], []
        with io.TextIOWrapper(archive.open(meta), encoding="cp1252", errors="strict", newline="") as text:
            # The independently reviewed Registration file uses the existing
            # tolerant producer CSV dialect. Selected rows must still align.
            rows = csv.reader(text, delimiter="|", strict=kind != "registration")
            header = next(rows)
            require(len(set(header)) == len(header) and set(allowed) <= set(header), "Unexpected FDA schema")
            columns = {field: header.index(field) for field in allowed}
            scanned = 0
            for locator, row in enumerate(rows, 2):
                scanned += 1
                if len(row) != len(header):
                    require(kind == "registration", "Unaligned role or listing row")
                    if len(row) > len(header) and not any(row[len(header):]):
                        corrected.append(locator)
                        row = row[:len(header)]
                    else:
                        require(not set(row) & set(scope_tokens), "Selected identity may be in an ambiguous registry row")
                        quarantine.append(locator)
                        continue
                visit({field: row[pos] for field, pos in columns.items()}, locator)
        require(scanned > 0, "No original rows read")
    return {"kind": kind, "url": FDA + stem + ".zip", "bytes": size, "sha256": digest, "member": member,
            "memberCrc32": f"{meta.CRC:08x}", "memberBytes": meta.file_size,
            "packagingTimestampUnzoned": list(meta.date_time), "logicalDataRecords": scanned,
            "ambiguousWidthLocatorsExcluded": quarantine, "trailingEmptyFieldLocatorsAligned": corrected}


def filed_identities(anchor, expected_feis):
    rows = [r for r in anchor["projection"]["rows"] if r["fei"] in expected_feis]
    keys = {r["registration_key"]: {"fei": r["fei"], "registrationKey": r["registration_key"],
                                   "filedAddressCountry": r["country"],
                                   "registrationRowIncludingHeader": r["logical_record_including_header"]}
            for r in rows}
    require(len(rows) == len(keys) == len(expected_feis) == len({r["fei"] for r in rows}),
            "Prior exact filed identity set missing or ambiguous")
    require(keys[IMPORTER_KEY]["fei"] == IMPORTER_FEI, "Known importer key differs from exact prior FEI")
    return keys


def accept_filed(row, locator, expected, selected, non_facility):
    reg, fei = row["REG_KEY"], row["FEI_NUMBER"]
    if reg not in expected and fei not in {r["fei"] for r in expected.values()}:
        return
    require(reg in expected and expected[reg]["fei"] == fei, "Selected key / FEI identity conflict")
    if row["ADDRESS_TYPE_ID"] == "U":
        non_facility.add(locator)
        return
    require(row["ADDRESS_TYPE_ID"] == "F" and reg not in selected and
            row["ISO_COUNTRY_CODE"] == expected[reg]["filedAddressCountry"] and
            locator == expected[reg]["registrationRowIncludingHeader"],
            "Selected filed facility-address identity differs")
    selected[reg] = expected[reg]


def accept_report(kind, row, locator, scope, out):
    mfr = kind == "manufacturer_report"
    pair = (row["ESTABLISHMENT_REG_KEY"], row["IMPORTER_REG_KEY"]) if mfr else (
        row["MANUFACTURER_REG_KEY"], row["REG_KEY"])
    if pair not in scope:
        return
    file_id = row["KEY_VAL"]
    require(valid_key(file_id) and file_id not in out[pair], "Duplicate or malformed scoped report FILE ID")
    out[pair][file_id] = locator


def reconcile_pair(pair, reports, listings):
    m, i = pair
    left, right = (reports[direction][pair] for direction in ("manufacturer_report", "importer_report"))
    both, manufacturer_only, importer_only = left.keys() & right.keys(), left.keys() - right.keys(), right.keys() - left.keys()
    listed = listings[m]
    by_direction = {"bothReportingDirections": both, "manufacturerReportOnly": manufacturer_only,
                    "importerReportOnly": importer_only}
    totals = {"manufacturerReportRows": len(left), "importerReportRows": len(right),
              "distinctPairFileIds": len(left.keys() | right.keys())}
    for kind, ids in by_direction.items():
        totals[kind] = len(ids)
        totals[kind + "WithExactManufacturerListing"] = len(ids & listed.keys())
    totals["noExactManufacturerListingForPairFileIds"] = sum(len(ids - listed.keys()) for ids in by_direction.values())
    require(totals["distinctPairFileIds"] == sum(len(ids) for ids in by_direction.values()),
            "Directed file ID partitions do not conserve distinct pair-file grain")
    witness = None
    if eligible := sorted(both & listed.keys(), key=int):
        file_id = eligible[0]
        witness = {"fdaFileId": file_id, "manufacturerReportRowIncludingHeader": left[file_id],
                   "importerReportRowIncludingHeader": right[file_id],
                   "exactManufacturerListingFirstRowIncludingHeader": min(listed[file_id])}
    return totals, witness


def replay(directory, discovery_raw, anchors):
    keys = discovery_keys(discovery_raw)
    expected_feis = {m for m, _ in keys} | {IMPORTER_FEI}
    expected = filed_identities(anchors["filed"], expected_feis)
    registration_anchor = anchors["filed"]["primary"]["sha256"]
    require(registration_anchor == ARCHIVES["registration"][2], "Changed Registration original anchor")
    selected, non_facility = {}, set()
    sources = [consume(directory, "registration",
                       lambda row, loc: accept_filed(row, loc, expected, selected, non_facility),
                       expected_feis | expected.keys())]
    require(selected == expected, "Original did not reproduce all selected filed identities")
    fei_to_key = {r["fei"]: reg for reg, r in selected.items()}
    scope = {(fei_to_key[m], i) for m, i in keys}
    reports = {kind: defaultdict(dict) for kind in ("manufacturer_report", "importer_report")}
    for kind in reports:
        sources.append(consume(directory, kind, lambda row, loc: accept_report(kind, row, loc, scope, reports[kind])))

    listing_scope = defaultdict(set)
    for direction in reports.values():
        for (manufacturer_key, _), locators in direction.items():
            listing_scope[manufacturer_key].update(locators)
    listings = defaultdict(lambda: defaultdict(list))
    listing_ids = set()

    def listing(row, locator):
        reg, file_id = row["REG_KEY"], row["KEY_VAL"]
        if file_id in listing_scope.get(reg, ()):
            identity = reg, row["REGISTRATION_LISTING_ID"]
            require(valid_key(identity[1]) and identity not in listing_ids, "Duplicate scoped registration-listing ID")
            listing_ids.add(identity)
            listings[reg][file_id].append(locator)

    sources.append(consume(directory, "listing", listing))
    prior = anchors["prior"]
    control = fei_to_key[CONTROL_FEI], IMPORTER_KEY
    control_id = prior["observation"]["fda_file_id"]
    pinned_control_reports = {r["source_direction"]: r["logical_record_including_header"]
                              for r in prior["observation"]["reports"]}
    control_counts, _ = reconcile_pair(control, reports, listings)
    require(all(reports[kind][control].get(control_id) == row for kind, row in pinned_control_reports.items())
            and control_id in listings[control[0]] and control_counts["manufacturerReportRows"] ==
            prior["coverage"]["manufacturer_report_rows"] and control_counts["importerReportRows"] ==
            prior["coverage"]["importer_report_rows"] and control_counts["bothReportingDirections"] ==
            prior["coverage"]["exact_common_file_ids"], "Existing positive control did not reproduce")

    out, summed = [], Counter()
    for fei in sorted(ADDITIONAL_FEIS):
        pair = fei_to_key[fei], IMPORTER_KEY
        counts, witness = reconcile_pair(pair, reports, listings)
        require(witness is not None, "No exact dual-report listed witness in reviewed scope")
        summed.update(counts)
        out.append({"manufacturerAsFiled": selected[pair[0]], "counts": counts,
                    "illustrativeBilateralListedWitness": witness})
    return {
        "schemaVersion": 1,
        "scope": "Original FDA weekly device registration/listing declaration files. Not transactions.",
        "publisher": "U.S. Food and Drug Administration",
        "publisherLayout": LAYOUT,
        "memberPackagingDateUnzoned": "2026-11-30",
        "reviewedOnUtc": "2026-12-03",
        "discoveryOnly": {"commit": DISCOVERY_COMMIT, "path": DISCOVERY_PATH, "sha256": DISCOVERY_SHA,
                          "exactCandidatePairs": 4, "priorPositiveControlPairs": 1, "additionalScopedPairs": 3},
        "priorPinInputs": [{"path": path, "bytes": size, "sha256": digest}
                           for path, size, digest in ANCHORS.values()],
        "originals": [dict(r, acquisition=(
            "ordinary FDA HTTP 200 on 2026-12-03; matched prior reviewed original"
            if r["kind"] in reports else
            "existing authorized FDA original; independently byte-validated in this replay"))
            for r in sources],
        "importerAsFiled": selected[IMPORTER_KEY],
        "facilityAddressRowsForScopedKeys": len(selected),
        "nonFacilityAddressRowsExcludedForScopedKeys": len(non_facility),
        "priorPositiveControl": {"manufacturerFei": CONTROL_FEI, "fdaFileId": control_id,
                                 "bothExactReportLocatorsReproduced": True,
                                 "notInAdditionalTotals": True, "counts": control_counts},
        "additionalPairs": out,
        "additionalTotalsAtPairFileGrain": dict(summed),
        "independentShipmentDetailsRows": None,
        "roleEffectiveDate": None,
        "limits": [
            "The two FDA publication directions can overlap; sum their disjoint pair × FILE ID partitions, not both role counts.",
            "The same public FDA FILE ID plus filed manufacturer registration key can be found in a separate registration listing file. That is an administrative join, not commercial product identification.",
            "One-sided FILE IDs are not disproved and absent exact listing companions do not establish absence of registration, permission or activity.",
            "No conclusion about independent actual importer-of-record, completed shipment, current legal role, current site, ownership or commercial partner; no archive-period or admitted runtime expansion.",
        ],
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--archives", type=Path, required=True, help="Temporary directory with four pinned public original ZIPs")
    p.add_argument("--discovery", type=Path, required=True, help="Exact public upstream discovery JSON; read only pair keys")
    mode = p.add_mutually_exclusive_group(required=True)
    mode.add_argument("--output", type=Path)
    mode.add_argument("--check", type=Path)
    args = p.parse_args()
    anchors = {name: json.loads(pinned((HERE.parent / path).read_bytes(), size, digest, name))
               for name, (path, size, digest) in ANCHORS.items()}
    result = replay(args.archives, args.discovery.read_bytes(), anchors)
    out = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
    if args.check:
        require(args.check.read_text(encoding="utf-8") == out, "Exact original replay differs from reviewed receipt")
    else:
        args.output.write_text(out, encoding="utf-8")


if __name__ == "__main__":
    main()
