#!/usr/bin/env python3
"""Replay only scoped public sources for one Bray planning case. Never publish raw sources."""
from __future__ import annotations

import argparse
import datetime
import hashlib
import json
import re
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PINS = json.loads((ROOT / "runtime.json").read_text(encoding="utf-8"))
EXT = {"recv": "pdf", "grant": "pdf", "pts": "json", "site": "json"}
MAX_BYTES = 1_000_000
DATE_FIELDS = ("ReceivedDate", "DecisionDate", "GrantDate", "ExpiryDate")


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def normalize_case_rows(point, polygon):
    """The point and polygon are two presentations of one application."""
    matches = []
    allowed = {"OBJECTID", "PlanningAuthority", "ApplicationNumber", "ApplicationStatus",
               "Decision", "DevelopmentAddress", *DATE_FIELDS}
    for key, expected_type, response in (("pts", "esriGeometryPoint", point),
                                          ("site", "esriGeometryPolygon", polygon)):
        require(response.get("geometryType") == expected_type and "error" not in response
                and response.get("exceededTransferLimit") is not True,
                f"{key}: source kind, error, or truncated result")
        features = response.get("features")
        require(isinstance(features, list) and len(features) == 1, f"{key}: expected one match")
        feature = features[0]
        require(set(feature) == {"attributes"}, f"{key}: unexpected geometry/metadata")
        fields = dict(feature["attributes"])
        require(set(fields) == allowed, f"{key}: unexpected attributes")
        require(fields.pop("OBJECTID") == PINS["sources"][key]["objectId"], f"{key}: wrong locator")
        require(fields["PlanningAuthority"] == "Wicklow County Council" and
                fields["ApplicationNumber"] == "2059", f"{key}: exact application scope did not match")
        matches.append(fields)
    require(matches[0] == matches[1], "point/polygon facts disagree")
    return matches[0]


def source_date(epoch):
    require(type(epoch) is int and epoch % 86_400_000 == 0, "expected date-only publisher value")
    return datetime.datetime.fromtimestamp(epoch / 1000, datetime.timezone.utc).date().isoformat()


def check_pdf(path, key):
    proof = PINS["sources"][key]
    page = str(proof["physicalPage"])
    text = subprocess.check_output(["pdftotext", "-f", page, "-l", page, "-layout", str(path), "-"],
                                   text=True, timeout=15)
    label_date = datetime.date.fromisoformat(proof["reportDate"]).strftime("%d/%m/%Y")
    require(re.search(r"DATE\s*:\s*" + re.escape(label_date), text)
            and re.search(r"PAGE\s*:\s*" + str(proof["printedPage"]) + r"\b", text)
            and "WICKLOW COUNTY COUNCIL" in text,
            f"{key}: report header changed")
    rows = re.split(r"(?m)^\s*(?=\d{2}/\d{1,5}\s{2,})", text)
    selected = [r for r in rows if re.match(r"20/59\s{2,}", r)]
    require(len(selected) == 1, f"{key}: exact council application row not unique")
    row = " ".join(selected[0].split())
    for anchor in ("Tcoag Ireland Ltd", "24/01/2020", "IDA Business Park Southern Cross Road Irishtown"):
        require(anchor in row, f"{key}: one or more matched row anchors changed")
    if key == "grant":
        require("11/03/2020 352/2020" in row, "grant-list local order anchors changed")


def replay(captures: Path):
    plan = PINS["planning"]
    for key, proof in PINS["sources"].items():
        file = captures / f"{key}.{EXT[key]}"
        require(file.stat().st_size == proof["bytes"], f"{key}: capture byte count changed")
        require(hashlib.sha256(file.read_bytes()).hexdigest() == proof["sha256"], f"{key}: capture hash changed")
    check_pdf(captures / "recv.pdf", "recv")
    check_pdf(captures / "grant.pdf", "grant")
    attrs = normalize_case_rows(*(json.loads((captures / f"{key}.json").read_bytes())
                                  for key in ("pts", "site")))
    require([source_date(attrs[field]) for field in DATE_FIELDS] ==
            [plan["receivedOn"], plan["decisionOn"], plan["grantDateField"], plan["expiryDateField"]],
            "source date semantics changed")
    require(attrs["Decision"] == plan["decisionAsListed"]
            and attrs["ApplicationStatus"] == plan["applicationStatusAsListed"]
            and attrs["DevelopmentAddress"] == plan["nationalAddressAsListed"],
            "national planning values changed")
    return {"originalReceipts": 4, "councilLinkOnlyRows": 2, "nationalLayerRows": 2,
            "distinctPlanningCases": 1, "physicalSiteOrFeiLinksAdded": 0}


def fetch(captures):
    for key, proof in PINS["sources"].items():
        target = captures / f"{key}.{EXT[key]}"
        proof_text = subprocess.check_output(
            ["curl", "--fail", "--silent", "--show-error",
             "--max-time", "25", "--max-filesize", str(MAX_BYTES), "--proto", "=https",
             "--output", str(target), "--write-out", "%{http_code} %{url_effective}", proof["url"]],
            text=True, timeout=30,
        )
        require(proof_text == f"200 {proof['url']}", f"{key}: unverified response URL/status")
        require(target.stat().st_size <= MAX_BYTES, f"{key}: size bound exceeded")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--captures", type=Path, help="Use a retained capture directory; no network")
    args = parser.parse_args()
    if args.captures:
        print(json.dumps(replay(args.captures), sort_keys=True))
    else:
        with tempfile.TemporaryDirectory(prefix="bray-case-") as d:
            directory = Path(d)
            fetch(directory)
            print(json.dumps(replay(directory), sort_keys=True))


if __name__ == "__main__":
    main()
