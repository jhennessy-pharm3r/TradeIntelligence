"""Bounded original public FDA 510(k) archive replay for exact public reference gaps.
No analyst data or raw FDA archive is emitted. New source metadata is held for review.
"""
import argparse
import csv
import datetime as dt
import hashlib
import io
import json
from pathlib import Path
import re
import urllib.request
import urllib.parse
import zipfile

ROOT = Path(__file__).resolve().parents[1]
AUDIT = ROOT / "docs/audits/stago-full-group-portfolio-2026-12-04.json"
HTML = ROOT / "docs/audits/stago-portfolio-fda-html-2026-12-04.json"
DIRECTORY = ROOT / "src/stago-listing-directory.runtime.json"
BASE_URL = "https://www.accessdata.fda.gov/premarket/ftparea/"
PARTITIONS = ("pmn7680","pmn8185","pmn8690","pmn9195","pmn96cur")
URL = BASE_URL + "pmn96cur.zip"
PIN = "3c2819d5eb34fab0ac349e9816e4dcbc6f1a4b2533aae5d30c484bf358749db7"
MAX_ZIP = 32 * 1024 * 1024
MAX_MEMBER = 128 * 1024 * 1024
FIELDS = ("KNUMBER","APPLICANT","DEVICENAME","DECISIONDATE","DECISION","PRODUCTCODE","TYPE")
KEY = re.compile(r"K[0-9]{6}")
CODE = re.compile(r"[A-Z0-9]{3}")

def require(ok, message):
    if not ok:
        raise ValueError(message)

def sha(data):
    return hashlib.sha256(data).hexdigest()

class SamePublisherRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        u = urllib.parse.urlsplit(newurl)
        require(u.scheme == "https" and u.hostname == "www.accessdata.fda.gov" and not u.username and not u.password and u.port in (None,443), "redirect outside FDA host")
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def fetch_archive(partition='pmn96cur'):
    require(partition in PARTITIONS, 'unknown FDA archive partition')
    url = BASE_URL + partition + '.zip'
    opener = urllib.request.build_opener(SamePublisherRedirect())
    req = urllib.request.Request(url, headers={"User-Agent":"Pharm3r TradeIntelligence public source replay/1.0","Accept":"application/zip,application/octet-stream"})
    with opener.open(req, timeout=45) as res:
        require(res.getcode() == 200, "unexpected FDA status")
        raw = res.read(MAX_ZIP + 1)
    require(0 < len(raw) <= MAX_ZIP and raw.startswith(b"PK"), "not bounded FDA ZIP")
    return raw

def gap_cohort(audit):
    edges = audit["publicApplicationEdges"]
    require(len(edges)==131 and len({r["application"] for r in edges})==131, "public baseline changed")
    cohort = {r["application"]:r for r in edges if not r["decisions"]}
    require(len(cohort)==96 and all(KEY.fullmatch(k) for k in cohort), "public gap cohort changed")
    for k,r in cohort.items():
        require(set(r)=={"application","decisions","listingOrdinals","udiOrdinals"} and (r["listingOrdinals"] or r["udiOrdinals"]), "unscoped or nonpublic reference")
        for n in r["listingOrdinals"] + r["udiOrdinals"]:
            require(type(n) is int and n>0, "invalid ordinal")
    return cohort

