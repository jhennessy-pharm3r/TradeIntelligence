"""Exact original FDA archive scan for additional group and historical product-line leads.
Source-only: preserve literal applicant and decision metadata; never infer current holder.
"""
import argparse, csv, datetime, importlib.util, io, json, re, unicodedata, zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("archive",ROOT/"scripts/replay-stago-public-application-gaps.py")
archive=importlib.util.module_from_spec(spec);spec.loader.exec_module(archive)
BASE=ROOT/"docs/audits/stago-full-group-portfolio-2026-12-04.json"
PIN=ROOT/"docs/audits/stago-fda-all-partition-gap-replay-2026-12-04.json"
DIRECTORY=ROOT/"src/stago-listing-directory.runtime.json"

def norm(s):
    return " ".join(re.sub(r"[^A-Z0-9]+"," ",unicodedata.normalize("NFKD",s or "").encode("ascii","ignore").decode("ascii").upper()).split())

# Distinctive names, not blanket matches on short "synapse" or all predecessors.
GROUP=("DIAGNOSTICA STAGO","DIAGNOSTICS STAGO","STAGO","STAGO BIOCARE","STAGO INSTRUMENTS","BIOCYTEX","DSRV","HEMOSONICS","TCOAG","AGRO BIO","AGROBIO","THROMBINOSCOPE","SYNAPSE RESEARCH INSTITUTE","SYNAPSE BV","SYNAPSE B V","DIAGDEV","ARTEION")
# Former name is a discovery lead, not a blanket ownership or time-range claim.
HISTORICAL=("AMERICAN BIOPRODUCTS","TRINITY BIOTECH","SIGMA DIAGNOSTICS","WELLCOME DIAGNOSTICS","MEDICAL DIAGNOSTIC TECHNOLOGIES","BIOPOOL","GRADIPORE","GRAOIPORE","MEDI TECH","MEDITECH","ORGANON TEKNIKA","WARNER LAMBERT","GENERAL DIAGNOSTICS","AKZO NOBEL","BIOMERIEUX","BIO MERIEUX","XTRANA","SHERWOOD MEDICAL","SIEMENS HEALTHCARE DIAGNOSTICS","LIFE DIAGNOSTICS","OCTAPHARMA")
MARKERS=("STAGO","ASSERACHROM","STACHROM","STACLOT","STALIATEST","LIATEST","TRINICLOT","TRINILIA","TRINICHECK","TRINICHROM","TRINICAL","DESTINY","AMAX","COAG A MATE","COAGAMATE","FIBRI PREST","PTT AUTOMATE","NEOPLASTIN","DIACROM","ACCUCLOT","HEPANORM","STA","THROMBINOSCOPE","QUANTRA")
def prefix(s,aliases):
    return next((a for a in sorted(aliases,key=len,reverse=True) if s==a or s.startswith(a+" ")),None)

def marker(s):
    return next((m for m in sorted(MARKERS,key=len,reverse=True) if (" "+m+" ") in (" "+s+" ")),None)

def classify(applicant,device,code,known_codes):
    a=norm(applicant);d=norm(device)
    g=prefix(a,GROUP)
    if g:return {"discoveryBasis":"distinctive-group-applicant-name","applicantAlias":g,"productMarker":marker(d),"knownListingCode":code in known_codes}
    h=prefix(a,HISTORICAL);m=marker(d)
    if h and m and code in known_codes:
        return {"discoveryBasis":"historical-applicant-product-marker-and-known-code","applicantAlias":h,"productMarker":m,"knownListingCode":True}
    return None

