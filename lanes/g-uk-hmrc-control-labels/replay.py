"""Reconcile observed Stago CN8 strings with HMRC's exact month control member.

Usage: python replay.py ARCHIVE_DIRECTORY REPOSITORY_ROOT OUTPUT_JSON
Does not request data or interpret suppression, classification, licensing or tariffs.
"""
from collections import defaultdict,Counter
from hashlib import sha256
import json,re,sys
from pathlib import Path
from zipfile import ZipFile
src,repo,out=map(Path,sys.argv[1:4])
pins={x["year"]:x for x in json.loads(Path(__file__).with_name("pins.json").read_text())}
demands=defaultdict(set)
occurrences=Counter()
company="DIAGNOSTICA STAGO UK LTD"
historic=repo/"lanes/g-uk-stago-hmrc-trader-history"
current=repo/"lanes/g-uk-stago-hmrc-trader-evidence"
read=lambda path:json.loads(path.read_text())
seen=set()
def admit(cells, historical):
 for v in cells:
  month,role=v["month"],v["role"]
  assert re.fullmatch(r"20[0-9]{2}(0[1-9]|1[0-2])",month) and role in {"import","export"}
  assert (month,role) not in seen
  seen.add((month,role))
  codes=set()
  for row in v["exactCompanyRows"]:
   assert row["filedName" if historical else "companyName"]==company
   assert row["matchesCurrentRegisteredPostcode" if historical else "companyPostcodeMatchesRegister"]
   for code in row["codes"]:
    assert re.fullmatch("[0-9]{8}",code) and code not in codes
    codes.add(code)
    demands[month].add(code)
    occurrences[(month,code)]+=1
for year in range(2016,2025):
 for archive in read(historic/f"receipt-{year}.json").values():
  assert archive["status"]=="paired"
  admit(archive["members"],True)
for archive in read(current/"receipt.json"):
 admit(archive["months"],False)
assert len(seen)==258 and set(m for m,_ in seen)=={m for m,r in seen if r=="export"}
records=[]
archive_rows=[]
reviewed_months=[]
for key,pin in pins.items():
 raw=(src/(key+".zip")).read_bytes()
 assert len(raw)==pin["bytes"] and sha256(raw).hexdigest()==pin["sha256"],key
 with ZipFile(src/(key+".zip")) as z:
  assert len(z.namelist())==len({x.lower() for x in z.namelist()}),key
  for item in sorted(z.namelist()):
   m=re.fullmatch(r"SMKA12([0-9]{4})\.txt",item,re.I);assert m,item
   mon="20"+m[1];assert mon.startswith(key),[mon,key]
   b=z.read(item); lines=b.splitlines()
   hdr=lines[0].split(b"|")
   assert len(hdr)==30 and hdr[-2:]==[mon[:4].encode(),mon[4:].encode()],item
   assert lines[-1].startswith(b"999999999|"),item
   assert mon not in reviewed_months,mon
   reviewed_months.append(mon)
   matched=defaultdict(list); targets={s.encode():s for s in demands.get(mon,())}
   for number,line in enumerate(lines[1:-1],2):
    fields=line.split(b"|");token=fields[0]
    assert len(fields)==27 and re.fullmatch(b"[0-9]{9}",token),(item,number,[len(fields),token])
    code=targets.get(token[:8])
    if code is not None:
     matched[code].append((number,fields))
   for code in sorted(demands.get(mon,())):
    hits=matched.get(code,[])
    status="unavailable"
    row={"month":mon,"code":code,"appearances":occurrences[(mon,code)],"sourceKey":key,"member":item}
    if len(hits)==1 and hits[0][1][0]==code.encode()+b"0":
     number,fields=hits[0]
     label=fields[26].decode("cp1252",errors="strict").strip()
     assert label and not any(ord(c)<32 or ord(c)==127 for c in label)
     row.update(row=number,sourceKeyNine=fields[0].decode("ascii"),label=label,field=27)
     status="matched"
    elif hits:
     row.update(candidateRows=[x[0] for x in hits])
     status="ambiguous"
    row["status"]=status
    records.append(row)
   archive_rows.append({"sourceKey":key,"month":mon,"member":item,"sha256":sha256(b).hexdigest(),"dataRows":len(lines)-2})
assert len(reviewed_months)==129 and set(demands)<=set(reviewed_months)
assert len(records)==len(occurrences)
metrics={"matched":sum(r["status"]=="matched" for r in records),"ambiguous":sum(r["status"]=="ambiguous" for r in records),"unavailable":sum(r["status"]=="unavailable" for r in records),"listingAppearances":sum(occurrences.values()),"codeMonths":len(occurrences),"distinctCodes":len({code for (_,code) in occurrences}),"controlFiles":len(archive_rows),"archives":len(pins),"matchedListingAppearances":sum(r["appearances"] for r in records if r["status"]=="matched"),"scannedRows":sum(r["dataRows"] for r in archive_rows)}
labels={}
for row in records:
 if row["status"]!="matched":continue
 label=row.pop("label")
 key=sha256(label.encode("utf8")).hexdigest()[:20]
 assert key not in labels or labels[key]==label
 labels[key]=label
 row["labelKey"]=key
metrics["distinctLabelStrings"]=len(labels)
out.write_text(json.dumps({"metrics":metrics,"labels":dict(sorted(labels.items())),
 "records":sorted(records,key=lambda r:(r["month"],r["code"])),
 "controlMembers":sorted(archive_rows,key=lambda r:r["month"])},ensure_ascii=False,separators=(",",":"))+"\n")
print(json.dumps(metrics))
for r in records:
 if r["status"]!="matched":print({k:v for k,v in r.items() if k!="label"})
