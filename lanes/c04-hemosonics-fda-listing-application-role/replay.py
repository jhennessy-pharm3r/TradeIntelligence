#!/usr/bin/env python3
"""Reconcile one bounded public FDA establishment/filing-role cohort, locally only."""
from __future__ import annotations

import argparse
from collections import defaultdict
import json
from pathlib import Path
import runpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
COMMON = runpy.run_path(str(HERE.parent / "d-fda-listing-parity" / "replay.py"))
pinned, require, parse, file_id = (COMMON[n] for n in ("pinned", "require", "parse", "file_id"))

FEI = "3014240198"
REG_KEY = "219665"
TARGETS = ("registration-index-0335", "registration-index-0336", "registration-index-0337")
INPUTS = {
    "lanes/c-fda-identity/registration-identity-receipt.json": "4cfc1199efdb4e17220d8900397e969ce69adbf0396e25ce0708335af740ccfd",
    "lanes/d-fda-listing-parity/receipt.json": "6b4793884c36f6f4f6aa6275dd51c06cc562d18831d1c46bf8da0c6548fa5ddc",
    "lanes/d-ordinary-equipment-cohort/receipt.json": "d2fe0b0d3e6f3f6fcd1a95b6eeb8a86340496e1c6c5c653d1b0884fbb929993a",
    "src/stago-listing-directory.runtime.json": COMMON["RUNTIME_SHA"],
    "lanes/d-i-fda-other-510k/receipt.json": "dfd2a9479e59d85bc81f2f83e17aa98cd9c1cd54329b91a0031b703250b32567",
    "lanes/d-i-fda-den180017/receipt.json": "55d4e941c6a03da691fbbf4ad4f8c7889e7ecb231df8b445b3681db4bb75c4b4",
}
LAYOUT = "https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/establishment-registration-and-medical-device-listing-files-download"
# FDA's public file-layout table, not a new inferred company/site role.
ROLE_CODE, ROLE_LABEL = "5", "Manufacture Medical Device"


def correlate(filings, codes, names, roles, directory, parity, decisions):
    result = []
    for entry in directory:
        # The exact registered-entity + source name + code + application tuple
        # must already agree at both original-file and pinned directory grains.
        require(entry["id"] in TARGETS and entry["fei"] == FEI and
                entry["facilityRecord"] == "fda-facility-" + FEI and entry["code"] == "QFR",
                "Unexpected directory scope")
        require(parity.get(entry["id"]) == ("exact-tuple-matched", 1, 1) and entry["occurrences"] == 1,
                "Only unique independently verified directory occurrences are eligible")
        application = entry["application"]
        matched = [(lid, fid, filing_row, name_row)
                   for lid, fid, app, filing_row in filings
                   if app == application and len(codes[fid]) == 1 and codes[fid][0][0] == entry["code"]
                   for literal, name_row in names[fid] if literal == entry["label"]]
        require(len(matched) == 1, "Missing or ambiguous original filed occurrence")
        lid, fid, filing_row, name_row = matched[0]
        require(len(roles[lid]) == 1 and roles[lid][0][0] == ROLE_CODE
                and entry["reportedRoles"] == [ROLE_LABEL], "Unexpected as-filed role")
        decision = decisions.get(application)
        require(decision and decision["code"] == entry["code"], "No exact QFR decision evidence with pinned pathway")
        result.append({
            "existingDirectoryId": entry["id"], "filingLogicalRecord": filing_row,
            "nameLogicalRecord": name_row, "codeLogicalRecord": codes[fid][0][1],
            "roleLogicalRecord": roles[lid][0][1], "reportedEstablishmentTypeId": ROLE_CODE,
            "applicationAsFiled": application, "decisionReference": dict(decision),
            "instrumentIdentityAdmitted": False,
        })
    require(len(result) == len(TARGETS) and {r["existingDirectoryId"] for r in result} == set(TARGETS) and
            len({r["filingLogicalRecord"] for r in result}) == len(TARGETS) and
            len({r["applicationAsFiled"] for r in result}) == len(TARGETS),
            "Repeated or missing bounded cohort relationships")
    return sorted(result, key=lambda r: r["existingDirectoryId"])


