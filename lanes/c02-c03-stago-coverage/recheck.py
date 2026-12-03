#!/usr/bin/env python3
"""Bounded original FDA coverage audit. Raw archives are temporary; only safe
aggregate receipts and business registry identifiers are retained."""
import argparse
import collections
import csv
import datetime as dt
import hashlib
import io
import json
import pathlib
import re
import tempfile
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import zipfile

ROOT=pathlib.Path(__file__).resolve().parents[2]
BASE=ROOT/"docs/audits/data-consolidation-baseline-2026-12-03.json"
FDA="https://www.accessdata.fda.gov/premarket/ftparea/"
SHIP="https://datadashboard.fda.gov/content/sdata/"
BASELINE=json.loads(BASE.read_text(encoding="utf-8"))
KNOWN={x["fei"] for x in BASELINE["history"]["exactFeis"]}
CANDIDATES={x["fei"] for x in BASELINE["history"]["candidateFeis"]}
ROSTER=BASELINE["corporate"]["rosterLeadIds"]
assert len(KNOWN)==10 and len(CANDIDATES)==30 and not KNOWN&CANDIDATES and len(ROSTER)==41
ALIASES=[
 ("DIAGNOSTICA STAGO","issuer"),("LABORATOIRE STAGO","issuer historical"),
 ("STAGO","issuer name lead"),("TCOAG","issuer"),("T COAG","issuer spelling lead"),
 ("DSRV","issuer"),("HEMOSONICS","issuer"),("HEMO SONICS","issuer spelling lead"),
 ("BIOCYTEX","issuer"),("AGRO BIO","issuer"),("THROMBINOSCOPE","issuer"),
 ("SYNAPSE RESEARCH INSTITUTE","issuer"),("SYNAPSE","ambiguous issuer brand"),
 ("STAGO BIOCARE","issuer"),("ARTEION","roster lead"),("DIAGDEV","roster lead"),
 ("LIFE DIAGNOSTICS","2009 predecessor business lead"),("OCTAPHARMA","2009 scoped diagnostic business lead"),
 ("TRINITY BIOTECH","2010 scoped coagulation business lead"),("ALBIO","2017 predecessor lead"),
 ("MEDISERV","2020 predecessor lead"),("MEDI SERV","2020 spelling lead"),
 ("BEIJING STAGO","roster lead"),("STHEMO","brand lead"),("STHEME","brand lead"),
 ("QUALIRIS","brand lead"),
]
def norm(s):
    s=unicodedata.normalize("NFKD",str(s or ""))
    return " ".join(re.findall(r"[A-Z0-9]+","".join(c for c in s if not unicodedata.combining(c)).upper()))
ALIASES=sorted({(norm(n),tag) for n,tag in ALIASES+[(x["reportedName"],"roster lead "+x["rosterId"]) for x in ROSTER] if norm(n)})
def aliases(value):
    n=norm(value)
    return sorted({a for a,_ in ALIASES if n==a or n.startswith(a+" ")})
def fei(value):
    v=str(value or "").strip()
    return v if re.fullmatch(r"[0-9]{1,15}",v) else ""
def field(value):
    return re.sub(r"[^a-z0-9]","",str(value or "").lower())
def utc():
    return dt.datetime.now(dt.timezone.utc).isoformat()
def digest(b):
    return hashlib.sha256(b).hexdigest()
def file_id(value,proprietary=False):
    m=re.fullmatch(r"([1-9][0-9]*)(?:\.0)?" if proprietary else r"([1-9][0-9]*)",str(value or "").strip())
    return m.group(1) if m else None
def safe_id(v):
    s=str(v or "").strip()
    return s if re.fullmatch(r"[A-Za-z0-9 ._/-]{1,100}",s) else None
