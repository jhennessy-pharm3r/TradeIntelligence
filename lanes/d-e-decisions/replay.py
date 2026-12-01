"""Verify and reproduce the bounded FDA JPA decision metadata projection."""
import argparse
from datetime import datetime
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import zipfile

PLAN = Path(__file__).with_name("decision-receipt.json")
REQUIRED = ("KNUMBER","APPLICANT","DEVICENAME","DECISIONDATE","DECISION","PRODUCTCODE","TYPE")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def admit(rows, selected):
    decisions, seen = [], set()
    for number, row in enumerate(rows, 2):
        k = row["KNUMBER"]
        if k not in selected:
            continue
        require(k not in seen, "duplicate selected K number: " + k)
        require(all(row.get(field) and "�" not in row[field] for field in REQUIRED), "missing or unreadable selected field: " + k)
        seen.add(k)
        reviewed = selected[k]
        decision_date = datetime.strptime(row["DECISIONDATE"], "%m/%d/%Y").date().isoformat()
        require((row["APPLICANT"],row["DEVICENAME"],decision_date,row["PRODUCTCODE"]) ==
                tuple(reviewed[f] for f in ("applicant","device_name","decision_date","product_code")), "legacy/source identity disagreement: " + k)
        require(row["DECISION"] == "SESE" and row["TYPE"] in ("Traditional","Special"), "unreviewed decision value: " + k)
        decisions.append(dict(kNumber=k, applicant=row["APPLICANT"], deviceName=row["DEVICENAME"],
                              decisionDate=decision_date, decisionCode=row["DECISION"], productCode=row["PRODUCTCODE"],
                              submissionType=row["TYPE"], recordNumber=number))
    require(seen == selected.keys(), "unresolved K numbers: " + ",".join(sorted(selected.keys() - seen)))
    return sorted(decisions,key=lambda x:x["kNumber"])


def verify(original, upstream, plan):
    a,b = plan["archive"],plan["upstream"]
    require(sha(original)==plan["source"]["sha256"] and len(original)==a["bytes"], "FDA archive hash or length changed; review a new vintage")
    require(sha(upstream)==b["sha256"], "legacy artifact hash changed")
    inputs = json.loads(upstream)["direct_510k"]
    k_rows=[r for r in inputs if re.fullmatch(r"K[0-9]{6}",r["k_number"])]
    selected={r["k_number"]:r for r in k_rows if r["product_code"]==plan["cohort"]["productCode"]}
    require(len(inputs)==b["directNameRows"] and len(k_rows)-len(selected)==b["otherCodeKRows"] and
            len(inputs)-len(k_rows)==b["nonKRows"] and len(selected)==plan["cohort"]["selected"], "legacy cohort counts differ")
    with zipfile.ZipFile(io.BytesIO(original)) as z:
        require(z.namelist()==[a["member"]],"unexpected archive inventory")
        entry=z.getinfo(a["member"])
        require(f"{entry.CRC:08x}"==a["memberCrc32"] and entry.file_size==a["memberBytes"] and
                "%04d-%02d-%02d" % entry.date_time[:3] == a["memberDate"],"source member provenance mismatch")
        with io.TextIOWrapper(z.open(entry),encoding="cp1252",errors="replace",newline="") as f:
            reader=csv.DictReader(f,delimiter="|")
            require(set(REQUIRED).issubset(reader.fieldnames),"original columns do not match expected layout")
            # Consume the whole ZIP member, exercising its CRC and keeping all nonselected fields offline.
            count=0
            def counted():
                nonlocal count
                for row in reader:
                    count+=1
                    yield row
            rows=admit(counted(), selected)
        require(count==a["sourceRecords"],"unexpected source record count")
    require(rows==plan["rows"],"reviewed exact decision projection changed")
    require(plan["cohort"]["matched"]==plan["cohort"]["published"]==len(rows) and plan["cohort"]["unresolved"]==0,
            "cohort receipt does not reconcile")
    return {"sourceRecords":count,"selected":len(selected),"matched":len(rows),"unresolved":0}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--upstream",required=True,help="Local ImportDemo git checkout (read-only)")
    parser.add_argument("--archive",required=True,type=Path,help="Original FDA ZIP")
    args=parser.parse_args()
    plan=json.loads(PLAN.read_text())
    pin=plan["upstream"]
    upstream=subprocess.check_output(["git","-C",args.upstream,"show",pin["commit"]+":"+pin["path"]])
    print(json.dumps(verify(args.archive.read_bytes(), upstream, plan),indent=2))


if __name__=="__main__":
    main()
