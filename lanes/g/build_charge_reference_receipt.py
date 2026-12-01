#!/usr/bin/env python3
"""Reconcile numeric charge IDs from two originally verified FDA refusal lines."""
import argparse
import csv
import datetime as dt
from hashlib import sha256
from html.parser import HTMLParser
import io
import json
import re
from urllib.request import urlopen
from urllib.error import HTTPError
from zipfile import ZipFile

BASE="https://www.accessdata.fda.gov/scripts/ImportRefusals"
ZIP_URL=BASE+"/downloads/Import_Refusal_"
GLOSSARY=BASE+"/index.cfm?action=main.violations"
MODERN="https://datadashboard.fda.gov/oii/download/ACT_SECTION_CHARGES.csv"
REF="ACT_SECTION_CHARGES.csv"
ANCHORS=[
    ("2011-2013","5fa927c5e8702772b4584495c75685081f58175697f705e49e90539a01f05638",
     "REFUSAL_ENTRY_2011_2013.csv","fda-refusal-line-ee838b169652dd678ca0","2012-07-13","3003565434","81GGN"),
    ("2024-present","3600b9473c27352272a1abb58593331681cda5f3bf6260fdd5438212e33b164a",
     "REFUSAL_ENTRY_2024-Oct2026.csv","fda-refusal-line-ca5a98fe036e92e7ea23","2026-04-21","3009022753","81GFO"),
]
LOOKUP=re.compile(r"[1-9][0-9]{0,8}\Z")
NOT_PRESENT="999999999"
CAP=30_000_000

def digest(raw): return sha256(raw).hexdigest()
def check(ok,msg):
    if not ok: raise ValueError(msg)

def fetch(url,expected=None):
    with urlopen(url,timeout=25) as r: data=r.read(CAP+1)
    check(len(data)<=CAP,"source exceeds acquisition budget")
    if expected: check(digest(data)==expected,"FDA source bytes differ from the verified receipt")
    return data

def dict_rows(z):
    b=z.read(REF)
    rows={}
    r=csv.DictReader(io.StringIO(b.decode("latin-1"),newline=""))
    check(r.fieldnames==["ASC_ID","CHRG_CODE","CHRG_STMNT_TEXT","SCTN_NAME"],"unexpected dictionary schema")
    for n,x in enumerate(r,start=1):
        i=x["ASC_ID"]
        check(LOOKUP.fullmatch(i) and i not in rows,"invalid or duplicate numeric dictionary key")
        check(x["CHRG_CODE"].endswith("-"+i),"FDA numeric suffix/id mismatch")
        rows[i]=dict(asc_id=i,data_record=n,source_code=x["CHRG_CODE"],section=x["SCTN_NAME"],
                     statement=x["CHRG_STMNT_TEXT"],label=x["CHRG_CODE"].removesuffix("-"+i))
    return b,rows

def lookup(reference,i):
    if not isinstance(i,str) or not LOOKUP.fullmatch(i): return dict(status="invalid_key",reference=None)
    if i not in reference: return dict(status="not_in_verified_dictionary",reference=None)
    return dict(status="exact_numeric_reference",reference=reference[i])

def action_row(z,spec):
    _,_,member,rid,day,fei,prod=spec
    found=[]
    with z.open(member) as f:
        r=csv.DictReader(io.TextIOWrapper(f,encoding="latin-1",newline=""))
        for n,x in enumerate(r,start=1):
            if x["MFG_FIRM_FEI_NUM"].strip()!=fei or x["PRODUCT_CODE"].strip()!=prod: continue
            d=dt.datetime.strptime(x["REFUSAL_DATE"].strip(),"%d-%b-%y").date().isoformat()
            if d!=day: continue
            key="|".join([x[k].strip() for k in ("ENTRY_NUM","RFRNC_DOC_ID","LINE_NUM","LINE_SFX_ID")]+[d])
            if "fda-refusal-line-"+digest(key.encode())[:20]!=rid: continue
            values=[v.strip() for v in x["REFUSAL_CHARGES"].split(",")]
            check(all(LOOKUP.fullmatch(v) for v in values) and len(set(values))==len(values),
                  "empty, invalid or repeated action charge ID")
            found.append(dict(trade_observation_id=rid,refusal_date=day,manufacturer_fei=fei,
                              fda_product_code=prod,official_member=member,data_record=n,
                              csv_physical_line=r.line_num,reported_asc_ids=values))
    check(len(found)==1,"known FDA observation was not unique in original archive")
    return found[0]

