#!/usr/bin/env python3
"""Replay an administrative LEI identity and two explicit reporting exceptions."""

import argparse
import csv
import hashlib
import io
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
LEI = "391200R1EWRCWR115356"
AUTHORITY = "RA000288"
REGISTER_KEY = "HRB 5903"
PORTAL = "https://www.gleif.org/lei-data/code-lists/gleif-registration-authorities-list/"
AUTH_LIST = PORTAL + "2026-09-30_ra-list-v1.9.csv"
TERMS = "https://www.gleif.org/en/meta/lei-data-terms-of-use/"
CC0 = "https://creativecommons.org/publicdomain/zero/1.0/"
BASE = f"https://api.gleif.org/api/v1/lei-records/{LEI}"
SOURCE_REFERENCE_SHA256 = "b4d20fb3141423447bbf9281b916255cd453ec3fe8594c74af9afd13329e0f07"
SCOPES = {
    "direct": "DIRECT_ACCOUNTING_CONSOLIDATION_PARENT",
    "ultimate": "ULTIMATE_ACCOUNTING_CONSOLIDATION_PARENT",
}
SOURCES = {
    "lemgo.json": (BASE, "/data/id; /data/attributes/entity; /data/attributes/registration"),
    **{f"{kind}-parent-reporting-exception.json": (
        f"{BASE}/{kind}-parent-reporting-exception", "/data/attributes") for kind in SCOPES},
    "authorities.csv": (AUTH_LIST, "Registration Authority Code = RA000288, v1.9"),
}


def require(condition, label):
    if not condition:
        raise ValueError(label)


def authority_row(raw):
    text = io.StringIO(raw.decode("utf-8-sig"), newline="")
    matches = [r for r in csv.DictReader(text, strict=True)
               if r["Registration Authority Code"] == AUTHORITY]
    require(len(matches) == 1, "expected one exact authority dictionary key")
    row = matches[0]
    require(row["Country Code"] == "DE" and row["Jurisdiction (country or region)"] == "Lemgo"
            and row["Local name of Register"] == "Handelsregister"
            and row["Local name of organisation responsible for the Register"] == "Amtsgericht Lemgo",
            "wrong authority mapping")
    return {"authorityCode": AUTHORITY, "court": "Amtsgericht Lemgo", "register": "Handelsregister"}


def entity_record(packet):
    row = packet["data"]
    require(row["id"] == LEI and row["type"] == "lei-records", "wrong LEI response")
    entity, registration = (row["attributes"][key] for key in ("entity", "registration"))
    require(entity["legalName"]["name"] == "Tcoag Deutschland GmbH"
            and entity["registeredAt"]["id"] == AUTHORITY and entity["registeredAs"] == REGISTER_KEY
            and entity["jurisdiction"] == "DE"
            and entity["legalAddress"]["city"] == "Lemgo" and entity["legalAddress"]["country"] == "DE",
            "wrong register identity")
    require(registration["validatedAt"]["id"] == AUTHORITY and registration["validatedAs"] == REGISTER_KEY,
            "wrong reported validation identifier")
    for kind in SCOPES:
        require(row["relationships"][kind + "-parent"] == {
            "links": {"reporting-exception": f"{BASE}/{kind}-parent-reporting-exception"}
        }, "expected reporting-exception link only")
    return {
        "lei": LEI, "registeredNameAsReported": entity["legalName"]["name"],
        "registrationIdentifierAsReported": REGISTER_KEY, "registeredMunicipalityAsReported": "Lemgo",
        "country": "DE", "entityStatusFieldAsReported": entity["status"],
        "leiRegistrationStatusFieldAsReported": registration["status"],
        "leiInitialRegistrationTimestamp": registration["initialRegistrationDate"],
        "leiRecordLastUpdateTimestamp": registration["lastUpdateDate"],
    }


def exception_record(packet, kind):
    row = packet["data"]
    value = row["attributes"]
    require(row["type"] == "reporting-exceptions" and value["lei"] == LEI
            and value["category"] == SCOPES[kind] and value["reason"] == "NO_KNOWN_PERSON",
            "wrong exception category, identity, or reported reason")
    reference = value.get("reference")
    require(isinstance(reference, str) and hashlib.sha256(reference.encode("utf-8")).hexdigest() == SOURCE_REFERENCE_SHA256,
            "exception reference changed; independent assessment required")
    require(value["validFrom"] is None and value["validTo"] is None and "parent" not in value,
            "unexpected exception time or parent shape")
    return {"category": value["category"], "reasonAsReported": value["reason"],
            "validFromAsSupplied": None, "validToAsSupplied": None,
            "parentLegalEntityIdentifier": None}


def replay(directory):
    arrays = {}
    sources = []
    for filename, (url, locator) in SOURCES.items():
        raw = (directory / filename).read_bytes()
        require(0 < len(raw) < 400_000, "invalid input byte bound")
        arrays[filename] = raw
        sources.append({"fileName": filename, "url": url, "locator": locator,
                        "bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest()})
    entity = entity_record(json.loads(arrays["lemgo.json"]))
    exceptions = [exception_record(json.loads(arrays[f"{kind}-parent-reporting-exception.json"]), kind)
                  for kind in SCOPES]
    return {
        "schemaVersion": 1, "capturedOnUtc": "2026-12-04",
        "disposition": "reference-data-only candidate; no canonical, map, operation, parent or shipment claim admitted",
        "source": {"publisher": "Global Legal Entity Identifier Foundation (GLEIF)",
                   "licence": "CC0 1.0", "licenceUrl": CC0, "licenceScope": "GLEIF LEI reference data",
                   "termsUrl": TERMS, "authorityDictionaryUrl": PORTAL, "authorityDictionaryVersion": "1.9"},
        "gleifIdentity": {**entity, **authority_row(arrays["authorities.csv"])},
        "reportingExceptions": exceptions,
        "parentNamesOrOwnershipResolved": False,
        "excludedPeerKey": {"court": "Amtsgericht Düsseldorf", "registerIdentifier": "HRB 65801",
                            "previousEvidence": "docs/lanes/h-roche-stago-service-source-cohort.md"},
        "existingWitnesses": ["docs/lanes/l-nrw-building-address-reader.md",
                              "docs/lanes/b-i-ie-tcoag-cro-history.md",
                              "docs/lanes/h-roche-stago-service-source-cohort.md"],
        "counts": {"knownIdentityKeysRechecked": 1, "newIdentityKeys": 0, "reportingExceptions": 2,
                   "newParentRelationships": 0, "newRegisteredAddressPoints": 0, "newOperationalSites": 0},
        "originals": sources,
    }


def main():
    arg = argparse.ArgumentParser(description=__doc__)
    arg.add_argument("directory", type=Path)
    arg.add_argument("--emit", action="store_true")
    opts = arg.parse_args()
    report = json.dumps(replay(opts.directory), ensure_ascii=False, indent=2) + "\n"
    if opts.emit:
        print(report, end="")
    else:
        require(report == (HERE / "receipt.json").read_text(), "exact source pins or facts changed")
        print("Verified one prior Lemgo administrative key and two separate reporting exceptions")


if __name__ == "__main__":
    main()
