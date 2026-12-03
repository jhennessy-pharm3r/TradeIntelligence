#!/usr/bin/env python3
"""Verify one exact AccessGUDID label and a separate generic FDA code context."""
import argparse
import importlib.util
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
spec = importlib.util.spec_from_file_location("approved_udi_parser", HERE.parent / "d-i-accessgudid-equipment" / "replay.py")
udi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(udi)
require = udi.require
PAIR = ("03607450582307", "9f0d0195-cd64-41d6-b391-425a3da26565")
ORDINAL = 25
SCOPE = "exact-label-verified; independent-exact-instrument-scope-not-established"
FDA_URL = "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPCD/classification.cfm?ID=GKP"
NLM_URL = "https://accessgudid.nlm.nih.gov/devices/" + PAIR[0]
RECORD_PATH = "lanes/d-udi-equipment-screen/runtime.json"
SEPARATE_EXACT_PATH = "lanes/d-i-accessgudid-ordinal35/receipt.json"


class AdminRows(HTMLParser):
    """Select only reviewed field pairs and the exact page heading."""
    approved = {"Product Code", "Product Code Name", "GKP", "Device", "Regulation Number", "Device Class"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.pairs = []
        self.headings = []
        self.row = self.cell = self.heading = None

    def handle_starttag(self, tag, _attrs):
        if tag == "tr":
            self.row = []
        if tag in ("th", "td") and self.row is not None:
            self.cell = []
        if tag in ("title", "h1"):
            self.heading = []

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)
        if self.heading is not None:
            self.heading.append(data)

    def handle_endtag(self, tag):
        if tag in ("th", "td") and self.cell is not None and self.row is not None:
            self.row.append(" ".join("".join(self.cell).split()))
            self.cell = None
        if tag == "tr" and self.row is not None:
            if len(self.row) == 2 and self.row[0] in self.approved:
                self.pairs.append(tuple(self.row))
            self.row = self.cell = None
        if tag in ("title", "h1") and self.heading is not None:
            self.headings.append(" ".join("".join(self.heading).split()))
            self.heading = None


def parse_html(raw):
    page = AdminRows()
    page.feed(raw.decode("utf-8"))
    return page


def source_fields(di_json, key_json, nlm_html, fda_html):
    require(di_json == key_json, "exact selectors returned different bytes")
    document = udi.strictly_decode(di_json)
    identity = udi.identity_only(document)
    require((identity["primaryDi"], identity["publicDeviceRecordKey"]) == PAIR, "wrong exact record")
    require(identity["catalogNumber"] is None, "catalogue null must stay null")
    device = document["gudid"]["device"]
    require("deviceDescription" in device and device["deviceDescription"] is None, "filed description state changed")
    code_name = "INSTRUMENT, COAGULATION, AUTOMATED"
    require(device["productCodes"]["fdaProductCode"] == [{"productCode": "GKP", "productCodeName": code_name}],
            "unexpected or ambiguous product code association")
    nlm = parse_html(nlm_html)
    require("AccessGUDID - DEVICE: " + identity["brand"] + " (" + PAIR[0] + ")" in nlm.headings,
            "NLM classification table is not on the exact DI heading")
    nlm_codes = [r for r in nlm.pairs if r[0] in {"Product Code", "GKP"}]
    require(nlm_codes == [("Product Code", "Product Code Name"), ("GKP", code_name)], "wrong or duplicated NLM code association")
    fda = parse_html(fda_html)
    fields = [r for r in fda.pairs if r[0] in {"Product Code", "Device", "Regulation Number", "Device Class"}]
    require(len(fields) == 4 and dict(fields) == {
        "Product Code":"GKP", "Device": code_name.lower(), "Regulation Number":"864.5400", "Device Class":"2"
    }, "FDA classification fields differ from pinned context")
    return identity, {"nlmFiledCode":"GKP", "nlmFiledCodeName":code_name, "fdaCode":"GKP",
                      "fdaCodeDeviceName":dict(fields)["Device"], "fdaCodeRegulationNumber":dict(fields)["Regulation Number"],
                      "fdaCodeClass":dict(fields)["Device Class"], "fdaPageGrain":"generic product code, not a DI record"}


def verify_prior_disposition(frozen, prior_scope, separate):
    require(sha256(frozen).hexdigest() == udi.UPSTREAM_SHA256, "upstream comparator bytes mismatch")
    rows = json.loads(frozen)["records"]
    require(len(rows) == 162, "unexpected comparator denominator")
    di, key = PAIR
    require(sum(x["device_identifier"] == di for x in rows) == 1, "duplicate candidate DI")
    require(sum(x["public_device_record_key"] == key for x in rows) == 1, "duplicate candidate record key")
    require((rows[ORDINAL-1]["device_identifier"], rows[ORDINAL-1]["public_device_record_key"]) == PAIR,
            "different exact discovery ordinal")
    require(prior_scope["scope"]["admitted"] == 17 and len(prior_scope["previousExactPairs"]) == 17,
            "scope receipt baseline changed")
    require(not any(x["primaryDi"] == di or x["publicRecordKey"] == key for x in prior_scope["previousExactPairs"]),
            "candidate overlaps prior reader")
    require(separate["identity"]["primaryDi"] != di and separate["identity"]["publicDeviceRecordKey"] != key,
            "candidate duplicates the separately reviewed ordinal")


def replay(originals, frozen, receipt):
    verify_prior_disposition(frozen, json.loads((ROOT/RECORD_PATH).read_bytes()),
                             json.loads((ROOT/SEPARATE_EXACT_PATH).read_bytes()))
    expected = [
        ("di.json", udi.BASE + "?di=" + PAIR[0]), ("key.json", udi.BASE + "?record_key=" + PAIR[1]),
        ("nlm-record.html", NLM_URL), ("fda-classification.html", FDA_URL),
    ]
    require([(x["file"],x["url"]) for x in receipt["captures"]] == expected, "unexpected capture selectors or order")
    checked = []
    for c in receipt["captures"]:
        raw = (originals/c["file"]).read_bytes()
        require(c["httpStatus"] == 200 and c["url"] == c["returnedUrl"] and
                c["bytes"] == len(raw) and c["sha256"] == sha256(raw).hexdigest(), "source capture fingerprint mismatch")
        checked.append(raw)
    identity, context = source_fields(*checked)
    require(identity == receipt["identity"] and context == receipt["codeContext"], "projection mismatch")
    require(receipt["state"] == SCOPE and receipt["counts"]["newReaderRows"] == 0, "source-only hold changed")
    return {"state":SCOPE, "checkedResponses":len(checked), "labelIdentityMatches":1,
            "exactIndependentEquipmentWitnesses":0, "newReaderRows":0}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--originals", type=Path, required=True)
    cli.add_argument("--upstream-checkout", type=Path, required=True)
    args = cli.parse_args()
    frozen = subprocess.check_output(["git","-C",str(args.upstream_checkout),"show",udi.UPSTREAM_COMMIT+":"+udi.UPSTREAM_PATH])
    receipt = json.loads((HERE/"receipt.json").read_text(encoding="utf-8"))
    print(json.dumps(replay(args.originals, frozen, receipt), indent=2))


if __name__ == "__main__":
    main()
