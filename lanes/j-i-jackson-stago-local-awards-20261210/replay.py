"""Replay five exact award rows from the original Miami-Dade PDF packets."""
import hashlib, json, re, subprocess, sys
from pathlib import Path

root=Path(sys.argv[1])
pdfs={
 2024:(13,4,"https://www.miamidade.gov/resources/strategic-procurement/small-business/documents/reports/boards/goods/2024-11-21.pdf","0c554a878dce31dcdfb0bc218b9f93b77df62b412ddbb413c03ff53130fbc069"),
 2025:(21,5,"https://www.miamidade.gov/resources/small-business-development/documents/2025-09-18-gs-advisory-board-full-agenda-packet.pdf","b2655d21a4c0f8b9eb5d1d5fcbfd539194a77bc1a3cb03dd61b64d58291ad1fa"),
}
sources,text={},{}
for year,(p,printed,url,sha) in pdfs.items():
 f=root/(str(year)+".pdf")
 data=f.read_bytes(); assert hashlib.sha256(data).hexdigest()==sha
 lines=subprocess.check_output(["pdftotext","-f",str(p),"-l",str(p),"-layout",str(f),"-"]).decode().splitlines()
 page=" ".join(" ".join(l.split()) for l in lines)
 assert "Public Health Trust / Jackson Health System" in page and "Awarded Goods and Services Contracts" in page
 assert f"Page {printed} of" in page
 headings=next(i for i,x in enumerate(lines) if "Contract Value" in x)
 span=" ".join(lines[headings:headings+3])
 assert all(w in span for w in ["Project","Value","Completed","Department","PO"])
 sources[str(year)]={"url":url,"sha256":sha,"bytes":len(data),"pdfPage":p,"printedReportPage":printed}
 text[year]=lines
fixtures=[
 (2024,"GPO-24-22997-PR","LB0891",["100883424"],12241,"8/13/2024","2024-08-13","1 Year","Core Lab","reagents",[],"Jackson Main Medical Center"),
 (2024,"GPO-24-23064-GP","LB0891",["100780103"],303168,"8/26/2024","2024-08-26","1 Year","Core Lab","reagents",[],None),
 (2024,"GPO-24-24674-KYD","LB0891",["100933606","300422334"],43284,"9/17/2024","2024-09-17","1 Year","Biomedical Engineering","service",["STAR MAX","STA Compact Max"],None),
 (2024,"GPO-24-24678-KYD","LB0891",["400299863"],17204,"9/25/2024","2024-09-25","1 Year","Biomedical Engineering","service",["STAR MAX"],None),
 (2025,"GPO-25-23091-PR","PC-LAB31",["103388790"],212776,"06-03-25","2025-06-03","One Time","Core Lab","reagents",[],"Jackson Main Medical Center"),
]
result=[]
for y,project,parent,po,usd,raw_date,iso,term,dept,kind,models,site in fixtures:
 ls=text[y]
 found=[i for i,x in enumerate(ls) if project in x];assert len(found)==1
 i=found[0]; row=ls[i]; porow=ls[i-1] if len(po)>1 else row
 assert all(x in row for x in ["Diagnostica Stago, Inc.",parent,f"${usd:,}",raw_date,term,dept])
 assert po[0] in porow
 positions=[row.index(project),row.index(parent),porow.index(po[0]),row.index(f"${usd:,}"),row.index(raw_date),row.index(dept)]
 assert positions[1]<positions[0]<positions[2]<positions[3]<positions[4]<positions[5]
 if len(po)>1:
  assert po[1] in ls[i+1][positions[2]-4:positions[3]] and "GPO-" not in ls[i+1]
 offsets={"GPO-24-22997-PR":(-1,1),"GPO-24-23064-GP":(-2,0,2),"GPO-24-24674-KYD":(-1,1),"GPO-24-24678-KYD":(0,),"GPO-25-23091-PR":(-1,1)}[project]
 assert all(not off or "GPO-" not in ls[i+off] for off in offsets)
 desc=" ".join(" ".join(ls[i+off][positions[0]+len(project):positions[2]-4].split()) for off in offsets)
 assert all(m in desc for m in models)
 if site: assert site in desc
 if kind=="reagents": assert "reagent" in desc.lower()
 else: assert "service agreement" in desc.lower()
 result.append({"sourceYear":y,"project":project,"sourceContract":parent,"poNumbersAsPrinted":po,"contractValueUsd":usd,"dateCompletedAsPrinted":raw_date,"dateCompletedIso":iso,"termAsPrinted":term,"department":dept,"kind":kind,"modelNamesAsPrinted":models,"siteExplicitlyNamedInAward":site})
assert len({r["project"] for r in result})==5
assert [sum(r["kind"]==k for r in result) for k in ["service","reagents"]]==[2,3]
print(json.dumps({"sourcePublisher":"Miami-Dade County","buyer":"Public Health Trust / Jackson Health System","vendorAsPrinted":"Diagnostica Stago, Inc.","checkedOn":"2026-12-10","sources":sources,"awards":result,
 "limits":{"countUnit":"one award report row per distinct project number","dateField":"Date Completed","amountField":"Contract Value","confirmedInstrumentCount":None,"confirmedPayment":None,"confirmedDelivery":None,"confirmedCurrentOperation":None,"newCanonicalAdmissions":0}},ensure_ascii=False,indent=2))