def scan(raw,partition,pin,known,codes):
    archive.require(archive.sha(raw)==pin["sha256"] and len(raw)==pin["bytes"],"FDA archive vintage differs; re-review required")
    selected=[];considered={};known_matched=0
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        name=pin["member"]["name"];archive.require(z.namelist()==[name],"member inventory mismatch")
        m=z.getinfo(name)
        archive.require(m.file_size==pin["member"]["bytes"] and f"{m.CRC:08x}"==pin["member"]["crc32"],"member fingerprint mismatch")
        with io.TextIOWrapper(z.open(m),encoding="cp1252",errors="replace",newline="") as f:
            rows=csv.DictReader(f,delimiter="|");archive.require(set(archive.FIELDS).issubset(rows.fieldnames),"unexpected schema")
            n=0
            for ordinal,row in enumerate(rows,2):
                n+=1
                k=row["KNUMBER"];a=norm(row["APPLICANT"]);d=row["DEVICENAME"];code=row["PRODUCTCODE"]
                alias=prefix(a,GROUP) or prefix(a,HISTORICAL)
                if alias:considered[alias]=considered.get(alias,0)+1
                if k in known:
                    known_matched+=1;continue
                candidate=classify(row["APPLICANT"],d,code,codes)
                if not candidate:continue
                if not archive.KEY.fullmatch(k) or not all(row.get(f) and "\ufffd" not in row[f] for f in archive.FIELDS):
                    continue
                try:date=datetime.datetime.strptime(row["DECISIONDATE"],"%m/%d/%Y").date().isoformat()
                except ValueError:continue
                selected.append({"application":k,"applicantAsFiled":row["APPLICANT"],"deviceNameAsFiled":d,"decisionDate":date,"decisionCode":row["DECISION"],"productCode":code,"submissionType":row["TYPE"],"archivePartition":partition,"logicalRecord":ordinal,**candidate,"currentHolder":"unknown","productLine":"unresolved","publicationStatus":"held"})
    archive.require(n==pin["scannedLogicalRows"],"archive row count drift")
    return selected,{"scanned":n,"knownApplicationRows":known_matched,"applicantAliasRows":considered,"candidateRows":len(selected)}

def main():
    p=argparse.ArgumentParser();p.add_argument("--output",type=Path,required=True);args=p.parse_args()
    baseline=json.loads(BASE.read_text())
    known={r["application"] for r in baseline["publicApplicationEdges"]}
    codes={r["code"] for r in json.loads(DIRECTORY.read_text())["rows"]}
    pins=json.loads(PIN.read_text())["archives"]
    archive.require(len(known)==131 and len(codes)==36 and set(pins)==set(archive.PARTITIONS),"baseline changed")
    rows=[];coverage={}
    for part in archive.PARTITIONS:
        raw=archive.fetch_archive(part)
        result,stats=scan(raw,part,pins[part],known,codes)
        rows+=result;coverage[part]=stats
        print("DISCOVERY_PARTITION",part,json.dumps(stats,separators=(",",":")),flush=True)
    keys={r["application"] for r in rows}
    duplicates={k for k in keys if sum(r["application"]==k for r in rows)>1}
    for row in rows:
        if row["application"] in duplicates:row["publicationStatus"]="duplicate-key-hold"
    summary={"originalRowsScanned":sum(s["scanned"] for s in coverage.values()),"knownApplicationRows":sum(s["knownApplicationRows"] for s in coverage.values()),"newCandidateRows":len(rows),"distinctCandidateKeys":len(keys),"distinctiveApplicantRows":sum(r["discoveryBasis"]=="distinctive-group-applicant-name" for r in rows),"historicalScopedRows":sum(r["discoveryBasis"]!="distinctive-group-applicant-name" for r in rows),"duplicateKeys":len(duplicates),"admitted":0}
    result={"schemaVersion":1,"scope":"Bounded public FDA archive discovery; all newly identified keys are held, not verified group-owned products. No private analyst identifiers or unrelated predecessor population retained.","archivePins":{k:{"url":v["url"],"sha256":v["sha256"],"member":v["member"]} for k,v in pins.items()},"coverage":coverage,"summary":summary,"rows":sorted(rows,key=lambda r:(r["application"],r["archivePartition"],r["logicalRecord"]))}
    args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(json.dumps(result,indent=2)+"\n")
    print("GROUP_DISCOVERY_SUMMARY "+json.dumps(summary,separators=(",",":")),flush=True)
    print("GROUP_DISCOVERY_RECEIPT "+json.dumps(result,separators=(",",":")),flush=True)
if __name__=="__main__":main()
