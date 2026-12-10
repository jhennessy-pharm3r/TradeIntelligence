"""Verify earlier Jackson Stago reports and the two conflicting rows of one project."""
import hashlib, json, re, subprocess, sys
from pathlib import Path

root,base=map(Path,sys.argv[1:])
def sha(b):return hashlib.sha256(b).hexdigest()
base_bytes=base.read_bytes()
assert sha(base_bytes)=="54bc4e3bbfc57042cc09bc8dc0efad50dce5a937c8515cef79dc2861b71f3b8d"
base_rows=json.loads(base_bytes)["awards"]
common="https://www.miamidade.gov/resources/strategic-procurement/small-business/documents/"
reports={
 "2023-07-23":(32,3,"April 1 - May 31, 2023","2023-07-23.pdf",common+"reports/boards/goods/2023-07-23.pdf","cdef6ac160d59067bc687bb30b2f9c658fc241ac83f460760c493a570f674b7a"),
 "2023-11-16":(58,3,"August 1 - September 30, 2023","2023-11-16-verified.pdf",common+"reports/boards/goods/2023-11-16.pdf","d0988057a24ef844aeb1e7c2c796cbd70a8dd7a3d306947a669885bd7c835f42"),
 "2024-01-18":(64,5,"October 1 - November 30, 2023","2024-01-18.pdf",common+"reports/boards/goods/2024-01-18.pdf","b8915d73105841c86189d61e462620d6b1adb68170aa2132135ea439fc9203d3"),
 "2024-09-19":(13,3,"June 1 - July 31, 2024","2024-09-19.pdf",common+"reports/boards/goods/2024-09-19.pdf","44f202168f1ace3832c82bc87548d00912ce7c19818696efdf2c6df3ca87fafc"),
 "2025-05-15":(26,4,"February 1 - March 31, 2025","2025-05-15.pdf",common+"2025-05-15-gs-advisory-board-full-agenda-packet.pdf","0b89d693d443fb1a3c864ec46d002a9cbf7c56c79f5caca98505692dcded9f2c"),
}
sources={}
pages={}
for key,(page,printed,period,name,url,digest) in reports.items():
 f=root/name; b=f.read_bytes(); assert sha(b)==digest
 txt=subprocess.check_output(["pdftotext","-layout",str(f),"-"],stderr=subprocess.DEVNULL).decode().split("\f")
 hits=[n for n,p in enumerate(txt,1) if re.search(r"Diagnostica\s+Stago",p,re.I)]
 assert hits==[page], (key,hits)
 raw=txt[page-1]; flat=" ".join(raw.split())
 assert all(x in flat for x in [period,"Public Health Trust / Jackson Health System","Awarded Goods and Services Contracts",f"Page {printed} of"])
 pages[key]=raw.splitlines()
 sources[key]={"url":url,"sha256":digest,"bytes":len(b),"pdfPage":page,"printedReportPage":printed,"reportPeriod":period}
fixtures=[
 ("2023-07-23","GPO-23-22822-PR","LC25607",None,None,None,22264,"1 Year","JWMC Operating Room","service",["STA Compact MAX"],None,(-1,0,1)),
 ("2023-11-16","GPO-23-21949-RJ","LC25607",None,None,None,123623,"1 Year","JSMC Laboratory","reagents",[],None,(-1,0,1)),
 ("2024-01-18","GPO-23-23962-SB","LB0891","200305732","11/13/2023","2023-11-13",17204,"5 Years","Biomedical Engineering","service",["STA Compact Max"],None,(-1,0,1)),
 ("2024-09-19","GPO-24-22981-PR","LB0891","400266744","7/1/2024","2024-07-01",80676,"1 Year","JWMC Laboratory Dept.","reagents",[],"Jackson West Medical Center",(-1,0,1)),
 ("2024-09-19","GPO-24-23064-GP","LC25607","100871003","7/31/2024","2024-07-31",176475,"1 Year","Core Lab","reagents",[],None,(-2,0,2)),
 ("2025-05-15","GPO-25-23056-PR","LB0891","102050330","02-18-25","2025-02-18",10956,"One Time","Core Lab","reagents",[],"Jackson Main Medical Center",(-1,0,1)),
]
out=[]
for key,project,parent,po,day,iso,value,term,department,kind,models,site,offsets in fixtures:
 ls=pages[key]; hs=[i for i,l in enumerate(ls) if project in l]
 assert len(hs)==1
 i=hs[0];row=ls[i]
 tokens=["Diagnostica Stago, Inc.",parent,project,term,f"${value:,}",department]
 assert all(v in row for v in tokens), (project,tokens)
 assert row.index(parent)<row.index(project)<row.index(term)<row.index(f"${value:,}")<row.index(department)
 if po:assert row.index(project)<row.index(po)<row.index(term) and row.index(f"${value:,}")<row.index(day)<row.index(department)
 else:
  page_text=" ".join(" ".join(l.split()) for l in ls)
  assert "Date Completed" not in page_text and "PO Number" not in page_text
 assert all(off==0 or not re.search(r"GPO-\d{2}-\d+",ls[i+off]) for off in offsets)
 begin=row.index(project)+len(project);end=row.index(po)-4 if po else row.index(term)
 desc=" ".join(" ".join(ls[i+off][begin:end].split()) for off in offsets)
 desc=" ".join(desc.split())
 if kind=="reagents":assert "reagent" in desc.lower(), (project,desc)
 else:assert "service" in desc.lower() and all(m in desc for m in models), (project,desc)
 if site:assert site in desc, (project,desc)
 out.append({"reportKey":key,"project":project,"sourceContract":parent,"poNumbersAsPrinted":[po] if po else [],"dateCompletedAsPrinted":day,"dateCompletedIso":iso,"contractValueUsd":value,"termAsPrinted":term,"department":department,"kind":kind,"modelNamesAsPrinted":models,"siteExplicitlyNamedInAward":site})
keys={r["project"] for r in base_rows}; related={x["project"] for x in out}&keys; assert related=={"GPO-24-23064-GP"}
assert len(base_rows)+len(out)==11 and len(keys|{o["project"] for o in out})==10
x=next(x for x in out if x["project"] in related)
y=next(y for y in base_rows if y["project"] in related)
for k in ["sourceContract","poNumbersAsPrinted","dateCompletedAsPrinted","contractValueUsd"]:assert x[k]!=y[k]
print(json.dumps({"checkedOn":"2026-12-10","publisher":"Miami-Dade County","baselineReceiptSha256":sha(base_bytes),"sources":sources,"additionalObservations":out,
 "reusedProject":{"project":x["project"],"baselineReportKey":"2024-11-21","additionalReportKey":x["reportKey"],"differentFields":["sourceContract","poNumbersAsPrinted","dateCompletedAsPrinted","contractValueUsd"],"replacementOrAdditivityProved":False},
 "reconciled":{"totalReportRows":11,"distinctProjectKeys":10,"serviceReportRows":4,"reagentReportRows":7,"duplicateProjectKeys":1,"nullDateOrPoRows":2,"newCanonicalAdmissions":0}},ensure_ascii=False,indent=2))