def replay(raw, cohort, html, directory, *, expected_member="pmn96cur.txt"):
    require(0<len(raw)<=MAX_ZIP, "ZIP too large")
    require(all(KEY.fullmatch(k) for k in cohort), "unrecognized public gap")
    listing = {}
    for row in directory:
        if row.get("application") in cohort:
            listing.setdefault(row["application"],[]).append({"id":row["id"],"fei":row["fei"],"establishment":row["establishment"],"label":row["label"],"productCode":row["code"]})
    rows = {}
    count = 0
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        names=z.namelist()
        require(len(names)==1 and names[0].casefold()==expected_member.casefold(), "unexpected ZIP inventory")
        m = z.getinfo(names[0])
        require(0<m.file_size<=MAX_MEMBER, "archive member too large")
        with io.TextIOWrapper(z.open(m),encoding="cp1252",errors="replace",newline="") as f:
            reader=csv.DictReader(f,delimiter="|")
            require(reader.fieldnames and len(reader.fieldnames)==len(set(reader.fieldnames)) and set(FIELDS).issubset(reader.fieldnames), "unexpected FDA archive columns")
            for ordinal, row in enumerate(reader,2):
                count+=1
                k=row["KNUMBER"]
                if k not in cohort:
                    continue
                # One record per key required; preserve all duplicate locations but not their raw fields.
                entries=rows.setdefault(k,[])
                item={"recordNumber":ordinal}
                try:
                    require(None not in row and all(row.get(field) and "\ufffd" not in row[field] for field in FIELDS), "missing or unreadable field")
                    date=dt.datetime.strptime(row["DECISIONDATE"],"%m/%d/%Y").date().isoformat()
                    require(CODE.fullmatch(row["PRODUCTCODE"]), "invalid product code")
                    item.update(application=k,applicant=row["APPLICANT"],deviceName=row["DEVICENAME"],decisionDate=date,decisionCode=row["DECISION"],productCode=row["PRODUCTCODE"],submissionType=row["TYPE"])
                except (ValueError,TypeError):
                    item["error"]="malformed-selected-row"
                entries.append(item)
        member={"name":m.filename,"bytes":m.file_size,"crc32":f"{m.CRC:08x}","packagedOn":"%04d-%02d-%02d"%m.date_time[:3]}
    previous=sha(raw)==PIN
    if previous:
        require(len(raw)==6967539 and member["bytes"]==20769872 and member["crc32"]=="eca16ee2" and member["packagedOn"]=="2026-11-30" and count==101425, "prior archive provenance mismatch")
    witnesses={r["application"]:r for r in html}
    result=[]
    for k,edge in sorted(cohort.items()):
        candidates=rows.get(k,[])
        out={"application":k,"listingOrdinals":edge["listingOrdinals"],"udiOrdinals":edge["udiOrdinals"],"directoryReferences":listing.get(k,[]),"archiveRecordNumbers":[x["recordNumber"] for x in candidates],"currentHolder":"unknown","exactProductIdentity":"unresolved","publicationStatus":"held"}
        if not candidates:
            out["status"]="not-found-in-this-archive"
        elif len(candidates)!=1:
            out["status"]="duplicate-key-conflict"
        elif "error" in candidates[0]:
            out["status"]="malformed-selected-row"
        else:
            record=candidates[0]
            out["decision"]=record
            out["status"]="original-archive-matched"
            out["applicantComparison"]="literal-match-in-referenced-establishment" if any(record["applicant"].strip().casefold()==x["establishment"].strip().casefold() for x in out["directoryReferences"]) else "different-or-unmatched-literal-names-not-ownership"
            out["primaryCodeComparison"]="matches-at-least-one-listed-code" if any(record["productCode"]==x["productCode"] for x in out["directoryReferences"]) else "different-or-unavailable-listed-code-not-conflict-adjudication"
            if k in witnesses:
                witness=witnesses[k]
                fields=("applicant","deviceName","decisionDate","decisionCode","productCode","submissionType")
                out["htmlDifferences"]=[f for f in fields if record[f].strip().casefold()!=witness[f].strip().casefold()]
                out["htmlStatus"]="fields-match" if not out["htmlDifferences"] else "field-discrepancy-review"
        result.append(out)
    dispositions={s:sum(r["status"]==s for r in result) for s in sorted({r["status"] for r in result})}
    return {"schemaVersion":1,"scope":"Exact public application-reference gaps only. All rows held pending independent source and identity review; no current ownership, commercial variant or product count. No raw archive or private analyst keys.",
            "archive":{"url":BASE_URL+expected_member.rsplit(".",1)[0].lower()+".zip","sha256":sha(raw),"bytes":len(raw),"priorPinMatched":previous,"member":member,"scannedLogicalRows":count},
            "coverage":{"discovered":len(cohort),"reviewed":len(result),"archiveMatched":dispositions.get("original-archive-matched",0),"dispositions":dispositions,"integrated":0},
            "rows":result}