def failure(url,e):
    return {"url":url,"state":"unavailable_or_validation_failed","httpStatus":getattr(e,"code",None),"errorType":type(e).__name__,"message":str(e)[:220],"observedCount":None}
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None
OPENER=urllib.request.build_opener(NoRedirect())
def download(url,path,max_bytes,max_seconds=150):
    # Ordinary single publisher request only; no alternate hosts, retries on
    # access denial, auth, range tricks, or protective-control workarounds.
    u=urllib.parse.urlsplit(url)
    if u.scheme!="https" or u.hostname not in {"www.accessdata.fda.gov","datadashboard.fda.gov"}: raise ValueError("Source not allowlisted")
    req=urllib.request.Request(url,headers={"User-Agent":"Pharm3r public source coverage audit","Accept-Encoding":"identity"})
    h=hashlib.sha256()
    start=time.monotonic()
    size=0
    with OPENER.open(req,timeout=30) as r,path.open("wb") as out:
        if r.status!=200 or r.geturl()!=url: raise ValueError("Unexpected source response")
        length=r.headers.get("Content-Length")
        if length and int(length)>max_bytes: raise ValueError("Declared file exceeds audit byte limit")
        for block in iter(lambda:r.read(1024*1024),b""):
            size+=len(block)
            if size>max_bytes or time.monotonic()-start>max_seconds: raise ValueError("Acquisition exceeded bounded audit budget")
            h.update(block);out.write(block)
        if length and size!=int(length): raise ValueError("Source length mismatch")
        return {"url":url,"retrievedAt":utc(),"httpStatus":r.status,"bytes":size,"sha256":h.hexdigest(),"lastModified":r.headers.get("Last-Modified")}
def rows_zip(path,required,select):
    """Read every member through its CRC; project only allowed business fields."""
    members=[]; found=0
    with zipfile.ZipFile(path) as z:
        infos=[m for m in z.infolist() if not m.is_dir()]
        if len({m.filename for m in infos})!=len(infos): raise ValueError("Duplicate ZIP member names")
        if sum(m.file_size for m in infos)>2*1024**3: raise ValueError("Uncompressed registry limit")
        for m in infos:
            if not m.filename.lower().endswith((".txt",".csv",".psv")):
                with z.open(m) as f:
                    for _ in iter(lambda:f.read(1024*1024),b""):pass
                continue
            with z.open(m) as f:
                raw=f.read()
            # Prior independently replayed FDA weekly archives use cp1252.
            # Preserve strict decoding; record the selected codec in the receipt.
            try:
                txt=raw.decode("utf-8-sig",errors="strict"); encoding="utf-8-sig"
            except UnicodeDecodeError:
                txt=raw.decode("cp1252",errors="strict"); encoding="cp1252"
            first=txt.splitlines()[0]
            delimiter=max(("|",",","\t"),key=first.count)
            rd=csv.reader(io.StringIO(txt,newline=""),delimiter=delimiter)
            cols=[field(c) for c in next(rd)]
            if len(cols)!=len(set(cols)) or not set(required)<=set(cols): raise ValueError("Unexpected registry header "+str(cols))
            count=0
            aligned=collections.Counter()
            held=[]
            for i,row in enumerate(rd,2):
                if not row or not any(row):
                    aligned["blank"]+=1
                    continue
                count+=1
                if len(row)>len(cols) and not any(row[len(cols):]):
                    aligned["extraEmptyFields"]+=1
                    row=row[:len(cols)]
                elif len(row)<len(cols) and all(cols.index(k)<len(row) for k in required):
                    aligned["missingOptionalTrailingFields"]+=1
                    row=row+[""]*(len(cols)-len(row))
                if len(row)!=len(cols):
                    aligned["quarantined"]+=1
                    held.append({"row":i,"fields":len(row),"expectedFields":len(cols)})
                    continue
                select(dict(zip(cols,row)),m.filename,i)
                aligned["screened"]+=1
            if count!=aligned["screened"]+aligned["quarantined"]:raise ValueError("Registry source row accounting mismatch")
            members.append({"member":m.filename,"rows":count,"sha256":digest(raw),"crc32":f"{m.CRC:08x}","bytes":len(raw),"columns":cols,"encoding":encoding,"packagingDate":list(m.date_time[:3]),"rowShapeCounts":dict(aligned),"quarantinedRowLocators":held})
            found+=1
        if not found: raise ValueError("No expected table members")
    return members
