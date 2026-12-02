"""Reproduce three exact AccessGUDID administrative identity rows from original bytes."""
import argparse
from hashlib import sha256
import importlib.util
import json
import os
from pathlib import Path
import subprocess

LANES = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("checked_accessgudid_identity", LANES / "d-i-accessgudid-equipment" / "replay.py")
identity = importlib.util.module_from_spec(spec)
spec.loader.exec_module(identity)
COHORT = (
    (29, "03607450589894", "475d4cc6-524d-44c8-9970-0592ae27b50e", 2564, "174d013aa2e42d351214c1d35e1643340dd537a204693ba2b45906eca200850d"),
    (32, "03607450590104", "dcdcf756-fcf4-436d-9c2a-bf5031712dae", 2831, "78cb493f26f260240ba7901fd42b5f44cacc711332576ac7eb431a00ef5629cd"),
    (33, "03607450590272", "88533a1f-4c25-42b9-b2f0-8723bafad02a", 2887, "b4e18dc9bcf56e5cbb1a3023041b110d6042282eff8e412f52ba12e67fd1473c"),
)
PREVIOUS_SHA256 = "e5ab71b8487bac38ba95d8eaa3392b77adb46437708804aafeef4279969afadf"
TERMS = "https://accessgudid.nlm.nih.gov/terms"
DOCS = "https://accessgudid.nlm.nih.gov/resources/developers/v3/device_lookup_api"
require = identity.require


def pair(first, second, di, key):
    a, b = identity.identity_only(first), identity.identity_only(second)
    require(a == b, "lookup selector disagreement")
    require((a["primaryDi"], a["publicDeviceRecordKey"]) == (di, key),
            "official title is not evidence of an exact DI and public key")
    require(a["catalogNumber"] is None, "expected explicit official catalogue null")
    return a


def checked(path, size, digest):
    raw = path.read_bytes()
    require(len(raw) == size and sha256(raw).hexdigest() == digest, "Unreviewed original bytes: " + path.name)
    return identity.strictly_decode(raw)


def check_no_overlap(rows, prior):
    require(len({r["primaryDi"] for r in rows}) == len(rows)
            and len({r["publicDeviceRecordKey"] for r in rows}) == len(rows),
            "Duplicate DI or public key in selected cohort")
    for key in ("primaryDi", "publicDeviceRecordKey"):
        require(not {r[key] for r in rows} & {r["identity"][key] for r in prior},
                "Cohort is not separate from the earlier four")


def build(legacy, originals):
    require(sha256(legacy).hexdigest() == identity.UPSTREAM_SHA256, "Wrong pinned upstream Git object")
    legacy_entries = identity.strictly_decode(legacy)["records"]
    require(len(legacy_entries) == 162, "Changed pinned upstream count")
    old = (LANES / "d-i-accessgudid-equipment" / "receipt.json").read_bytes()
    require(sha256(old).hexdigest() == PREVIOUS_SHA256, "Unreviewed prior equipment scope")
    earlier = json.loads(old)["records"]
    require(len(earlier) == 4, "Expected four distinct previous equipment observations")
    rows = []
    for ordinal, di, key, size, digest in COHORT:
        artifacts, payloads = {}, {}
        for selector, value in (("di", di), ("record_key", key)):
            filename = f"{di}-{selector}.json"
            payloads[selector] = checked(originals / filename, size, digest)
            artifacts[selector] = {
                "fileName": filename, "url": f"{identity.BASE}?{selector}={value}",
                "bytes": size, "sha256": digest,
                "locator": "gudid.device; identifiers.identifier[type=Primary]",
            }
        observed = pair(payloads["di"], payloads["record_key"], di, key)
        identity.legacy_candidate(legacy_entries, ordinal, observed)
        rows.append({"upstreamRecordOrdinal": ordinal, "identity": observed, "captures": artifacts})
    check_no_overlap([r["identity"] for r in rows], earlier)
    return {
        "schema": "accessgudid-three-equipment-option-identities-v1",
        "publisher": "National Library of Medicine (AccessGUDID), FDA GUDID data",
        "jurisdiction": "US",
        "capturedOnUtc": "2026-12-02",
        "coverage": {"legacyIndexRows": 162, "selected": 3, "originalResponsesPerCaptureSet": 6,
                     "matchingCaptureSets": 2, "accepted": 3, "unresolved": 0, "publishedToApp": 0},
        "discovery": {"commit": identity.UPSTREAM_COMMIT, "path": identity.UPSTREAM_PATH,
                      "sha256": identity.UPSTREAM_SHA256, "previousEquipmentReceiptSha256": PREVIOUS_SHA256},
        "references": {"officialDeviceLookupApi": DOCS, "terms": TERMS},
        "records": rows,
        "limits": [
            "Three exact administrative identity observations; selectors are two captures of each same record, not two observations or independent publishers.",
            "The literal label text names an option. It does not verify configuration, compatibility, procedure, performance, safety or current authorization.",
            "The source version/model field is text; the catalogue number is explicitly null in all six originals. No REF or another model/market/site/trade identity is inferred.",
            "Source dates describe publications and versions. No commercial status, clinical or technical content, restricted GMDN or D&B fields, contacts, paperwork or raw source is published.",
        ],
    }


def main():
    cmd = argparse.ArgumentParser(description=__doc__)
    cmd.add_argument("--upstream-checkout", required=True, type=Path)
    cmd.add_argument("--originals", required=True, type=Path)
    args = cmd.parse_args()
    try:
        raw = subprocess.check_output(["git", "-C", str(args.upstream_checkout), "show",
                                       identity.UPSTREAM_COMMIT + ":" + identity.UPSTREAM_PATH],
            env={**os.environ,"GIT_NO_LAZY_FETCH":"1"})
        print(json.dumps(build(raw,args.originals), ensure_ascii=False, indent=2))
    except (OSError, TypeError, ValueError, KeyError, IndexError, subprocess.CalledProcessError) as e:
        cmd.exit(1,f"Replay refused: {e}\n")


if __name__ == "__main__":
    main()