def replay(folder):
    original = {p: json.loads(pinned(ROOT / p, digest)) for p, digest in INPUTS.items()}
    identity, parity_receipt, ordinary, directory, other, de_novo = original.values()
    matches = [r for r in identity["projection"]["rows"] if r["fei"] == FEI and r["address_type_as_filed"] == "F"]
    require(len(matches) == 1 and matches[0]["registration_key"] == REG_KEY, "FDA identity anchor has changed")
    anchor = matches[0]
    prior = [r for r in ordinary["weekly"]["facilities"] if r["fei"] == FEI]
    require(len(prior) == 1 and prior[0]["total_links"] == len(TARGETS) and
            prior[0]["coverage"] == {"other_classification_not_assessed": len(TARGETS)},
            "Coverage is no longer the known excluded JPA cohort")
    directory = [r for r in directory["rows"] if r["fei"] == FEI]
    require(len(directory) == len(TARGETS), "Unscreened directory expansion")
    parity = {r["targetId"]: (r["disposition"], r["originalRawOccurrences"], r["originalDistinctListingOccurrences"])
              for r in parity_receipt["dispositionRows"] if r["targetId"] in TARGETS}
    decisions = {}
    for row in other["decisions"]:
        if row["kNumber"] in {"K201513", "K213917"}:
            require(row["kNumber"] not in decisions, "Ambiguous 510(k) peer")
            decisions[row["kNumber"]] = {"pathway": "510(k)", "code": row["productCode"], "date": row["decisionDate"],
                                          "priorEvidenceLogicalRecord": row["recordNumber"]}
    peer = de_novo["official"]
    require(de_novo["pathway"] == "De Novo" and peer["decisionKey"] == "DEN180017", "Changed De Novo evidence")
    decisions[peer["decisionKey"]] = {"pathway": "De Novo", "code": peer["productCodeAsPrinted"],
                                      "date": peer["decisionDate"], "priorEvidenceLogicalRecord": None}

    found, filings = [], []
    codes, names, roles = defaultdict(list), defaultdict(list), defaultdict(list)

    def registration(r, loc):
        if r["ADDRESS_TYPE_ID"] == "F" and (r["REG_KEY"] == REG_KEY or r["FEI_NUMBER"] == FEI):
            require((r["REG_KEY"], r["FEI_NUMBER"], r["REGISTRATION_NUMBER"], r["NAME"], r["ISO_COUNTRY_CODE"], loc) ==
                    (REG_KEY, FEI, anchor["registration_number"], anchor["establishment_name_as_filed"], anchor["country"],
                     anchor["logical_record_including_header"]), "Wrong exact FDA registration anchor")
            found.append(loc)

    def quarantine(r):
        return len(r) >= 7 and file_id(r[0]) and file_id(r[2]) and r[0] != REG_KEY and r[2] != FEI

    def listing(r, loc):
        if r["REG_KEY"] == REG_KEY:
            lid, fid = file_id(r["REGISTRATION_LISTING_ID"]), file_id(r["KEY_VAL"])
            require(lid and fid and lid not in [v[0] for v in filings], "Wrong or repeated FDA listing relationship")
            filings.append((lid, fid, r["PREMARKET_SUBMISSION_NUMBER"], loc))

    sources = [parse(folder, "Registration", registration, quarantine), parse(folder, "registration_listing", listing)]
    require(len(found) == 1 and len(filings) == len(TARGETS), "Coverage denominator or source anchor changed")
    listing_ids, file_ids = {r[0] for r in filings}, {r[1] for r in filings}
    require(len(file_ids) == len(filings), "Case includes shared FDA FILE identifiers")

    def code(r, loc):
        if r["key_val"] in file_ids:
            codes[r["key_val"]].append((r["PRODUCT_CODE"], loc))

    def name(r, loc):
        fid = file_id(r["key_val"], proprietary=True)
        if fid in file_ids:
            names[fid].append((r["PROPRIETARY_NAME"], loc))

    def role(r, loc):
        lid = r["REGISTRATION_LISTING_ID"]
        if r["REG_KEY"] == REG_KEY or lid in listing_ids:
            require(r["REG_KEY"] == REG_KEY and lid in listing_ids, "Wrong FDA registration/listing role pair")
            roles[lid].append((r["ESTABLISHMENT_TYPE_ID"], loc))

    sources.extend([parse(folder, "Listing_PCD", code), parse(folder, "Listing_Proprietary_Name", name),
                    parse(folder, "listing_estabtypes", role)])
    require(sources == parity_receipt["sources"] and all(s["packagingDate"] == [2026, 11, 30] for s in sources),
            "Not the previously reconciled exact weekly originals")
    require(set(names) == file_ids and all(len(v) == 1 for v in names.values()), "Scoped filed-name grain changed")
    rows = correlate(filings, codes, names, roles, directory, parity, decisions)
    return {"schemaVersion": 1, "publisher": "U.S. Food and Drug Administration", "scopeFei": FEI,
            "archivedRegistrationLogicalRecord": found[0], "memberPackagingDate": "2026-11-30",
            "sourceDateBasis": "Weekly archive packaging date, not filing, role, operation or decision date.",
            "fdaLayout": LAYOUT, "reportedRoleAsDefined": ROLE_LABEL,
            "priorSourcePins": [{"path": p, "sha256": digest} for p, digest in INPUTS.items()],
            "archiveZips": [{"member": s["member"], "sourceUrl": s["url"], "bytes": s["zipBytes"],
                            "sha256": s["sha256"]} for s in sources],
            "counts": {"filingRelationships": len(rows), "applicationReferences": len(rows),
                       "prior510kPeers": sum(r["decisionReference"]["pathway"] == "510(k)" for r in rows),
                       "priorDeNovoPeers": sum(r["decisionReference"]["pathway"] == "De Novo" for r in rows),
                       "roleOccurrences": sum(map(len, roles.values())), "nameOccurrences": sum(map(len, names.values())),
                       "newStandaloneInstruments": 0},
            "rows": rows}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--check", type=Path)
    args = parser.parse_args()
    observed = replay(args.folder)
    if args.check:
        require(observed == json.loads(args.check.read_text()), "Saved source receipt changed")
    else:
        print(json.dumps(observed, indent=2))


if __name__ == "__main__":
    main()
