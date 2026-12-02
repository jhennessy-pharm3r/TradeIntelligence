"""Replay two exact AccessGUDID label identities, not device features or equivalence."""
from __future__ import annotations

import argparse
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

LANES = Path(__file__).resolve().parents[1]
LEGACY_COMMIT = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
LEGACY_PATH = "data/stago/udi/catalogue.json"
LEGACY_SHA = "b5452db01fd99db00983a2c53ffe9ac27e5d04d9ccfa1229e72232a523e69b0c"
CANON_COMMIT = "1d7756d6c3b79d726487b0017c0dc7ca3f3059dd"
CANON_SHA = "ac39e06fb10e47ce14a5e444659dcc628f0b8eaf7f5fbfc928a5ae39bda4a644"
PRIOR = {
    "d-i-accessgudid-equipment/receipt.json": "e5ab71b8487bac38ba95d8eaa3392b77adb46437708804aafeef4279969afadf",
    "d-i-accessgudid-options/receipt.json": "e7e67439e67d32a77794544d38b4a4529d3c51bd4dd4235813e3844247fe56d2",
    "d-i-accessgudid-destiny/receipt.json": "802ebf956f537057fe8421d5a2e95e4172f297275c35a4d7468909197d9aff0e",
    "d-i-accessgudid-tcoag-equipment/receipt.json": "0332fbcf929e30c49b6556acd40e21559433f0b7b8e3b32e8ebeda29460fccf4",
}
BRAND = "Quantra QPlus System"
LABELER = "HEMOSONICS, LLC"
BASE = "https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?"
# Descriptors are source guard literals (names only), never emitted as technical device descriptions.
SCOPE = (
    (99, "00850003761039", "5f0f1bbe-1ce6-4c9a-a6c7-ee33cf69ab80", "analyzer", "Quantra Hemostasis Analyzer",
     "HS-002", None, "2019-04-24", 2, "2020-09-29", 3172, "255733fb7ba79afcadf954ee20de377def58a5fcf044f5c4f5d4b89a63e98b76"),
    (100, "00850003761107", "1dbed37e-118f-4610-8af3-060cf7af7255", "desktop viewer software", "Quantra Desktop Remote Viewer",
     "KT-0039", "KT-0039", "2021-02-11", 2, "2026-06-11", 3231, "4383a3d35483613474d6fae0196bd71edee88b1631a6b32d9445c05c74487a0f"),
)
EXCLUDED_SAME_CAPTION = (97, 98, 101, 102, 103, 104)
UNCONFIRMED = (16, 2817, "843299860ffeb085cc008f49c1574a1d97acd2b81b65bf72a36bd0226c958163")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def strict_json(raw):
    def no_dupes(entries):
        obj = dict(entries)
        require(len(entries) == len(obj), "Duplicate JSON member")
        return obj
    return json.loads(raw, object_pairs_hook=no_dupes)


def pinned(raw, digest, length=None):
    require((length is None or len(raw) == length) and sha256(raw).hexdigest() == digest,
            "Unexpected exact byte fingerprint")
    return strict_json(raw)


def date(value):
    require(isinstance(value, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}T00:00:00\.000Z", value),
            "Unexpected source date format")
    return datetime.strptime(value[:10], "%Y-%m-%d").date().isoformat()


def disjoint(selected, prior):
    for i in (0, 1):
        x = {p[i] for p in selected}
        require(len(x) == len(selected) and not (x & {p[i] for p in prior}),
                "Verified prior or duplicate DI/public key overlap")


def prior_pairs(canonical):
    entries = pinned(canonical, CANON_SHA)["claims"]
    canon = {(c["originalId"], c["udiScope"]["publicRecordKey"]) for c in entries if "udiScope" in c}
    verified = set()
    for filename, digest in PRIOR.items():
        j = pinned((LANES / filename).read_bytes(), digest)
        identities = [j["identity"]] if "identity" in j else [r["identity"] for r in j["records"]]
        found = {(o["primaryDi"], o["publicDeviceRecordKey"]) for o in identities}
        require(len(found) == len(identities), "Duplicate earlier receipt identity")
        if filename in ("d-i-accessgudid-equipment/receipt.json", "d-i-accessgudid-options/receipt.json"):
            require(found <= canon, "Canonical sources do not reconcile")
        verified.update(found)
    union = canon | verified
    require(len(canon) == 11 and len(union) == 15 and
            len({x[0] for x in union}) == len({x[1] for x in union}) == len(union), "Prior ledgers changed")
    return union


def candidate_rows(raw):
    rows = pinned(raw, LEGACY_SHA)["records"]
    require(len(rows) == 162, "Wrong frozen discovery size")
    group = [i for i, r in enumerate(rows, 1) if r["brand_name"] == BRAND]
    require(group == sorted([99, 100, *EXCLUDED_SAME_CAPTION]), "Shared-caption comparator group drifted")
    for n, di, key, _, descriptor, _, cat, *_ in SCOPE:
        r = rows[n-1]
        for field, value in (("device_identifier", di), ("public_device_record_key", key)):
            require(r[field] == value and sum(x[field] == value for x in rows) == 1,
                    "Wrong frozen ordinal or duplicate exact identifier")
        require(r["device_description"] == descriptor and r["catalog_number"] == cat, "Discovery scope drifted")
    return rows


