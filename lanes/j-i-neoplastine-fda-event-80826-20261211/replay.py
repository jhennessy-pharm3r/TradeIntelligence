"""Recheck U.S. FDA event 80826 and its two exact enforcement records."""
import hashlib
from html import unescape
import json
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urlencode

API="https://api.fda.gov/device/enforcement.json"
PINS={
    "event":("html","https://www.accessdata.fda.gov/SCRIPTs/cdrh/cfdocs/cfres/res.cfm?event_id=80826&start_search=1","322493dc50aa4f913fffc7e47b1c620ea15482e420a25b637a084d4b8b9ae1ae"),
    "openfda-ci":("json",API+"?"+urlencode({"search":'recall_number.exact:"Z-2994-2018"',"limit":1}),"d0e1f54dc5eae0d5bf1475ccf0cfa357b42a1414448499c5e796b69bf900d138"),
    "openfda-plus":("json",API+"?"+urlencode({"search":'recall_number.exact:"Z-2993-2018"',"limit":1}),"c99d504b3a4b50465662483ba03abf5a5ed25ac5e6dd69b7f173e3cd39e10b0b"),
    "dk":("pdf","https://laegemiddelstyrelsen.dk/da/udstyr/sikkerhedsmeddelelser/2018/07/sta-neoplastine-ci-10-and-ci-plus-10/~/media/F8DBFB30DBEC471DB53C7A8D730DC22E.ashx","29b82e08ff9cfca9646f6fde85940cbc1db65670fe01eefa003bb64302a0f072"),
}
SHA_PREVIOUS="24198511a8f0a9ff4fbc58d95962d9b126e8cdd42c72ee210f0062256c9f2525"
def sha(b): return hashlib.sha256(b).hexdigest()
def text(clean): return " ".join(unescape(re.sub("<[^>]+>"," ",clean)).split())
def split_lots(row,ref,di):
    lots={}
    raw=row["code_info"]
    pattern=r"(\d{6})\s+(\d{4}-\d{2}-\d{2})\s+\(01\)"+di+r"\(11\)\d{6}\(17\)\d{6}\(10\)(\d{6})\(241\)"+ref
    for k, expiry, gs1 in re.findall(pattern,raw):
        assert k==gs1 and k not in lots
        lots[k]=expiry
    assert raw.count("(10)")==len(lots)
    return lots

def scan(root, prior_path):
    data={}
    pins={}
    for name,(ext,url,expected) in PINS.items():
        a=root/f"{name}-a.{ext}"; b=root/f"{name}-b.{ext}"
        payload=a.read_bytes()
        assert payload==b.read_bytes() and sha(payload)==expected
        data[name]=payload
        pins[name]={"sha256":expected,"bytes":len(payload),"url":url}
    prior_raw=prior_path.read_bytes(); assert sha(prior_raw)==SHA_PREVIOUS
    prior=json.loads(prior_raw)
    table=data["event"].decode("utf-8")
    assert "1 to 2 of 2 Results" in text(table)
    assert "FDA Recall Posting Date" in text(table)
    indexed={}
    for nid,htmlid in re.findall(r'(Z-299[34]-2018)\s*-\s*<a[^>]+href="\./res.cfm\?id=(16664[9]|166650)"',table):
        assert nid not in indexed
        row=re.search(r'<tr\b[^>]*>(?:(?!</tr>).)*?'+nid+r'(?:(?!</tr>).)*?</tr>',table,re.I|re.S)
        assert row and "09/07/2018" in text(row.group(0))
        indexed[nid]=htmlid
    assert indexed=={"Z-2994-2018":"166650","Z-2993-2018":"166649"}
    records={}
    publication_date={}
    for key,nid,ref,di,n,q in [
        ("openfda-ci","Z-2994-2018","00666","03607450006667",2,5),
        ("openfda-plus","Z-2993-2018","00667","03607450006674",14,24043),
    ]:
        j=json.loads(data[key]); assert j["meta"]["results"]["total"]==1 and len(j["results"])==1
        publication_date[key]=j["meta"]["last_updated"]
        r=j["results"][0]
        assert r["recall_number"]==nid and r["event_id"]=="80826" and ("REF: "+ref in r["product_description"] or "REF "+ref in r["product_description"])
        assert r["product_quantity"]==f"{q} kits" and r["distribution_pattern"]=="Nationwide"
        assert r["recall_initiation_date"]=="20180724" and r["report_date"]=="20180919"
        lots=split_lots(r,ref,di); assert len(lots)==n
        records[ref]={"record":nid,"reference":ref,"initialDate":"2018-07-24","eventIndexPostingDate":"2018-09-07","openFdaEnforcementReportDate":"2018-09-19","di":di,"quantityInCommerceKits":q,"lots":lots}
    assert publication_date=={"openfda-ci":"2026-12-02","openfda-plus":"2026-12-02"}
    assert prior["us"]["exactLotAndExpiryMatches"]==13 and prior["us"]["record"]==records["00667"]["record"]
    assert set(prior["us"]["exactLots"])|{"251231"}==set(records["00667"]["lots"])
    p2=subprocess.check_output(["pdftotext","-f","2","-l","2","-layout",str(root/"dk-a.pdf"),"-"],text=True)
    ci={}
    assert "RC-18-0040" in p2 and "(00666)" in p2
    for line in p2.splitlines():
        for m in re.finditer(r"(?<!\d)(\d{6})\s+(20\d\d-\d\d-\d\d)",line):
            if m.start()>=55:
                assert m[1] not in ci
                ci[m[1]]=m[2]
    assert len(ci)==5 and records["00666"]["lots"]=={k:ci[k] for k in ("251426","251763")}
    assert not set(records["00666"]["lots"])&set(records["00667"]["lots"])
    return {"pins":pins,"capturesUtcDate":"2026-12-11","openFdaLastUpdated":publication_date,
        "event":"80826","officialEventRowCount":2,"priorBoundedReceiptSha256":SHA_PREVIOUS,"recordsByRef":records,
        "exactWorldwidePairsByRef":{"00666":2,"00667":13},"worldwideAppendixCountForCi":5,
        "boundary":{"quantityNotSummedOrCrossAttached":True,"canadaNoticeOnlyNamesRef00667":True,"worldwideAppendixNotLocalDistribution":True,"shipmentEvidenceAdmitted":False}}

if __name__=="__main__":
    r=scan(Path(sys.argv[1]),Path(sys.argv[2]))
    if len(sys.argv)>3:assert r==json.loads(Path(sys.argv[3]).read_text())
    print(json.dumps(r,sort_keys=True,ensure_ascii=False,indent=2))
