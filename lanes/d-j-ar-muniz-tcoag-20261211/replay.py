"""Replay four scoped Buenos Aires gazette acts from pinned files."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

BASE="https://documentosboletinoficial.buenosaires.gob.ar/publico/"
CASES=[
 ("2020","20200713.pdf",105,107,"147/HIFJM/20","6 de julio de 2020","13/07/2020","423-0602-LPU20","2020-76-GCABA-HIFJM","10.320.177,60",18,2,"13f1bd214ad63e97ff7cc4f74487613bd62cfc4188562dd3489280e43493bb70"),
 ("2021","ck_PE-DIS-MSGC-MSGC-HIFJM-218-21-6264.pdf",1,3,"218/HIFJM/21","15 de noviembre de 2021","25/11/2021","423-1153-LPU21","DISFC-2021-82-GCABA-HIFJM","17.298.680,00",19,2,"b55c8f7bee7a917240b053d062570f1cefef0e07cd1237638c7f730f5c05ad57"),
 ("2024","20240103.pdf",250,252,"247/HIFJM/23","27 de diciembre de 2023","03/01/2024","423-1966-LPU23","DISFC-2023-225-GCABA-HIFJM","94.192.260,00",11,1,"638702b77bb55166361d9818e6c623d7298e547e2d94dfdf8619d10bd957d7ae"),
 ("full","20250327.pdf",391,394,"50/HIFJM/25","17 de marzo de 2025","27/03/2025","423-0014-LPU25","DI-2025-21-GCABA-HIFJM","203.525.348,00",17,1,"94da0d31ee77b08e2aeb11cdcb24170dc15a8282d49527a5afa83fb5f7d01664")
]
def pdf_text(path,start,end):
    return subprocess.check_output(["pdftotext","-f",str(start),"-l",str(end),"-layout",str(path),"-"],text=True)

def amount_minor(decimal):
    intpart,cents=decimal.replace(".","").replace(" ","").split(",")
    return 100*int(intpart)+int(cents)

def parse_notice(text):
    target=text.split("Adjudicación - Licitación Pública N° 423-0014-LPU25",1)[1]
    target=re.split(r"(?m)^\s*Inicia:",target,maxsplit=1)[0]
    assert "EX-2025-00597975-GCABA-HIFJM" in target
    assert "DISFC-2024-50-GCABA-HIFJM" in target
    assert re.search(r"Medica Tec S\.R\.L\.",target,re.I)
    pat=r"Renglón\s*:?\s*(\d+):\s*([0-9.]+)DET\..*?Precio\s+unitario\s*\$\s*([0-9.]+,\d{2}).*?Precio\s+total\s*\$\s*([0-9.]+,\d{2})"
    pairs=[(int(number),int(quantity.replace(".","")),amount_minor(unit),amount_minor(total)) for number,quantity,unit,total in re.findall(pat,target,re.S|re.I)]
    assert [row[0] for row in pairs]==list(range(1,18)),pairs
    return pairs

def parse_table(text):
    first=re.search(r"(?m)^\s*([0-9.]+)\s+DETERMINACIONES\s+\$\s*([0-9.]+,\d{2})\s+\$\s*([0-9.]+,\d{2})\s*\n\s*1\s*$",text,re.I)
    assert first
    rows=[(1,int(first[1].replace(".","")),amount_minor(first[2]),amount_minor(first[3]))]
    for row in text.splitlines():
        m=re.search(r"^\s*(\d+)\s+([0-9.]+)\s+DETERMINACIONES\s+\$\s*([0-9.]+,\d{2})\s+\$\s*([0-9.]+,\d{2})\s*$",row,re.I)
        if m: rows.append((int(m[1]),int(m[2].replace(".","")),amount_minor(m[3]),amount_minor(m[4])))
    assert [x[0] for x in rows]==list(range(1,18)),rows
    return rows

def original(root, spec):
    key,path,start,end,act,decision,published,tender,loan,amount,n,models,digest=spec
    pa,pb=(root/f"{key}-{p}.pdf" for p in ("a","b"))
    a=pa.read_bytes()
    assert (a==pb.read_bytes() and a.startswith(b"%PDF-") and a.strip().endswith(b"%%EOF") and hashlib.sha256(a).hexdigest()==digest),key
    s=" ".join(pdf_text(pa,start,end).split())
    assert s.count(act)==1 and published in s,key
    scope=re.split(r"DISPOSICIÓN CONJUNTA",s.split(act,1)[1],maxsplit=1)[0]
    for anchor in (decision,tender,loan,"MEDICA TEC S.R.L.","préstamo","ANMAT","TCOAG DEUTSCHLAND"):
        assert anchor.casefold() in scope.casefold(),(key,anchor)
    assert re.search(r"PM[ -]*118-59",scope,re.I) and "destiny max analyzer" in scope.casefold(),key
    assert bool(re.search(r"KC4\s+DELTA",scope,re.I))==(models==2),key
    art=re.search(r"Art\.\s*2[°º]\s*-?(.*?)(?:Art\.\s*3[°º]|$)",scope,re.I)[1]
    award=re.search(r"\(RENGLONES\s*N[°º]\.?\s*([0-9, y]+)\)",art,re.I)
    assert award,key
    numbers=re.findall(r"\d+",award[1])
    assert len(numbers)==len(set(numbers))==n and amount in re.sub(r"(?<=\.)\s+(?=\d)", "",art),key
    assert not re.search(r"\b(?:serial|serie)\s*(?:n[uú]m|n[°º]|:)",scope,re.I),key
    return {"act":act,"awardDecision":decision,"gazettePublication":published,"scopePages":[start,end],"tender":tender,
        "quotedLoanAct":loan,"ARSReagentsAwardAsPrinted":amount,"awardLineNumbers":[int(x) for x in numbers],
        "modelsAsNamed":["DESTINY MAX ANALYZER"]+(["KC4 DELTA"] if models==2 else []),
        "filedRegistration":"PM-118-59","supplierAsNamed":"MEDICA TEC S.R.L.","manufacturerAsNamed":"TCOAG DEUTSCHLAND",
        "url":BASE+path,"bytes":len(a),"sha256":digest}

def scan(root):
    items=[original(root,x) for x in CASES]
    assert len({x["tender"] for x in items})==4
    path=root/"full-a.pdf"
    notice=parse_notice(pdf_text(path,672,673))
    table=parse_table(pdf_text(path,393,393))
    assert sum(t for _,_,_,t in table)==amount_minor(items[-1]["ARSReagentsAwardAsPrinted"])
    differing=[i for (i,q,u,t),(_,r,v,w) in zip(table,notice) if (q,u,t)!=(r,v,w)]
    assert not differing,differing
    assert all(q*u==t for _,q,u,t in table)
    return {"cases":items,"2025SameGazetteSummary":{
        "pages":[672,673],"tender":items[-1]["tender"],"differingQuantityOrPriceLineNumbers":differing,
        "comparedQuantityAndPriceLines":len(table),"summaryAuthorizationAsPrinted":"DISFC-2024-50-GCABA-HIFJM",
        "awardActYear":2025,"notASecondAward":True},
        "serialFound":False,"paymentDeliveryImportOrDevicePurchaseInferred":False,"registrationCheckedIndependently":False}

if __name__=="__main__":
    print(json.dumps(scan(Path(sys.argv[1])),ensure_ascii=False,indent=2,sort_keys=True))