def project(payload, scope):
    _, di, key, kind, descriptor, model, cat, published, version, changed, *_ = scope
    row = payload["gudid"]["device"]
    ids = row["identifiers"]["identifier"]
    primary = [i for i in ids if i["deviceIdType"] == "Primary"]
    require(len(primary) == 1 and sum(i["deviceId"] == di for i in ids) == 1 and
            primary[0]["deviceId"] == di and primary[0]["deviceIdIssuingAgency"] == "GS1" and
            row["publicDeviceRecordKey"] == key, "Expected exact unique primary DI and public key")
    require(row["deviceRecordStatus"] == "Published" and row["publicVersionStatus"] == "Update",
            "Unexpected publication/version status")
    require(row["brandName"] == BRAND and row["companyName"] == LABELER and
            row["deviceDescription"] == descriptor and row["versionModelNumber"] == model and
            "catalogNumber" in row and row["catalogNumber"] == cat, "Filed identity or non-consumable scope differs")
    require(date(row["devicePublishDate"]) == published and date(row["publicVersionDate"]) == changed and
            type(row["publicVersionNumber"]) is int and row["publicVersionNumber"] == version,
            "Unexpected publication date or version fields")
    return {"primaryDi": di, "issuingAgency": "GS1", "publicDeviceRecordKey": key,
            "brand": BRAND, "reportedLabeler": LABELER, "scopeLabel": kind, "versionModelNumber": model,
            "catalogNumber": cat, "devicePublishDate": published, "publicVersionNumber": version,
            "publicVersionDate": changed}


def replay(originals, legacy, canonical):
    rows = candidate_rows(legacy)
    prior = prior_pairs(canonical)
    disjoint([(r[1], r[2]) for r in SCOPE], prior)
    selected = []
    for scope in SCOPE:
        n, di, key, *_ = scope
        size, digest = scope[-2:]
        captures, versions = {}, []
        for selector, value in (("di", di), ("record_key", key)):
            name = f"{n}-{selector}.json"
            data = pinned((originals / name).read_bytes(), digest, size)
            versions.append(project(data, scope))
            captures[selector] = {"fileName": name, "url": BASE + selector + "=" + value,
                                  "sha256": digest, "bytes": size,
                                  "locator": "gudid.device; exact public record key and one Primary identifier"}
        require(versions[0] == versions[1], "Exact direct selectors disagree")
        selected.append({"legacyOrdinal": n, "identity": versions[0], "captures": captures})
    control_n, size, digest = UNCONFIRMED
    for selector in ("di", "record_key"):
        row = pinned((originals / f"{control_n}-{selector}.json").read_bytes(), digest, size)["gudid"]["device"]
        control = rows[control_n-1]
        require(row["deviceDescription"] is None and row["publicDeviceRecordKey"] == control["public_device_record_key"] and
                [i["deviceId"] for i in row["identifiers"]["identifier"] if i["deviceIdType"] == "Primary"] == [control["device_identifier"]],
                "Expected exact out-of-scope ordinary-equipment feasibility control")
    return {
        "schema": "accessgudid-exact-analyzer-and-software-labels-v1",
        "publisher": "National Library of Medicine (AccessGUDID), FDA GUDID data",
        "jurisdiction": "US", "capturedOnUtc": "2026-12-02",
        "provenance": {"legacy": {"commit": LEGACY_COMMIT, "path": LEGACY_PATH, "sha256": LEGACY_SHA},
                       "priorCanonical": {"commit": CANON_COMMIT, "path": "public/data/release.json", "sha256": CANON_SHA},
                       "priorScopeReceipts": PRIOR,
                       "api": "https://accessgudid.nlm.nih.gov/resources/developers/v3/device_lookup_api",
                       "terms": "https://accessgudid.nlm.nih.gov/terms"},
        "coverage": {"legacyIndexRecords": 162, "knownVerifiedPriorPairs": len(prior), "acceptedNewPairs": 2,
                     "acceptedPhysicalEquipmentRows": 1, "acceptedNonconsumableSoftwareRows": 1,
                     "officialResponsesPerSet": 6, "matchingSets": 2, "newCanonicalFindings": 0},
        "excluded": {
            "sharedBrandPeerOrdinalsNotAdmitted": list(EXCLUDED_SAME_CAPTION),
            "unconfirmedEquipmentOrdinal": control_n,
            "unconfirmedControl": {"fileNames": [f"{control_n}-di.json", f"{control_n}-record_key.json"],
                                   "bytesPerFile": size, "sha256PerFile": digest,
                                   "reason": "Exact lookup found no source descriptor confirming ordinary equipment scope."},
        },
        "records": selected,
        "limits": [
            "Only two administrative label identities. One physical equipment record and one desktop viewer software record, not two analyzers.",
            "The shared brand is not a model, product-family crosswalk, compatibility or role connection. No legal labeler identity join.",
            "Record and version dates are source-publication metadata, not current legal status, availability or clearance.",
            "No functionality/method, technical specs, composition, GMDN, D&B, contacts, regulatory crosswalk, site or trade fields published.",
        ],
    }


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--upstream", required=True)
    p.add_argument("--baseline", type=Path, required=True)
    p.add_argument("--originals", type=Path, required=True)
    a = p.parse_args()
    b = subprocess.check_output(["git", "-C", a.upstream, "show", LEGACY_COMMIT + ":" + LEGACY_PATH])
    print(json.dumps(replay(a.originals, b, a.baseline.read_bytes()), ensure_ascii=False, indent=2))
