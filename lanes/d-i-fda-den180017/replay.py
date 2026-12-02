"""Replay only the official FDA De Novo detail for DEN180017 and its legacy candidate."""
from __future__ import annotations

import argparse
from datetime import datetime
import hashlib
import json
from pathlib import Path
import re

from lxml import html

KEY = "DEN180017"
FDA_NAME = "fda-den180017.html"
FDA_URL = "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/denovo.cfm?id=DEN180017"
LEGACY_NAME = "importdemo-510k.json"
LEGACY_COMMIT = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
LEGACY_PATH = "data/stago/published/510k.json"
LEGACY_URL = f"https://raw.githubusercontent.com/jhennessy-pharm3r/ImportDemo/{LEGACY_COMMIT}/{LEGACY_PATH}"
INPUTS = {
    FDA_NAME: (FDA_URL, 38875, "4f88cc5a43b316bc6c3630badfd5e5f9da71b1a5b1f6bc30e186e387844313ae"),
    LEGACY_NAME: (LEGACY_URL, 11758, "16c8c581176c83303d4f134db76fd9f0d2777443d23a33fec09ad11938fa0e85"),
}
HEADING = "Device Classification Under Section 513(f)(2)(De Novo)"
LABELS = ("De Novo Number", "Device Name", "Requester", "Classification Product Code", "Decision Date", "Decision")
APPROVED_FIELDS = {
    "decisionKey": KEY, "requesterAsPrinted": "hemosonics, llc",
    "deviceNameAsPrinted": "Quantra Hemostasis Analyzer, QPlus Cartridge",
    "decisionDate": "2019-03-12", "decisionAsPrinted": "granted (DENG)", "productCodeAsPrinted": "QFR",
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def orig(data, name):
    _, length, sha = INPUTS[name]
    require(len(data) == length and hashlib.sha256(data).hexdigest() == sha, f"{name}: original bytes differ")
    return data


def only(items, message):
    require(len(items) == 1, message)
    return items[0]


def norm(s):
    return " ".join(s.split())


def text(node):
    return norm(node.text_content())


def select_fda(raw):
    # Parse only the reviewed fields on this one detail. No links are followed.
    root = html.fromstring(raw, parser=html.HTMLParser(no_network=True))
    require(text(only(root.xpath("//h1"), "FDA heading missing or ambiguous")) == HEADING,
            "wrong FDA decision pathway")
    fields = {}
    tables = set()
    for label in LABELS:
        row = only(root.xpath("//tr[th[normalize-space(.)=$label]]", label=label), f"missing/duplicate field: {label}")
        require(row.getparent().tag == "table", "FDA decision field not in its exact table")
        tables.add(row.getparent())
        cell = only(row.xpath("./td"), f"unexpected row value structure: {label}")
        if label == "Requester":
            # The organization is first nested row only; never read contact or address rows.
            cell = only(cell.xpath("./table/tr[1]/td"), "requester organization cell moved")
            require(len(cell) == 0, "requester organization cell gained nested content")
        fields[label] = text(cell)
    require(len(tables) == 1, "FDA decision fields not in one detail record")
    require(fields["De Novo Number"] == KEY, "not the reviewed De Novo key")
    d = fields["Decision Date"]
    require(bool(re.fullmatch(r"\d{2}/\d{2}/\d{4}", d)), "FDA decision date not in reviewed printed format")
    safe = {
        "decisionKey": fields["De Novo Number"], "requesterAsPrinted": fields["Requester"],
        "deviceNameAsPrinted": fields["Device Name"], "decisionDate": datetime.strptime(d, "%m/%d/%Y").date().isoformat(),
        "decisionAsPrinted": fields["Decision"], "productCodeAsPrinted": fields["Classification Product Code"],
    }
    require(safe == APPROVED_FIELDS, "FDA reviewed fields changed; preserve conflicts on fresh review, do not promote")
    return safe


def select_candidate(raw):
    rows = json.loads(raw)["records"]
    records = [x["record"] for x in rows]
    keys = [r["k_number"] for r in records]
    counts = {"inventoryRows": len(keys), "kNumberPattern": sum(bool(re.fullmatch(r"K\d{6}", k)) for k in keys),
              "denNumberPattern": sum(bool(re.fullmatch(r"DEN\d{6}", k)) for k in keys)}
    require(counts == {"inventoryRows":35,"kNumberPattern":34,"denNumberPattern":1}, "legacy candidate inventory shapes changed")
    i = only([i for i, k in enumerate(keys) if k == KEY], "legacy De Novo key missing or duplicated")
    require(i == 11, "legacy exact JSON pointer moved")
    row = records[i]
    require("decision" not in row and "pathway" not in row, "legacy observed field scope changed")
    return {
        "decisionKey": row["k_number"], "applicantAsPrinted": row["applicant"],
        "deviceNameAsPrinted": row["device_name"], "decisionDate": row["decision_date"],
        "productCodeAsPrinted": row["product_code"],
    }, counts


def compare(official, candidate):
    def exact(fda, legacy):
        return "exact" if fda == legacy else "conflict"
    f, c = official["requesterAsPrinted"], candidate["applicantAsPrinted"]
    name = exact(f, c)
    if name == "conflict" and f.casefold() == c.casefold():
        name = "case_only_text_difference"
    return {
        "decisionKey": exact(official["decisionKey"], candidate["decisionKey"]),
        "organizationLabel": name,
        "deviceName": exact(official["deviceNameAsPrinted"], candidate["deviceNameAsPrinted"]),
        "decisionDate": exact(official["decisionDate"], candidate["decisionDate"]),
        "productCode": exact(official["productCodeAsPrinted"], candidate["productCodeAsPrinted"]),
        "decision": "official_only",
        "pathway": "official_de_novo; legacy field name k_number is not pathway evidence",
    }


def source(name):
    url, size, sha = INPUTS[name]
    return {"url":url,"bytes":size,"sha256":sha}


def receipt(path):
    evidence = select_fda(orig((path / FDA_NAME).read_bytes(), FDA_NAME))
    legacy, counts = select_candidate(orig((path / LEGACY_NAME).read_bytes(), LEGACY_NAME))
    dispositions = compare(evidence, legacy)
    require("conflict" not in dispositions.values(), "legacy comparison conflict: retain as a separately reviewed observation, do not promote")
    return {
        "schemaVersion":1, "retrievedOn":"2026-12-02",
        "grain":"one historical FDA De Novo decision detail",
        "authority":"U.S. Food and Drug Administration",
        "pathway":"De Novo",
        "sources":{
            "fda":{**source(FDA_NAME),"locator":"De Novo Number DEN180017; Device Name, Requester (organization cell only), Classification Product Code, Decision Date and Decision"},
            "legacyDiscoveryOnly":{**source(LEGACY_NAME),"commit":LEGACY_COMMIT,"path":LEGACY_PATH,
                                   "jsonPointer":"/records/11/record","keyFieldAsStored":"k_number"},
        },
        "official":evidence,"legacy":legacy,"comparison":dispositions,
        "coverage":{**counts,"officialDeNovoDecisionsVerified":1,"decisionsAdmittedToApp":0},
        "limits":[
            "Organization strings differ only in case. They are comparison labels, not legal-identity, ownership, affiliation or role crosswalks.",
            "Historical decision outcome only, not a 510(k) decision or current approval, marketing, safety or operating status.",
            "No exact REF, DI, catalog/other-device relationships, site, partner, shipment or trade inference.",
            "No contacts, addresses, operational details or clinical/review documents in the projection.",
        ],
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("originals", type=Path)
    p.add_argument("--check", type=Path)
    a = p.parse_args()
    data = (json.dumps(receipt(a.originals), ensure_ascii=False, indent=2)+"\n").encode()
    if a.check:
        require(a.check.read_bytes() == data, "receipt differs from exact replay")
    else:
        print(data.decode(), end="")


if __name__ == "__main__":
    main()
