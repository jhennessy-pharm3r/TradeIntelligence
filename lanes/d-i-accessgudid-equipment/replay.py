#!/usr/bin/env python3
"""Offline replay of four checked first-party identity records. No raw output."""
import argparse
from datetime import date
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import subprocess

BASE = "https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json"
UPSTREAM_COMMIT = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
UPSTREAM_PATH = "data/stago/udi/catalogue.json"
UPSTREAM_SHA256 = "b5452db01fd99db00983a2c53ffe9ac27e5d04d9ccfa1229e72232a523e69b0c"
SELECTED_ROWS = (28, 30, 31, 34)
RECEIPT = Path(__file__).with_name("receipt.json")


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def strictly_decode(raw):
    def object_from_pairs(pairs):
        result = {}
        for key, value in pairs:
            require(key not in result, "duplicate JSON key")
            result[key] = value
        return result

    def invalid_constant(_):
        raise ValueError("non-JSON numeric constant")

    return json.loads(raw, object_pairs_hook=object_from_pairs, parse_constant=invalid_constant)


def iso_source_date(value):
    require(isinstance(value, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}T00:00:00\.000Z", value),
            "unexpected official source date representation")
    return date.fromisoformat(value[:10]).isoformat()


def identity_only(payload):
    d = payload["gudid"]["device"]
    identifiers = d["identifiers"]["identifier"]
    require(isinstance(identifiers, list), "missing source identifier list")
    primary = [i for i in identifiers if i["deviceIdType"] == "Primary"]
    require(len(primary) == 1, "expected one primary DI")
    p = primary[0]
    di = p["deviceId"]
    require(isinstance(di, str) and re.fullmatch(r"0[0-9]{13}", di) and
            sum(i["deviceId"] == di for i in identifiers) == 1 and p["deviceIdIssuingAgency"] == "GS1",
            "primary DI string, width, agency or uniqueness changed")
    key = d["publicDeviceRecordKey"]
    require(isinstance(key, str) and re.fullmatch(
        r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", key),
        "invalid public device record key")
    brand, model = d["brandName"], d["versionModelNumber"]
    require(isinstance(brand, str) and brand.strip() == brand and brand, "invalid printed brand")
    require(isinstance(model, str) and model.strip() == model and model, "invalid version/model field")
    catalog = d["catalogNumber"]
    require(catalog is None or (isinstance(catalog, str) and catalog.strip() == catalog and catalog),
            "catalogue number is neither an explicit null nor an exact string")
    require(d["companyName"] == "DIAGNOSTICA STAGO", "unexpected reported labeler")
    require(d["deviceRecordStatus"] == "Published", "unexpected record publication field")
    published = iso_source_date(d["devicePublishDate"])
    version_date = iso_source_date(d["publicVersionDate"])
    version = d["publicVersionNumber"]
    require(type(version) is int and version > 0 and version_date >= published, "invalid public version data")
    return {
        "primaryDi": di,
        "issuingAgency": p["deviceIdIssuingAgency"],
        "publicDeviceRecordKey": key,
        "reportedLabeler": d["companyName"],
        "brand": brand,
        "versionModelNumber": model,
        "catalogNumber": catalog,
        "devicePublishDate": published,
        "publicVersionDate": version_date,
        "publicVersionNumber": version,
    }


def ensure_pair(di_payload, key_payload, expected):
    di_record, key_record = identity_only(di_payload), identity_only(key_payload)
    require(di_record == key_record, "official selectors disagree on identity/version fields")
    require(di_record == expected, "official identity/version fields differ from the reviewed receipt")
    return di_record


def legacy_candidate(records, row, identity):
    old = records[row - 1]
    require(isinstance(old, dict), "unexpected candidate row")
    bindings = {
        "device_identifier": identity["primaryDi"],
        "public_device_record_key": identity["publicDeviceRecordKey"],
        "company_name": identity["reportedLabeler"],
        "brand_name": identity["brand"],
    }
    require(all(old[k] == v for k, v in bindings.items()), "legacy indexed identity differs from official fields")
    for name in ("device_identifier", "public_device_record_key"):
        require(sum(x.get(name) == bindings[name] for x in records) == 1, "duplicate upstream candidate key")
    for name in ("version_model_number", "catalog_number", "device_publish_date"):
        require(name in old and old[name] is None, "legacy null model/catalogue/date field changed")


def exact_bytes(path, pin):
    raw = path.read_bytes()
    require(len(raw) == pin["bytes"] and sha256(raw).hexdigest() == pin["sha256"],
            "original fingerprints differ from receipt: " + path.name)
    return strictly_decode(raw)


def replay(receipt, legacy_bytes, originals):
    upstream = receipt["discovery"]
    require(upstream == {
        "commit": UPSTREAM_COMMIT, "path": UPSTREAM_PATH, "sha256": UPSTREAM_SHA256,
        "candidateRowsInPinnedIndex": 162,
    }, "unexpected upstream discovery pin")
    require(sha256(legacy_bytes).hexdigest() == UPSTREAM_SHA256, "wrong upstream candidate-index SHA-256")
    candidates = strictly_decode(legacy_bytes)["records"]
    require(len(candidates) == 162, "pinned candidate count changed")
    require(receipt["schemaVersion"] == "0.1" and receipt["jurisdiction"] == "US", "unexpected receipt scope")
    cohort = receipt["records"]
    require(tuple(r["upstreamRecordOrdinal"] for r in cohort) == SELECTED_ROWS, "changed reviewed row selection")
    seen_di, seen_key = set(), set()
    for row in cohort:
        expected = row["identity"]
        di, key = expected["primaryDi"], expected["publicDeviceRecordKey"]
        require(di not in seen_di and key not in seen_key, "duplicate official DI or public key")
        seen_di.add(di)
        seen_key.add(key)
        legacy_candidate(candidates, row["upstreamRecordOrdinal"], expected)
        payloads = {}
        require(set(row["captures"]) == {"di", "record_key"}, "unexpected API selectors")
        for selector, value in (("di", di), ("record_key", key)):
            pin = row["captures"][selector]
            file = f"{di}-{selector}.json"
            require(set(pin) == {"url", "bytes", "sha256"} and pin["url"] == f"{BASE}?{selector}={value}",
                    "official capture does not bind to the exact selector")
            payloads[selector] = exact_bytes(originals / file, pin)
        ensure_pair(payloads["di"], payloads["record_key"], expected)
    return len(cohort)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--upstream-checkout", type=Path, required=True)
    parser.add_argument("--originals", type=Path, required=True)
    args = parser.parse_args()
    try:
        upstream = subprocess.check_output(
            ["git", "-C", str(args.upstream_checkout), "show", f"{UPSTREAM_COMMIT}:{UPSTREAM_PATH}"],
            env={**os.environ, "GIT_NO_LAZY_FETCH": "1"},
        )
        rows = replay(strictly_decode(RECEIPT.read_bytes()), upstream, args.originals)
    except (KeyError, TypeError, ValueError, IndexError, OSError, subprocess.CalledProcessError) as error:
        parser.exit(1, "AccessGUDID equipment replay failed: " + str(error) + "\n")
    print(f"Verified {rows} distinct equipment records, {2 * rows} original API captures and {rows} pinned discovery rows.")


if __name__ == "__main__":
    main()
