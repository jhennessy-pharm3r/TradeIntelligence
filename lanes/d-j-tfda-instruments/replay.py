"""Verify and project six exact ordinary instruments from the TFDA original."""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import zipfile
from datetime import date

HERE = Path(__file__).resolve().parent
URL = "https://data.fda.gov.tw/data/opendata/export/68/csv"
PIN = "d15bca2326b94c937af84e4b9cbf4871e63fdde2e47323d1eee94d3c0059e502"
MEMBER = "68_2.csv"
METADATA = "https://data.gov.tw/en/datasets/9576"
LICENSE = "https://data.gov.tw/license"
FIELDS = ("許可證字號", "英文品名", "發證日期", "製造商名稱")
NAMES = {
    "衛署醫器輸字第020967號": "“Stago” STA-R Evolution",
    "衛署醫器輸字第020970號": "“Stago” STA Compact",
    "衛署醫器輸字第024009號": "“Stago”STA Satellite",
    "衛部醫器輸字第025849號": "“Stago” STA Compact Max",
    "衛部醫器輸字第028469號": "“Stago” STA R Max",
    "衛部醫器輸字第033286號": "Stago STA-Satellite Max",
}
ATTRIBUTION = ("Taiwan Food and Drug Administration, 2026, Medical Device License Data Set (dataset 9576; "
               "2026-11-30 CSV archive vintage). This open data is made available under the Open Government Data License, "
               "version 1.0, subject to its conditions and obligations. TradeIntelligence selected six records and normalized issue-date formatting.")


def require(ok, message):
    if not ok:
        raise ValueError(message)


def projection(reader):
    header = next(reader)
    require(len(header) == len(set(header)) and set(FIELDS) <= set(header), "Unexpected TFDA CSV fields")
    col = [header.index(k) for k in FIELDS]
    buckets = {k: [] for k in NAMES}
    suffixes = {k[-7:-1] for k in NAMES}
    n = outside = 0
    for n, cells in enumerate(reader, 1):
        require(len(cells) == len(header), "Malformed TFDA CSV row")
        key = cells[col[0]]
        if key not in buckets:
            if key[-7:-1] in suffixes:
                outside += 1
            continue
        name, issue, manufacturer = (cells[k] for k in col[1:])
        # Only normalize trailing source line breaks in the printed English label.
        name = name.rstrip("\r\n")
        require(name == NAMES[key], "Unexpected printed instrument identity")
        require(manufacturer == "DIAGNOSTICA STAGO S.A.S.", "Unexpected manufacturer as listed")
        require(re.fullmatch(r"[0-9]{4}/[0-9]{2}/[0-9]{2}", issue), "Unexpected TFDA issue date")
        issued = date.fromisoformat(issue.replace("/", "-")).isoformat()
        buckets[key].append(dict(fields=(name, issue, issued, manufacturer),
                        locator=dict(logicalRecordIncludingHeader=n+1, physicalLineAtEnd=reader.line_num)))
    records = []
    for key, rows in buckets.items():
        require(len(rows) == 2, "Selected permit must have exactly two reviewed source rows")
        require(rows[0]["fields"] == rows[1]["fields"], "Selected source identity/date conflict")
        name, issue, issued, manufacturer = rows[0]["fields"]
        records.append(dict(licenceIdAsFiled=key, englishLabelAsFiled=name, issueDateAsFiled=issue, issueDate=issued,
                            manufacturerAsFiled=manufacturer, locators=[r["locator"] for r in rows]))
    return dict(logicalDataRows=n, selectedSourceRows=sum(len(x) for x in buckets.values()),
                selectedPermitKeys=len(records), suffixOnlyUnrelatedRowsExcluded=outside,
                unselectedRows=n-sum(len(x) for x in buckets.values())), records


def replay(original: Path):
    blob = original.read_bytes()
    require(hashlib.sha256(blob).hexdigest() == PIN, "Changed TFDA original archive fingerprint")
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        require(z.namelist() == [MEMBER], "Unexpected TFDA archive inventory")
        m = z.getinfo(MEMBER)
        require(m.date_time[:3] == (2026,11,30), "Unexpected TFDA member packaging day")
        with io.TextIOWrapper(z.open(m), encoding="utf-8-sig", newline="") as f:
            scope, rows = projection(csv.reader(f, strict=True))
    runtime = dict(publisher="Taiwan Food and Drug Administration", datasetTitle="Medical Device License Data Set",
                  datasetId="9576", jurisdiction="TW", retrievedOn="2026-12-02", archivePackagingDate="2026-11-30",
                  sourceUrl=URL, datasetUrl=METADATA, licenceUrl=LICENSE, archiveSha256=PIN, member=MEMBER,
                  attribution=ATTRIBUTION, records=rows)
    proof = dict(archiveBytes=len(blob), memberBytes=m.file_size, memberCRC32=f"{m.CRC:08x}",
                 memberPackagingTimestampUnzoned=list(m.date_time), scope=scope)
    return proof, runtime


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive", type=Path)
    a = p.parse_args()
    proof, runtime = replay(a.archive)
    require(proof == json.loads((HERE/"receipt.json").read_text()), "TFDA receipt replay differs")
    require(runtime == json.loads((HERE/"runtime.json").read_text()), "TFDA runtime replay differs")
    print(json.dumps(proof, indent=2))