def registry(temp):
    p=temp/"registry.zip";url=FDA+"Registration.zip"
    out={"state":"unavailable_or_validation_failed","scope":"Current weekly device registration/listing snapshot, not proof of historical ownership, physical site, shipment or product identity.","knownFeis":sorted(KNOWN),"candidateFeis":sorted(CANDIDATES),"rosterLeadCount":len(ROSTER),"aliasRules":[{"name":a,"basis":t} for a,t in ALIASES]}
    rec=None
    try:
        rec=download(url,p,80*1024**2)
        matches=[]
        def accept(r,m,i):
            f=fei(r["feinumber"]); a=aliases(r["name"])
            if f not in KNOWN|CANDIDATES and not a:return
            # Only non-contact registry fields; no name from contact address rows.
            if r["addresstypeid"]!="F":
                matches.append({"fei":f or None,"registrationKey":safe_id(r["regkey"]),"addressType":safe_id(r["addresstypeid"]),"sourceMember":m,"sourceRow":i,"matchedAliasRules":a,"state":"non-F address observation held"})
                return
            name=r["name"].strip()
            if not name or len(name)>200 or any(x in name for x in ("@","\n","\r")): raise ValueError("Unsafe establishment label")
            matches.append({"fei":f or None,"registrationKey":safe_id(r["regkey"]),"registrationNumber":safe_id(r["registrationnumber"]),"name":name,"country":safe_id(r["isocountrycode"]),"addressType":"F","expiryYear":safe_id(r.get("regexpirydateyear")),"sourceMember":m,"sourceRow":i,"matchedAliasRules":a,"state":"known-set exact FEI" if f in KNOWN else "historical candidate exact FEI" if f in CANDIDATES else "new registry name lead"})
        rec["members"]=rows_zip(p,["regkey","registrationnumber","feinumber","name","isocountrycode","addresstypeid"],accept)
        rec["rows"]=sum(m["rows"] for m in rec["members"])
        if rec["rows"]<10000:raise ValueError("Unexpected small registration master")
        physical=[r for r in matches if r["addressType"]=="F"]
        keys={r["registrationKey"] for r in physical if r["registrationKey"]}
        if not keys:raise ValueError("No positive-control registration rows")
        out.update(state="checked_with_quarantine" if any(m["rowShapeCounts"].get("quarantined",0) for m in rec["members"]) else "checked",registration=rec,selectedRegistrationRows=matches,exactFeiDispositions=[{"fei":f,"cohort":"known" if f in KNOWN else "candidate","filedFacilityAddressRows":sum(r["fei"]==f for r in physical),"allMatchingAddressRows":sum(r["fei"]==f for r in matches),"ownershipAtImportDate":"unresolved"} for f in sorted(KNOWN|CANDIDATES)],newNameLeadFeis=sorted({r["fei"] for r in physical if r["fei"] and r["fei"] not in KNOWN|CANDIDATES}),aliasCoverage=[{"alias":a,"filedFacilityAddressRows":sum(a in r["matchedAliasRules"] for r in physical)} for a in sorted({a for a,_ in ALIASES})])
    except Exception as e:
        out["registration"]=failure(url,e)
        if rec:out["registration"]["downloadReceipt"]=rec
        return out
    # Fetch the actual registration-to-listing relation, then its code and
    # proprietary name tables. Avoid multiplying sibling lists into products.
    source_specs=[
        ("registrationListing","registration_listing.zip",["registrationlistingid","regkey","keyval"]),
        ("listingPcd","Listing_PCD.zip",["keyval","productcode"]),
        ("listingProprietaryName","Listing_Proprietary_Name.zip",["keyval","proprietaryname"]),
        ("listingEstabtypes","listing_estabtypes.zip",["regkey","registrationlistingid","establishmenttypeid"]),
    ]
    joined={};fileids=set();listingids=set();sources={}
    for k,filename,required in source_specs:
        u=FDA+filename;z=temp/filename
        if k!="registrationListing" and "registrationListing" not in joined:
            sources[k]={"url":u,"state":"not_attempted_without_registration_listing","observedCount":None};continue
        receipt=None
        try:
            receipt=download(u,z,350*1024**2)
            rows=[]
            def accept(r,m,i):
                if k=="registrationListing":
                    if r["regkey"].strip() not in keys:return
                    fid=file_id(r["keyval"])
                    if not fid:raise ValueError("Invalid selected registration listing file ID")
                    keep=["regkey","registrationlistingid","keyval","premarketsubmissionnumber"]
                elif k=="listingEstabtypes":
                    if r["regkey"].strip() not in keys or r["registrationlistingid"].strip() not in listingids:return
                    keep=["regkey","registrationlistingid","establishmenttypeid"]
                else:
                    fid=file_id(r["keyval"],proprietary=k=="listingProprietaryName")
                    if fid not in fileids:return
                    keep=["keyval","productcode","createddate","exempt"] if k=="listingPcd" else ["keyval","listingpropnameid","proprietaryname"]
                v={a:(r.get(a) or "").strip() for a in keep}
                if any(len(x)>240 or "@" in x or "\r" in x or "\n" in x for x in v.values()):raise ValueError("Unsafe projected field")
                if "keyval" in v:v["fileid"]=fid
                rows.append({**v,"sourceMember":m,"sourceRow":i})
            receipt["members"]=rows_zip(z,required,accept)
            receipt["rows"]=sum(m["rows"] for m in receipt["members"])
            receipt["selectedRows"]=len(rows)
            sources[k]={"state":"checked_with_quarantine" if any(m["rowShapeCounts"].get("quarantined",0) for m in receipt["members"]) else "checked",**receipt}
            joined[k]=rows
            if k=="registrationListing":
                fileids={r["fileid"] for r in rows if r["fileid"]}
                listingids={r["registrationlistingid"] for r in rows if r["registrationlistingid"]}
        except Exception as e:
            sources[k]=failure(u,e)
            if receipt:sources[k]["downloadReceipt"]=receipt
    dates={tuple(m["packagingDate"]) for src in [rec,*sources.values()] for m in src.get("members",[])}
    out.update(sameWeeklyPackagingDate=len(dates)==1,listingSources=sources,selectedListingRelations=joined,distinctListingIds=len(listingids) if "registrationListing" in joined else None,distinctFileIds=len(fileids) if "registrationListing" in joined else None)
    return out
