#!/usr/bin/env python3
"""Offline audit of one previously held ordinary-equipment identity, source only."""
import argparse
from hashlib import sha256
from html.parser import HTMLParser
import importlib.util
import json
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
spec = importlib.util.spec_from_file_location("identity_replay", HERE.parent / "d-i-accessgudid-equipment/replay.py")
identity_replay = importlib.util.module_from_spec(spec)
spec.loader.exec_module(identity_replay)

DI = "03607450589788"
KEY = "791154e7-f8f0-4a55-b811-bdbdeb55dc75"
ORDINAL = 35
DISCOVERY = {
    "commit": "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf",
    "path": "data/stago/udi/catalogue.json",
    "sha256": "b5452db01fd99db00983a2c53ffe9ac27e5d04d9ccfa1229e72232a523e69b0c",
    "rowOrdinal": ORDINAL,
    "expectedDiscoveryPairs": 162,
}
PREVIOUS = ({
    "path": "lanes/d-ordinary-equipment-cohort/receipt.json",
    "sha256": "d2fe0b0d3e6f3f6fcd1a95b6eeb8a86340496e1c6c5c653d1b0884fbb929993a",
}, {
    "path": "lanes/d-udi-equipment-screen/runtime.json",
    "sha256": "82f9209ea4fd86b7928fb71e881c1484759c5348c6f305474f5cfe94bd0f91a8",
})
GUDID = "https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json"
MAUDE = "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfmaude/detail.cfm?mdrfoi__id=6785114&pc=JPA"
GUDID_SHA = "521364863c9fd45b794451a582551710b57e04f0582f24fa709ed501685e062f"
MAUDE_SHA = "e3f0e51c4b261b3cab93632a2900f20b6e381df19624eb12effff778e724f6db"
SOURCE_PINS = (
    {"file": "di.json", "url": GUDID + "?di=" + DI, "httpStatus": 200, "bytes": 2768,
     "sha256": GUDID_SHA, "accessRequestedAtUtc": "2026-12-03T22:56:53Z"},
    {"file": "key.json", "url": GUDID + "?record_key=" + KEY, "httpStatus": 200, "bytes": 2768,
     "sha256": GUDID_SHA, "accessRequestedAtUtc": "2026-12-03T22:56:53Z"},
    {"file": "equipment-report.html", "url": MAUDE, "httpStatus": 200, "bytes": 42946,
     "sha256": MAUDE_SHA, "accessRequestedAtUtc": "2026-12-03T22:56:53Z"},
    {"file": "equipment-report-repeat.html", "url": MAUDE, "httpStatus": 200, "bytes": 42946,
     "sha256": MAUDE_SHA, "accessRequestedAtUtc": "2026-12-03T22:57:34Z"},
)
# Exact field labels within the FDA-hosted device table. No full UDI,
# report/event narratives, patient fields, or source manufacturer addresses.
MODEL_FIELD = "Device Model Number"
CATALOGUE_FIELD = "Device Catalogue Number"
DI_FIELD = "UDI-Device Identifier"
MAUDE_FIELDS = {
    "Brand Name", "MDR Report Key", "Device Sequence Number", "Product Code",
    DI_FIELD, MODEL_FIELD, CATALOGUE_FIELD, "Reporter Type",
}
EXPECTED_DEVICE = {
    "Brand Name": "STA-R EVOLUTION",
    "MDR Report Key": "6785114",
    "Device Sequence Number": "19321672",
    "Product Code": "JPA",
    DI_FIELD: DI,
    MODEL_FIELD: "IVD COAGULATION DEVICE/INSTRUMENT",
    CATALOGUE_FIELD: "58978",
    "Reporter Type": "Manufacturer",
}
require = identity_replay.require