class Glossary(HTMLParser):
    cols=("vChrg_code","vSctn_name","vChrg_stmnt_text")
    def __init__(self): super().__init__(convert_charrefs=True); self.out=[]; self.r={}; self.c=None
    def handle_starttag(self,t,attrs):
        if t=="tr": self.r={}
        if t=="td":
            c=dict(attrs).get("class","")
            if c in self.cols: self.c=c; self.r[c]=[]
    def handle_data(self,data):
        if self.c: self.r[self.c].append(data)
    def handle_endtag(self,t):
        if t=="td": self.c=None
        if t=="tr" and set(self.r)==set(self.cols):
            self.out.append(tuple("".join(self.r[c]).strip() for c in self.cols))

def normalized(x): return " ".join(x.split())

def build(retrieval_date):
    check(dt.date.fromisoformat(retrieval_date).isoformat()==retrieval_date,"retrieval date must be ISO YYYY-MM-DD")
    sources=[]
    rows=[]
    dictionaries=[]
    for spec in ANCHORS:
        group,sha,*_=spec
        url=ZIP_URL+group+".zip"
        data=fetch(url,sha)
        with ZipFile(io.BytesIO(data)) as z:
            check(z.testzip() is None,"FDA archive CRC test failed")
            b,ref=dict_rows(z)
            zi=z.getinfo(REF)
            sources.append(dict(archive_group=group,url=url,archive_bytes=len(data),archive_sha256=sha,
                dictionary_member=REF,dictionary_bytes=len(b),dictionary_sha256=digest(b),
                dictionary_zip_member_timestamp_local_unzoned=list(zi.date_time),dictionary_rows=len(ref)))
            dictionaries.append((b,ref))
            rows.append(action_row(z,spec))
    check(dictionaries[0][0]==dictionaries[1][0],"FDA archive dictionaries differ; do not collapse vintages")
    ref=dictionaries[0][1]
    check(len(ref)==322,"FDA archive glossary scope differs")
    raw=fetch(GLOSSARY)
    gl=Glossary(); gl.feed(raw.decode("utf-8"))
    records=[]
    for i in sorted({i for r in rows for i in r["reported_asc_ids"]},key=int):
        result=lookup(ref,i)
        check(result["status"]=="exact_numeric_reference","a reported ID lacks exact source definition")
        d=result["reference"]
        target=tuple(normalized(d[k]) for k in ("label","section","statement"))
        locators=[n for n,r in enumerate(gl.out,start=1) if tuple(normalized(x) for x in r)==target]
        check(len(locators)==1,"legacy public glossary corroboration is missing or ambiguous")
        records.append(dict(asc_id=i,data_record=d["data_record"],source_code=d["source_code"],
                            label=d["label"],reference_section=d["section"],
                            statement_sha256=digest(d["statement"].encode()),
                            legacy_glossary_data_record=locators[0],
                            legacy_glossary_statement_sha256=digest(gl.out[locators[0]-1][2].encode()),
                            historical_definition_at_action_date_verified=False))
    examples={k:lookup(ref,k)["status"] for k in (
        "FRNMFGREG","FRNMFGREG-3280","03280",NOT_PRESENT)}
    collision=sorted((dict(asc_id=i,source_code=d["source_code"],section=d["section"])
                      for i,d in ref.items() if d["label"]=="FRNMFGREG"),key=lambda d:int(d["asc_id"]))
    check([x["asc_id"] for x in collision]==["3280","3741"],"expected label collision not reproduced")
    check(sum(x[0]=="FRNMFGREG" for x in gl.out)==2,"legacy glossary label collision not reproduced")
    check(lookup(ref,NOT_PRESENT)["status"]=="not_in_verified_dictionary","negative control unexpectedly present")
    try:
        modern=fetch(MODERN)
        modern_receipt=dict(status="retrieved_not_used_in_join",bytes=len(modern),sha256=digest(modern))
    except HTTPError as exc:
        modern_receipt=dict(status="http_error",http_status=exc.code,bytes=None,sha256=None)
    return dict(schema_version="0.1",retrieved_on=retrieval_date,scope="two already verified FDA refusal source lines only",
        numeric_key="ASC_ID",aliases_support_lookup=False,original_archives=sources,
        verified_observations=rows,verified_reference_mappings=records,
        legacy_public_glossary=dict(url=GLOSSARY,bytes=len(raw),sha256=digest(raw),parsed_data_records=len(gl.out),
                                   role="text and section corroboration only; numeric key not exposed"),
        modern_dashboard=dict(url=MODERN,**modern_receipt),
        negative_controls=dict(exact_lookup_statuses=examples,ambiguous_display_label_records=collision),
        provenance_limit="ZIP member timestamps do not establish when the dictionary wording became effective.",
        historical_charge_text_on_refusal_date=None,action_outcomes=None,physical_shipments=None,refusal_rate=None)

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--retrieval-date",default=dt.datetime.now(dt.timezone.utc).date().isoformat())
    args=p.parse_args()
    print(json.dumps(build(args.retrieval_date),sort_keys=True,indent=2,ensure_ascii=False))
