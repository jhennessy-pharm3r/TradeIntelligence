"""Replay one exact AccessGUDID administrative identity; no source payload export."""
import argparse
from hashlib import sha256
import importlib.util
import json
import os
from pathlib import Path
import subprocess

LANES = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("gudid_exact_helpers", LANES / "d-i-accessgudid-equipment" / "replay.py")
tools = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tools)
require = tools.require

ORDINAL = 108
DI = "05391521421081"
KEY = "615eaf5a-e567-46db-9cb0-291253395b04"
BRAND = "Destiny MAX Analyzer"
ORIGINAL = {"bytes": 2545, "sha256": "faefc3c0692b4b980046eaf1de376ab4039173de82a04ce53f36f206754b9a0a"}
PREVIOUS = {
    "d-i-accessgudid-equipment/receipt.json": "e5ab71b8487bac38ba95d8eaa3392b77adb46437708804aafeef4279969afadf",
    "d-i-accessgudid-options/receipt.json": "e7e67439e67d32a77794544d38b4a4529d3c51bd4dd4235813e3844247fe56d2",
}
EXPECTED = {
    "primaryDi": DI,
    "issuingAgency": "GS1",
    "publicDeviceRecordKey": KEY,
    "brand": BRAND,
    "reportedLabeler": "TCOAG IRELAND LIMITED",
    "versionModelNumber": "M01000",
    "catalogNumber": None,
    "devicePublishDate": "2016-09-12",
    "publicVersionNumber": 4,
    "publicVersionDate": "2026-01-07",
}


def exact_identity(payload):
    record = payload["gudid"]["device"]
    identifiers = record["identifiers"]["identifier"]
    require(isinstance(identifiers, list), "expected original identifier list")
    primary = [r for r in identifiers if r["deviceIdType"] == "Primary"]
    require(len(primary) == 1 and sum(r["deviceId"] == DI for r in identifiers) == 1,
            "expected one exact primary DI")
    require(record["deviceRecordStatus"] == "Published", "reviewed source publication field changed")
    require(type(record["publicVersionNumber"]) is int, "public version number is not an integer")
    exact = {
        "primaryDi": primary[0]["deviceId"],
        "issuingAgency": primary[0]["deviceIdIssuingAgency"],
        "publicDeviceRecordKey": record["publicDeviceRecordKey"],
        "brand": record["brandName"],
        "reportedLabeler": record["companyName"],
        "versionModelNumber": record["versionModelNumber"],
        "catalogNumber": record["catalogNumber"],
        "devicePublishDate": tools.iso_source_date(record["devicePublishDate"]),
        "publicVersionNumber": record["publicVersionNumber"],
        "publicVersionDate": tools.iso_source_date(record["publicVersionDate"]),
    }
    require(exact == EXPECTED, "public DI/key, as-filed metadata or source dates disagree with exact reviewed observation")
    return exact


def exact_pair(di_original, key_original):
    a = exact_identity(di_original)
    require(exact_identity(key_original) == a, "official selectors disagree")
    return a


def legacy_row(records):
    require(len(records) == 162, "expected the pinned 162-row index")
    selected = records[ORDINAL - 1]
    require(selected["brand_name"] == BRAND, "legacy printed brand changed")
    for field, value in (("device_identifier", DI), ("public_device_record_key", KEY)):
        require(selected[field] == value and sum(r[field] == value for r in records) == 1,
                "pinned ordinal must have the unique exact DI/key pair")
    for field in ("version_model_number", "catalog_number", "device_publish_date"):
        require(field in selected and selected[field] is None, "legacy index field is not the reviewed explicit null")
    # Discovery only: do not use the upstream company string or brand to join any other record.


def nonoverlap(receipts):
    identities = [x["identity"] for r in receipts for x in r["records"]]
    require(len(identities) == 7, "prior equipment and option receipt counts changed")
    require(all(x["primaryDi"] != DI and x["publicDeviceRecordKey"] != KEY for x in identities),
            "selected exact DI or key already present among reviewed equipment receipts")


def build(legacy_bytes, originals):
    require(sha256(legacy_bytes).hexdigest() == tools.UPSTREAM_SHA256, "wrong exact upstream Git object")
    legacy_row(tools.strictly_decode(legacy_bytes)["records"])
    earlier = []
    for name, digest in PREVIOUS.items():
        raw = (LANES / name).read_bytes()
        require(sha256(raw).hexdigest() == digest, "unreviewed prior equipment receipt")
        earlier.append(tools.strictly_decode(raw))
    nonoverlap(earlier)
    captures, documents = {}, {}
    for selector, value in (("di", DI), ("record_key", KEY)):
        filename = selector + ".json"
        documents[selector] = tools.exact_bytes(originals / filename, ORIGINAL)
        captures[selector] = {"fileName": filename, "url": f"{tools.BASE}?{selector}={value}", **ORIGINAL,
                              "locator": "gudid.device and its one identifiers.identifier entry with deviceIdType=Primary"}
    identity = exact_pair(documents["di"], documents["record_key"])
    return {
        "schema": "accessgudid-destiny-max-identity-v1",
        "publisher": "National Library of Medicine (AccessGUDID), FDA GUDID data",
        "jurisdiction": "US",
        "capturedOnUtc": "2026-12-02",
        "coverage": {"legacyIndexRows": 162, "selected": 1, "originalResponsesPerCaptureSet": 2,
                     "matchingCaptureSets": 2, "accepted": 1, "unresolved": 0, "publishedToApp": 0},
        "discovery": {"commit": tools.UPSTREAM_COMMIT, "path": tools.UPSTREAM_PATH,
                      "sha256": tools.UPSTREAM_SHA256, "ordinal": ORDINAL, "earlierEquipmentReceiptSha256": PREVIOUS},
        "references": {"officialDeviceLookupApi": "https://accessgudid.nlm.nih.gov/resources/developers/v3/device_lookup_api",
                       "terms": "https://accessgudid.nlm.nih.gov/terms"},
        "identity": identity,
        "captures": captures,
        "limits": [
            "One public administrative device identity; two selectors of the same original record and publisher, not two observations.",
            "As-filed labeler text is not an alias, legal entity, ownership, manufacturer, site, trading or cross-market join.",
            "Version/model text and explicit catalogue null do not establish a commercial REF, another model or an exact SKU.",
            "Device publication and public-version dates describe the source record, not manufacture, availability or current status/authorization.",
            "No operating/reagent, technical, clinical, personal, GMDN, D&B or raw source content is published.",
        ],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--upstream-checkout", type=Path, required=True)
    parser.add_argument("--originals", type=Path, required=True)
    args = parser.parse_args()
    try:
        data = subprocess.check_output(["git", "-C", str(args.upstream_checkout), "show",
                                       tools.UPSTREAM_COMMIT + ":" + tools.UPSTREAM_PATH],
                                       env={**os.environ, "GIT_NO_LAZY_FETCH": "1"})
        print(json.dumps(build(data, args.originals), ensure_ascii=False, indent=2))
    except (OSError, TypeError, ValueError, KeyError, IndexError, subprocess.CalledProcessError) as e:
        parser.exit(1, f"Replay refused: {e}\n")


if __name__ == "__main__":
    main()