def combine(partition_receipts, cohort):
    require(len(partition_receipts)==len(PARTITIONS), "incomplete official archive partition inventory")
    archives = {}
    occurrences = {k:[] for k in cohort}
    for partition, receipt in zip(PARTITIONS,partition_receipts):
        archive=receipt["archive"]
        require(archive["url"]==BASE_URL+partition+".zip", "partition URL mismatch")
        archives[partition]=archive
        require({r["application"] for r in receipt["rows"]}==set(cohort), "partition cohort mismatch")
        for row in receipt["rows"]:
            if row["status"]!="not-found-in-this-archive":
                occurrences[row["application"]].append((partition,row))
    output=[]
    for k,edge in sorted(cohort.items()):
        matches=occurrences[k]
        if len(matches)==1:
            partition,row=matches[0]
            output.append({**row,"archivePartition":partition})
        else:
            output.append({"application":k,"listingOrdinals":edge["listingOrdinals"],"udiOrdinals":edge["udiOrdinals"],
                "archiveOccurrences":[{"partition":part,"recordNumbers":row["archiveRecordNumbers"],"status":row["status"]} for part,row in matches],
                "status":"cross-partition-conflict" if matches else "not-found-in-all-reviewed-archives","currentHolder":"unknown","exactProductIdentity":"unresolved","publicationStatus":"held"})
    counts={s:sum(r["status"]==s for r in output) for s in sorted({r["status"] for r in output})}
    return {"schemaVersion":2,"scope":"All five official 1976-current releasable 510(k) partitions, scoped to 96 public application-reference gap keys. Original decision metadata held for independent review; not current ownership, product equivalence, marketing status or product count.",
            "archives":archives,"coverage":{"discovered":len(cohort),"reviewed":len(output),"archiveMatched":counts.get("original-archive-matched",0),"scannedLogicalRows":sum(a["scannedLogicalRows"] for a in archives.values()),"dispositions":counts,"integrated":0},
            "rows":output}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--archive",type=Path,help="Local current official ZIP; omit for bounded FDA download")
    p.add_argument("--all-partitions",action="store_true",help="Capture all five official FDA partitions")
    p.add_argument("--output",type=Path,required=True)
    args=p.parse_args()
    cohort=gap_cohort(json.loads(AUDIT.read_text()))
    html=json.loads(HTML.read_text())["complete"]
    directory=json.loads(DIRECTORY.read_text())["rows"]
    require(not(args.archive and args.all_partitions),"single local archive cannot represent all partitions")
    partitions=PARTITIONS if args.all_partitions else ("pmn96cur",)
    captures=[]
    for partition in partitions:
        raw=args.archive.read_bytes() if args.archive else fetch_archive(partition)
        receipt=replay(raw,cohort,html,directory,expected_member=partition+".txt")
        if not args.archive and not receipt["archive"]["priorPinMatched"]:
            second=fetch_archive(partition)
            require(sha(second)==receipt["archive"]["sha256"], "archive capture changed on repeat")
            receipt["archive"]["repeatCaptureSha256"]=sha(second)
        receipt["archive"]["capturedUtc"]=dt.datetime.now(dt.timezone.utc).isoformat()
        captures.append(receipt)
    receipt=combine(captures,cohort) if args.all_partitions else captures[0]
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(receipt,indent=2)+"\n")
    print(json.dumps({"archives":receipt.get("archives") or receipt["archive"],"coverage":receipt["coverage"]},indent=2))

if __name__=="__main__":
    main()
