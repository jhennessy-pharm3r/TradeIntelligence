"""Verify three exact dated FDA metadata rows; never emit contacts or PDFs."""
import csv
from datetime import datetime
import hashlib
from html import unescape
import io
import json
from pathlib import Path
import re
import sys
import zipfile

UPSTREAM = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
LEGACY = ("legacy-510k.json", 11758, "16c8c581176c83303d4f134db76fd9f0d2777443d23a33fec09ad11938fa0e85")
ARCHIVE = ("pmn96cur.zip", 6967539, "3c2819d5eb34fab0ac349e9816e4dcbc6f1a4b2533aae5d30c484bf358749db7")
DETAILS = {
    "K010324": ("K010324.html", 38366, "736d74fe3757738cf3202954261b411856f2dfecb8f9dac29edf68cfbb3fe3aa"),
    "K010350": ("K010350.html", 38370, "b5db8b177f27a004bb95ba62ad6673b0ac62c9a938ed240a8a576932ac841bb4"),
    "K120014": ("K120014.html", 38888, "89d48a2c1f04db4231ea10099448184811f9888b65ada648ee316eff55e6737d"),
}
ARCHIVE_URL = "https://www.accessdata.fda.gov/premarket/ftparea/pmn96cur.zip"
DETAIL_URL = "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID="
LABELS = {
    "KNUMBER": "510(k) Number", "APPLICANT": "Applicant", "DEVICENAME": "Device Name",
    "DECISIONDATE": "Decision Date", "DECISION": "Decision",
    "PRODUCTCODE": "Classification Product Code", "TYPE": "Type",
}


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def checked(directory, spec):
    name, size, digest = spec
    raw = (directory / name).read_bytes()
    require(len(raw) == size and hashlib.sha256(raw).hexdigest() == digest,
            "Unreviewed original bytes: " + name)
    return raw


def legacy_cohort(raw):
    obj = json.loads(raw)["records"]
    require(len(obj) == 35, "Unreviewed legacy cohort")
    rows = [v["record"] for v in obj if v["record"]["product_code"] == "GGN"]
    keys = [r["k_number"] for r in rows]
    require(len(rows) == 3 and set(keys) == set(DETAILS), "Selected cohort changed")
    return {r["k_number"]: r for r in rows}


def detail_fields(html):
    result = {}
    for key, label in LABELS.items():
        cells = re.findall(r"<th[^>]*>" + re.escape(label) + r"\s*</th>\s*<td[^>]*>(.*?)</td>", html, re.S)
        require(len(cells) == 1, "Missing or duplicated page field " + label)
        result[key] = " ".join(unescape(re.sub(r"<[^>]*>", " ", cells[0])).split())
    require(result["DECISION"] == "Substantially Equivalent (SESE)", "Unreviewed web decision")
    result["DECISION"] = "SESE"
    return result


def match(rows, selected, details):
    output = {}
    count = 0
    for number, row in enumerate(rows, start=2):
        count += 1
        key = row["KNUMBER"]
        if key not in selected:
            continue
        require(key not in output, "Duplicate selected key: " + key)
        fields = {x: row[x] for x in LABELS}
        require(all(value and "�" not in value for value in fields.values()),
                "Unreadable selected FDA fields: " + key)
        require(fields == details[key], "FDA archive/detail disagreement: " + key)
        d = datetime.strptime(fields["DECISIONDATE"], "%m/%d/%Y").date().isoformat()
        legacy = selected[key]
        require((d, fields["APPLICANT"], fields["DEVICENAME"], fields["PRODUCTCODE"]) ==
                tuple(legacy[x] for x in ("decision_date", "applicant", "device_name", "product_code")),
                "Legacy candidate disagreement: " + key)
        require(fields["DECISION"] == "SESE" and fields["TYPE"] == "Traditional"
                and fields["PRODUCTCODE"] == "GGN", "Unreviewed FDA classification: " + key)
        output[key] = {"kNumber": key, "applicantAsFiled": fields["APPLICANT"],
                       "deviceNameAsFiled": fields["DEVICENAME"], "decisionDate": d,
                       "decisionCode": fields["DECISION"], "submissionType": fields["TYPE"],
                       "productCode": fields["PRODUCTCODE"], "archiveRecordNumber": number}
    require(set(output) == set(selected), "Missing candidate in FDA archive")
    return [output[k] for k in sorted(output)], count


def evidence(spec, url):
    return {"fileName": spec[0], "url": url, "bytes": spec[1], "sha256": spec[2]}


def build(directory):
    selected = legacy_cohort(checked(directory, LEGACY))
    details = {k: detail_fields(checked(directory, f).decode("utf-8")) for k, f in DETAILS.items()}
    with zipfile.ZipFile(io.BytesIO(checked(directory, ARCHIVE))) as z:
        require(z.namelist() == ["pmn96cur.txt"], "Unexpected original archive members")
        i = z.getinfo("pmn96cur.txt")
        require(i.CRC == 0xeca16ee2 and i.file_size == 20769872
                and i.date_time[:3] == (2026, 11, 30), "Member metadata changed")
        with io.TextIOWrapper(z.open(i), encoding="cp1252", errors="replace", newline="") as f:
            rows, count = match(csv.DictReader(f, delimiter="|"), selected, details)
    require(count == 101425, "Unreviewed archive record count")
    path = "data/stago/published/510k.json"
    return {
        "schema": "fda-ggn-decisions-source-receipt-v1",
        "capturedOn": "2026-12-02",
        "coverage": {"legacyRows": 35, "selected": 3, "excludedOtherScopes": 32,
                     "scannedArchiveRecords": count, "accepted": len(rows), "rejected": 0,
                     "unresolved": 0, "publishedToApp": 0},
        "legacyCandidateFile": {**evidence(LEGACY, "https://github.com/jhennessy-pharm3r/ImportDemo/blob/" + UPSTREAM + "/" + path),
                                "commit": UPSTREAM, "path": path},
        "originalArchive": {**evidence(ARCHIVE, ARCHIVE_URL), "matchingRetrievals": 2,
                            "member": "pmn96cur.txt", "memberDate": "2026-11-30",
                            "memberCrc32": "eca16ee2", "memberBytes": 20769872,
                            "locator": "logical delimited record number, counting the header as 1"},
        "originalRecordPages": {k: evidence(v, DETAIL_URL + k) for k, v in DETAILS.items()},
        "selectedDecisions": rows,
        "limits": [
            "Each finding is one historical U.S. FDA 510(k) decision at the exact printed key; no current market or regulatory status.",
            "Applicant text is as filed and does not identify a subsidiary, physical site, legal ownership, shipment or trading partner.",
            "No product-code-to-tariff, catalogue, REF or DI match, clinical advice, technical method, dose, ingredients or external authorization.",
        ],
    }


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python -B replay.py ORIGINALS_DIR")
    try:
        print(json.dumps(build(Path(sys.argv[1])), ensure_ascii=False, indent=2))
    except (OSError, ValueError, KeyError, zipfile.BadZipFile) as e:
        raise SystemExit("Replay refused: " + str(e)) from None