def inventory(temp):
    url=SHIP+"shipment-data.json";p=temp/"inventory.json"
    try:
        rec=download(url,p,4*1024**2)
        j=json.loads(p.read_text(encoding="utf-8"))
        months=[]
        for g in j["data"]:
            for r in g["months"]:
                m=re.fullmatch(r"/content/sdata/Shipment-Details-(\d{4}-(?:0[1-9]|1[0-2]))\.zip",r.get("url",""))
                if m:months.append(m.group(1))
        if len(months)!=len(set(months)) or len(months)<131:raise ValueError("Unexpected publisher inventory")
        return {"state":"checked",**rec,"listedMonths":sorted(months),"listedCount":len(months),"missingAgainstBaseline":sorted(set(months)-{m for m in months if "2016-01"<=m<="2026-10" and m not in {"2021-07","2025-03"}}),"scope":"Availability metadata only"}
    except Exception as e:return failure(url,e)
class HashReader(io.RawIOBase):
    def __init__(self,r):self.r=r;self.h=hashlib.sha256();self.n=0
    def readable(self):return True
    def readinto(self,b):
        d=self.r.read(len(b));self.h.update(d);self.n+=len(d);b[:len(d)]=d;return len(d)
def scan_gap(month,temp):
    assert month in BASELINE["history"]["missingWholeArchiveMonths"]
    url=SHIP+"Shipment-Details-"+month+".zip";p=temp/"source.zip"
    try:
        rec=download(url,p,2*1024**3,max_seconds=180)
        members=[];cube=collections.Counter();keyhashes=set();payloadkeys=set();candidate_feis=set();totals=collections.Counter()
        csv.field_size_limit(4*1024*1024)
        with zipfile.ZipFile(p) as z:
            infos=[m for m in z.infolist() if not m.is_dir()]
            if len({m.filename for m in infos})!=len(infos) or sum(m.file_size for m in infos)>10*1024**3:raise ValueError("Unsafe archive member inventory")
            for m in infos:
                counts=collections.Counter();member_keyhashes=[]
                with z.open(m) as raw:
                    h=HashReader(raw)
                    if m.filename.lower().endswith(".csv"):
                        with io.TextIOWrapper(io.BufferedReader(h),encoding="utf-8-sig",errors="strict",newline="") as txt:
                            rd=csv.DictReader(txt)
                            needed={"Entry/DOC/Line","Manufacturer FEI Number","Manufacturer Legal Name","Filer FEI Number","Filer Legal Name","Product Code","Country Of Origin"}
                            if not needed<=set(rd.fieldnames or []) or len(rd.fieldnames)!=len(set(rd.fieldnames)):raise ValueError("Archive schema mismatch")
                            for i,r in enumerate(rd,2):
                                counts["scanned"]+=1
                                if None in r or any(r.get(k) is None for k in needed):
                                    counts["rejected"]+=1;continue
                                f=fei(r["Manufacturer FEI Number"]);ff=fei(r["Filer FEI Number"])
                                ma=aliases(r["Manufacturer Legal Name"]);fa=aliases(r["Filer Legal Name"])
                                if f in KNOWN:cohort="known-manufacturer-fei"
                                elif f in CANDIDATES:cohort="candidate-manufacturer-fei"
                                elif ma:cohort="manufacturer-name-lead"
                                elif ff in KNOWN|CANDIDATES or fa:cohort="filer-role-lead-only"
                                else:cohort="unmatched"
                                counts[cohort]+=1
                                if cohort=="unmatched":continue
                                if f and f not in KNOWN and cohort!="filer-role-lead-only":candidate_feis.add(f)
                                code=r["Product Code"].strip();origin=r["Country Of Origin"].strip()
                                code=code if re.fullmatch("[A-Z0-9]{1,20}",code) else "unknown"
                                origin=origin if re.fullmatch("[A-Z]{2}",origin) else "unknown"
                                # No raw entry keys or filer identifiers/names in receipt.
                                cube[(cohort,f if cohort!="filer-role-lead-only" else "",code,origin)]+=1
                                business=r["Entry/DOC/Line"].strip()
                                if business: keyhashes.add(digest(business.encode()))
                                else:counts["selectedMissingBusinessKey"]+=1
                                member_keyhashes.append(i)
                    else:
                        buf=io.BufferedReader(h)
                        for _ in iter(lambda:buf.read(1024*1024),b""):pass
                    if h.n!=m.file_size:raise ValueError("Incomplete member")
                    for i in member_keyhashes:payloadkeys.add((h.h.hexdigest(),i))
                if counts["scanned"]!=sum(counts[x] for x in ("rejected","unmatched","known-manufacturer-fei","candidate-manufacturer-fei","manufacturer-name-lead","filer-role-lead-only")):raise ValueError("Row count mismatch")
                totals.update(counts);members.append({"member":m.filename,"bytes":m.file_size,"sha256":h.h.hexdigest(),"crc32":f"{m.CRC:08x}","counts":dict(counts)})
        if totals["scanned"]==0:raise ValueError("No data rows")
        if sum(cube.values())!=sum(totals[x] for x in ("known-manufacturer-fei","candidate-manufacturer-fei","manufacturer-name-lead","filer-role-lead-only")):raise ValueError("Aggregate mismatch")
        return {"month":month,"state":"original-archive-screened",**rec,"members":members,"counts":dict(totals),"candidateFeis":sorted(candidate_feis),"selectedDistinctBusinessKeyCount":len(keyhashes),"selectedDistinctPayloadRows":len(payloadkeys),"groups":[[*k,n] for k,n in sorted(cube.items())],"scope":"One source occurrence by exclusive selection cohort; no verified historical ownership, product/HTS/material/importer/physical shipment inference. Filer-only distinct."}
    except Exception as e:return {"month":month,**failure(url,e)}
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--mode",choices=["registry","inventory","2021-07","2025-03","2026-11"],required=True)
    ap.add_argument("--output",type=pathlib.Path,required=True)
    args=ap.parse_args()
    with tempfile.TemporaryDirectory() as td:
        temp=pathlib.Path(td)
        result=registry(temp) if args.mode=="registry" else inventory(temp) if args.mode=="inventory" else scan_gap(args.mode,temp)
    receipt={"schemaVersion":1,"mode":args.mode,"completedAt":utc(),"baselineRuntime":BASELINE["productionRuntime"],"upstreamCommit":BASELINE["upstreamCommit"],"result":result}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({"mode":args.mode,"state":result["state"],"registration":result.get("registration",{}).get("rows"),"selectedListingIds":result.get("distinctListingIds"),"archiveCounts":result.get("counts"),"httpStatus":result.get("httpStatus"),"errorType":result.get("errorType")}),flush=True)
if __name__=="__main__":main()
