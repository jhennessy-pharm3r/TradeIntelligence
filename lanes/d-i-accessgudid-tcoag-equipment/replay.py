"""Replay three exact public administrative device labels, without raw or technical fields."""
import argparse
from hashlib import sha256
import importlib.util
import json
import os
from pathlib import Path
import subprocess

LANES = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("gudid_exact_helpers", LANES / "d-i-accessgudid-equipment" / "replay.py")
common = importlib.util.module_from_spec(spec)
spec.loader.exec_module(common)
require = common.require
# Ordinal, identifiers, exact printed brand/model/version, original size/digest. Keep the trailing space on row 111.
ROWS = (
    (109, "05391521421029", "9ab81f03-ba11-49cd-9896-013c2f2459d4", "Destiny Plus", "H01000P", 4, "2026-01-07", 2538, "5009fe7a4b17361264924c1d4be873bd91c8be0791880950151be1f84a612b1e"),
    (111, "05391521421005", "0115ba91-3a29-426a-b0be-d4059fb16af3", "KC® 1 Delta ", "G05000", 2, "2018-03-29", 2648, "8498935454c46e562dabdd5064ea61dccf8a2cb0100b2edbf5b083bb76d5d6ab"),
    (112, "05391521421012", "7e1a7306-3a70-4a60-9f41-9f8a4f404c27", "KC® 4 Delta", "N04000", 2, "2018-03-29", 2647, "6e96d0d3b07b4b1ebbce78a9a5964840250478b70b1938119169c3de682422b3"),
)
BASELINE = {"commit": "240ea00391c69cd4c80d290bc4b64db7301f3a0b", "path": "public/data/release.json",
            "sha256": "ac39e06fb10e47ce14a5e444659dcc628f0b8eaf7f5fbfc928a5ae39bda4a644"}
PREVIOUS = {
    "d-i-accessgudid-equipment/receipt.json": "e5ab71b8487bac38ba95d8eaa3392b77adb46437708804aafeef4279969afadf",
    "d-i-accessgudid-options/receipt.json": "e7e67439e67d32a77794544d38b4a4529d3c51bd4dd4235813e3844247fe56d2",
    "d-i-accessgudid-destiny/receipt.json": "802ebf956f537057fe8421d5a2e95e4172f297275c35a4d7468909197d9aff0e",
}
LABELER = "TCOAG IRELAND LIMITED"


def listed(payload, scope):
    _, di, key, brand, model, version, version_date, _, _ = scope
    d = payload["gudid"]["device"]
    ids = d["identifiers"]["identifier"]
    require(isinstance(ids, list), "not the original identifier list")
    primary = [i for i in ids if i["deviceIdType"] == "Primary"]
    require(len(primary) == 1 and sum(i["deviceId"] == di for i in ids) == 1, "not one exact primary DI")
    require(d["deviceRecordStatus"] == "Published", "reviewed source publication field changed")
    require(type(d["publicVersionNumber"]) is int, "public version number must be an integer")
    actual = (primary[0]["deviceId"], primary[0]["deviceIdIssuingAgency"], d["publicDeviceRecordKey"],
              d["brandName"], d["companyName"], d["versionModelNumber"], d["catalogNumber"],
              common.iso_source_date(d["devicePublishDate"]), d["publicVersionNumber"],
              common.iso_source_date(d["publicVersionDate"]))
    require(actual == (di, "GS1", key, brand, LABELER, model, None, "2016-09-12", version, version_date),
            "original DI/key, labeler, literal identity or publication metadata drift")
    return dict(zip(("primaryDi", "issuingAgency", "publicDeviceRecordKey", "brand", "reportedLabeler",
                     "versionModelNumber", "catalogNumber", "devicePublishDate", "publicVersionNumber",
                     "publicVersionDate"), actual))


def pinned_discovery(legacy):
    require(sha256(legacy).hexdigest() == common.UPSTREAM_SHA256, "wrong frozen candidate index bytes")
    rows = common.strictly_decode(legacy)["records"]
    require(len(rows) == 162, "wrong frozen candidate count")
    for ordinal, di, key, brand, *_ in ROWS:
        selected = rows[ordinal - 1]
        for field, value in (("device_identifier", di), ("public_device_record_key", key)):
            require(selected[field] == value and sum(x[field] == value for x in rows) == 1,
                    "frozen ordinal does not select one unique exact DI/key")
        require(selected["brand_name"] == brand.rstrip(" "), "unexpected discovery title")
        require(all(selected[field] is None for field in ("version_model_number", "catalog_number", "device_publish_date")),
                "frozen discovery nulls drifted")
        # No comparison to the legacy company string; it never participates in an entity join.