class DeviceFieldParser(HTMLParser):
    """Parse marked table header/value rows; capture only the eight whitelisted labels."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows = []
        self.fields = {}

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.rows.append({"column": None, "label": None, "text": []})
        elif self.rows and tag in {"th", "td"}:
            row = self.rows[-1]
            row["column"] = tag
            row["text"] = []

    def handle_data(self, data):
        if self.rows:
            row = self.rows[-1]
            if row["column"] == "th" or (row["column"] == "td" and row["label"] in MAUDE_FIELDS):
                row["text"].append(data)

    def handle_endtag(self, tag):
        if not self.rows:
            return
        row = self.rows[-1]
        if tag == row["column"]:
            value = " ".join("".join(row["text"]).split())
            if tag == "th":
                row["label"] = value
            elif row["label"] in MAUDE_FIELDS:
                require(row["label"] not in self.fields, "Duplicate FDA device table field")
                self.fields[row["label"]] = value
            row["column"] = None
        elif tag == "tr":
            self.rows.pop()


def maude_device(raw):
    parser = DeviceFieldParser()
    parser.feed(raw.decode("utf-8", errors="strict"))
    parser.close()
    require(parser.fields == EXPECTED_DEVICE, "FDA reported device identifier, instrument scope or locator differs")
    # Order stable for JSON output.
    return {k: parser.fields[k] for k in EXPECTED_DEVICE}


def checked_bytes(path, pin):
    raw = path.read_bytes()
    require(("bytes" not in pin or len(raw) == pin["bytes"]) and sha256(raw).hexdigest() == pin["sha256"],
            "Exact source bytes changed: " + path.name)
    return raw


def verify_scope(identity, prior_receipt, register_scope, legacy):
    comp = prior_receipt["udi_comparator"]
    for field in ["commit", "path", "sha256"]:
        require(comp[field] == DISCOVERY[field], "Held discovery source pin mismatch")
    require(ORDINAL in comp["scope_unresolved_ordinals"], "This is not a previous scope hold")
    require(ORDINAL not in comp["deliberately_excluded_ordinals"], "Do not reclassify an exclusion")
    previous = register_scope["previousExactPairs"]
    require(len(previous) == register_scope["scope"]["admitted"] == 17, "Prior denominator changed")
    require(all(row["primaryDi"] != identity["primaryDi"] and row["publicRecordKey"] != identity["publicDeviceRecordKey"]
                for row in previous), "Either exact identifier overlaps an approved label")
    require(len(legacy) == DISCOVERY["expectedDiscoveryPairs"], "Frozen discovery denominator changed")
    identity_replay.legacy_candidate(legacy, ORDINAL, identity)


def reconcile(lookup_di, lookup_key, report):
    i = identity_replay.identity_only(lookup_di)
    require(i == identity_replay.identity_only(lookup_key), "Independent exact lookup selectors disagree")
    require((i["primaryDi"], i["publicDeviceRecordKey"]) == (DI, KEY), "Held exact identity changed")
    require(i["catalogNumber"] is None, "Do not fill the AccessGUDID catalogue null")
    require("deviceDescription" in lookup_di["gudid"]["device"] and
            lookup_di["gudid"]["device"]["deviceDescription"] in ("", None), "Different filed descriptor requires review")
    witness = maude_device(report)
    require(witness[DI_FIELD] == i["primaryDi"], "Instrument witness must carry the same explicit primary DI")
    return i, witness


def replay(originals, legacy_bytes):
    require(sha256(legacy_bytes).hexdigest() == DISCOVERY["sha256"], "Frozen discovery bytes changed")
    old, scope = (json.loads(checked_bytes(ROOT / p["path"], p)) for p in PREVIOUS)
    loaded = {p["file"]: checked_bytes(originals / p["file"], p) for p in SOURCE_PINS}
    require(loaded["di.json"] == loaded["key.json"], "Exact NLM captures differ")
    require(loaded["equipment-report.html"] == loaded["equipment-report-repeat.html"], "FDA capture repeat differs")
    i, w = reconcile(json.loads(loaded["di.json"]), json.loads(loaded["key.json"]), loaded["equipment-report.html"])
    verify_scope(i, old, scope, json.loads(legacy_bytes)["records"])
    return {
        "schemaVersion": 1,
        "state": "exact-instrument-scope-corroborated-source-only-pending-admission-review",
        "sourceBase": "f0d83be44af2b3876655b9ec5ec2faf758cf99bf",
        "discovery": DISCOVERY,
        "previousScopeInputs": PREVIOUS,
        "lookups": SOURCE_PINS,
        "identity": i,
        "filingLimits": {
            "accessGudidDeviceDescription": "empty-as-filed",
            "accessGudidCatalogueNumber": "explicit-null-as-filed",
            "fdaCatalogueValueIsSeparate": True,
        },
        "fdaHostedManufacturerReportedDeviceFields": w,
        "counts": {"previouslyApprovedPairsUnchanged": 17, "holdReviewed": 1,
                   "distinctCandidateIdentities": 1, "sourceCaptures": 4, "newPublishedRecords": 0},
        "reuse": {
            "accessGudidTerms": "https://accessgudid.nlm.nih.gov/terms",
            "fdaWebsitePolicies": "https://www.fda.gov/about-fda/about-website/website-policies",
            "fdaMauDeGuidance": "https://www.fda.gov/medical-devices/mandatory-reporting-requirements-manufacturers-importers-and-device-user-facilities/about-manufacturer-and-user-facility-device-experience-maude-database",
        },
        "limits": [
            "Existing exact candidate; not an independent inventory census and not admitted to the register.",
            "FDA-hosted manufacturer-reported device fields corroborate equipment scope by the explicit DI, not by brand, model or code alone.",
            "The manufacturer report field labelled model number supplies the descriptor, not the AccessGUDID model identifier.",
            "No report narrative, event, outcome, patient, full UDI, restricted taxonomy, or commercial data collected into this receipt.",
            "No causation, regulator verification of report claims, equivalence, commercial status, ownership, facility, authorization, material or trade inference.",
        ],
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--originals", required=True, type=Path)
    p.add_argument("--upstream-checkout", required=True, type=Path)
    p.add_argument("--emit", action="store_true")
    a = p.parse_args()
    legacy = subprocess.check_output(["git", "-C", str(a.upstream_checkout), "show",
                                      DISCOVERY["commit"] + ":" + DISCOVERY["path"]])
    result = replay(a.originals, legacy)
    saved = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
    if a.emit:
        print(saved, end="")
    else:
        require(saved == (HERE / "receipt.json").read_text(encoding="utf-8"), "Saved proof changed")
        print(json.dumps(result["counts"], sort_keys=True))


if __name__ == "__main__":
    main()
