"""Replay one exact India legal entity in the GLEIF Level 1 register only."""
import argparse
import csv
from datetime import datetime
import hashlib
import io
import json
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
LEI, CIN, RA = "335800EGSHHKVNY7G995", "U33110DL2013FTC247473", "RA000394"
COMPANY = "STAGO INDIA PRIVATE LIMITED"
LEI_URL = f"https://api.gleif.org/api/v1/lei-records/{LEI}"
AUTH_URL = "https://www.gleif.org/lei-data/code-lists/gleif-registration-authorities-list/2026-09-30_ra-list-v1.9.csv"
PIN = (2587, "965d1e88b238350933463baad8be0ca50da2185cc6683207f510f61144538eb5")
AUTH_PIN = (259228, "080b3197d8191d80a2bc81acd018b8ec43f223adf7a3a5457c2a58b825cfde66")
RA_FIELDS = ("Country Code", "International name of Register", "International name of organisation responsible for the Register")


def require(condition, desc):
    if not condition:
        raise ValueError(desc)


def unique_object(pairs):
    result = dict(pairs)
    require(len(result) == len(pairs), "duplicate JSON key")
    return result


def pin(path, expected):
    raw = path.read_bytes()
    require((len(raw), hashlib.sha256(raw).hexdigest()) == expected, "changed original size or hash")
    return raw


def utc(raw):
    require(isinstance(raw, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z", raw),
            "changed timestamp shape")
    datetime.fromisoformat(raw)
    return raw


def authority(raw):
    rows = csv.DictReader(io.StringIO(raw.decode("utf-8-sig"), newline=""))
    selected = [row for row in rows if row.get("Registration Authority Code") == RA]
    require(len(selected) == 1, "missing or ambiguous exact registration authority code")
    expected = ("IN", "Companies Register", "Ministry of Corporate Affairs")
    require(tuple(selected[0].get(field) for field in RA_FIELDS) == expected, "wrong authority jurisdiction or role")
    return {"code": RA, "registry": expected[1], "registryAuthority": expected[2], "jurisdiction": expected[0]}


def project(response):
    item = response.get("data", {})
    require(item.get("type") == "lei-records" and item.get("id") == LEI, "wrong exact LEI envelope")
    attr = item.get("attributes", {})
    entity, registration = attr.get("entity", {}), attr.get("registration", {})
    name = entity.get("legalName", {})
    require(attr.get("lei") == LEI and name.get("name") == COMPANY and entity.get("jurisdiction") == "IN",
            "wrong exact legal identity or jurisdiction")
    require(entity.get("registeredAs") == registration.get("validatedAs") == CIN,
            "exact registered and validation identifiers disagree")
    authorities = (entity.get("registeredAt", {}), registration.get("validatedAt", {}))
    require(all(a.get("id") == RA and a.get("other") is None for a in authorities),
            "wrong role or namespace in authority fields")
    require(registration.get("corroborationLevel") == "FULLY_CORROBORATED", "changed corroboration qualifier")
    require(entity.get("status") == "ACTIVE" and registration.get("status") == "ISSUED",
            "changed separate index status fields")
    identity = {"legalName": COMPANY, "lei": LEI, "cinAsRegisteredAndValidated": CIN,
                "entityStatusAsReportedByGleif": "ACTIVE", "leiStatusAsReportedByGleif": "ISSUED",
                "corroborationAsReportedByGleif": "FULLY_CORROBORATED"}
    dates = {"entityCreationAsSupplied": utc(entity.get("creationDate")),
             "leiInitialRegistrationAsSupplied": utc(registration.get("initialRegistrationDate")),
             "leiRecordLastUpdateAsSupplied": utc(registration.get("lastUpdateDate"))}
    require(list(dates.values()) == sorted(set(dates.values())), "unexpected chronology of keyed fields")
    return {"identity": identity, "clocks": dates}


def replay(record_path, authority_path):
    record = json.loads(pin(record_path, PIN), object_pairs_hook=unique_object)
    row = authority(pin(authority_path, AUTH_PIN))
    return {"schema": "c02-in-stago-level1-identity-v1", "capturedOnUtc": "2026-12-04",
            "publisher": "Global Legal Entity Identifier Foundation, Global LEI Index",
            "licence": "https://creativecommons.org/publicdomain/zero/1.0/",
            "terms": "https://www.gleif.org/en/meta/lei-data-terms-of-use/",
            "fieldDefinitions": "https://www.gleif.org/en/lei-data/access-and-use-lei-data/level-1-data-lei-cdf-3-1-format",
            "discoveryLeadOnly": "STAGO-031", "coverage": {"exactLeiSelectors": 1, "legalUnits": 1,
                                                        "namespacedLegalIdentifiers": 2, "replayedAuthorityDictionaryRows": 1},
            "leiSource": {"url": LEI_URL, "bytes": PIN[0], "sha256": PIN[1]},
            "validationAuthority": {**row, "dictionaryVersion": "1.9", "url": AUTH_URL,
                                    "bytes": AUTH_PIN[0], "sha256": AUTH_PIN[1],
                                    "retainedFromSeparatePriorGleifReview": True},
            **project(record),
            "limits": "One dated GLEIF Level 1 record, not a direct MCA extract or corporate/current operating status, group, ownership, geographic or trade evidence."}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("record", type=Path)
    parser.add_argument("authorities", type=Path)
    parser.add_argument("--emit", action="store_true")
    args = parser.parse_args()
    rendered = json.dumps(replay(args.record, args.authorities), indent=2) + "\n"
    if args.emit:
        print(rendered, end="")
    else:
        require(rendered == (HERE / "receipt.json").read_text(), "reviewed projection changed")
        print("Verified one exact India legal unit with two published administrative identifiers")