def pairs_distinct(candidate_pairs, earlier_pairs):
    for column in (0, 1):
        selected = [row[column] for row in candidate_pairs]
        require(len(set(selected)) == len(selected), "duplicate selected DI or public key")
        require(not (set(selected) & {row[column] for row in earlier_pairs}), "verified prior DI or key overlap")


def checked_ledgers(canonical):
    require(sha256(canonical).hexdigest() == BASELINE["sha256"], "wrong canonical identity exclusion snapshot")
    catalogue = common.strictly_decode(canonical)
    canon_pairs = [(c["originalId"], c["udiScope"]["publicRecordKey"]) for c in catalogue["claims"] if "udiScope" in c]
    x = []
    for name, h in PREVIOUS.items():
        raw = (LANES / name).read_bytes()
        require(sha256(raw).hexdigest() == h, "prior scope receipt changed")
        receipt = common.strictly_decode(raw)
        bucket = [r["identity"] for r in receipt["records"]] if "records" in receipt else [receipt["identity"]]
        x.append([(i["primaryDi"], i["publicDeviceRecordKey"]) for i in bucket])
    require(len(canon_pairs) == 11 and len(set(canon_pairs)) == 11 and
            len(x[0]) == 4 and len(x[1]) == 3 and len(x[2]) == 1 and set(x[0]+x[1]) <= set(canon_pairs),
            "prior equipment/option ledgers do not reconcile to the exact canonical scope")
    # Remaining four canonical identities include the earlier #25 set. #121 is separate from canonical.
    pairs_distinct(x[2], canon_pairs)
    return canon_pairs + x[2]


def build(legacy, canonical, originals):
    pinned_discovery(legacy)
    pairs_distinct([(r[1], r[2]) for r in ROWS], checked_ledgers(canonical))
    out = []
    for row in ROWS:
        ordinal, di, key, *_, size, digest = row
        captures, identities = {}, []
        for selector, value, suffix in (("di", di, "di"), ("record_key", key, "key")):
            filename = f"{di}-{suffix}.json"
            pin = {"bytes": size, "sha256": digest}
            identities.append(listed(common.exact_bytes(originals / filename, pin), row))
            captures[selector] = {"fileName": filename, "url": f"{common.BASE}?{selector}={value}", **pin,
                                  "locator": "gudid.device; one identifiers.identifier with deviceIdType=Primary"}
        require(identities[0] == identities[1], "exact official lookups disagree")
        out.append({"legacyOrdinal": ordinal, "identity": identities[0], "captures": captures})
    return {
        "schema": "accessgudid-tcoag-three-equipment-labels-v1",
        "publisher": "National Library of Medicine (AccessGUDID), FDA GUDID data",
        "jurisdiction": "US", "capturedOnUtc": "2026-12-02",
        "coverage": {"legacyRows": 162, "selected": 3, "successfulOriginalsPerSet": 6,
                     "matchingSets": 2, "accepted": 3, "unresolved": 0, "publishedToApp": 0},
        "discovery": {"commit": common.UPSTREAM_COMMIT, "path": common.UPSTREAM_PATH, "sha256": common.UPSTREAM_SHA256},
        "exclude": {"canonicalBaseline": BASELINE, "priorReceiptSha256": PREVIOUS,
                    "distinctPriorPairs": 12, "canonicalPairs": 11, "separateDestinyMaxPairs": 1},
        "references": {"api": "https://accessgudid.nlm.nih.gov/resources/developers/v3/device_lookup_api",
                       "terms": "https://accessgudid.nlm.nih.gov/terms"},
        "records": out,
        "limits": [
            "Three exact administrative identities; two selectors of each record from one publisher, not separate observations.",
            "The official KC® 1 Delta name retains its trailing space; the frozen discovery title does not. DI and public key are exact.",
            "As-filed labeler text is not a verified alias, ownership, vendor, legal entity, role, site or market join.",
            "Literal model and explicit catalogue null do not establish a REF, SKU, compatibility or equivalent model.",
            "Publication/version dates do not describe authorization, current status, availability, trade or manufacturing. No technical, operating, clinical, material, personal, GMDN, D&B or raw responses published.",
        ],
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--upstream-checkout", required=True, type=Path)
    p.add_argument("--canonical-snapshot", required=True, type=Path)
    p.add_argument("--originals", required=True, type=Path)
    args = p.parse_args()
    try:
        legacy = subprocess.check_output(["git", "-C", str(args.upstream_checkout), "show",
                                          common.UPSTREAM_COMMIT + ":" + common.UPSTREAM_PATH],
                                         env={**os.environ, "GIT_NO_LAZY_FETCH": "1"})
        print(json.dumps(build(legacy, args.canonical_snapshot.read_bytes(), args.originals), ensure_ascii=False, indent=2))
    except (OSError, TypeError, ValueError, KeyError, IndexError, subprocess.CalledProcessError) as e:
        p.exit(1, f"Replay refused: {e}\n")


if __name__ == "__main__":
    main()
