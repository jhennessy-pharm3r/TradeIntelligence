"""Reconcile a bounded public FDA UDI cohort with original public FDA/NLM records.
No raw responses, contacts, proprietary GMDN, descriptions, DUNS, or analyst inputs retained.
AccessGUDID exact key and DI are record identities, not product equivalence.
"""
import argparse, datetime, hashlib, json, re, time, urllib.request, urllib.error, urllib.parse
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
SEED=ROOT/"docs/audits/stago-udi-full-cohort-seed-2026-12-04.json"
HOSTS={"api.fda.gov","accessgudid.nlm.nih.gov"}
FDA="https://api.fda.gov/device/udi.json"
NLM="https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json"
MAX_BYTES=16*1024*1024
DI=re.compile(r"[A-Za-z0-9.-]{1,100}")
UUID=re.compile(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}",re.I)
APP=re.compile(r"(?:K|P|H|DEN)[0-9]{6}")
CODE=re.compile(r"[A-Z0-9]{3}")

def require(ok,message):
    if not ok: raise ValueError(message)

def digest(raw):
    return hashlib.sha256(raw).hexdigest()

def text(v):
    return v.strip() if isinstance(v,str) else None

def arr(v):
    if v is None: return []
    if isinstance(v,list): return v
    if isinstance(v,dict): return [v]
    raise ValueError("unexpected array")

def date(v):
    v=text(v)
    return v[:10] if v else None

class SameHostRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        a=urllib.parse.urlsplit(req.full_url);b=urllib.parse.urlsplit(newurl)
        require(b.scheme=="https" and a.hostname==b.hostname and b.hostname in HOSTS and not b.username and not b.password and b.port in (None,443),"unexpected redirect")
        return super().redirect_request(req,fp,code,msg,headers,newurl)

def fetch(base,query):
    url=base+"?"+urllib.parse.urlencode(query)
    u=urllib.parse.urlsplit(url)
    require(u.scheme=="https" and u.hostname in HOSTS,"unexpected source")
    opener=urllib.request.build_opener(SameHostRedirect())
    req=urllib.request.Request(url,headers={"User-Agent":"Pharm3r Stago public-source verification/1.0","Accept":"application/json"})
    with opener.open(req,timeout=25) as response:
        require(response.status==200 and response.headers.get_content_type() in ("application/json","text/json"),"unexpected response type")
        raw=response.read(MAX_BYTES+1)
        require(0<len(raw)<=MAX_BYTES,"unbounded response")
    return json.loads(raw),{"url":url,"sha256":digest(raw),"bytes":len(raw),"capturedUtc":datetime.datetime.now(datetime.timezone.utc).isoformat()}

def submitted(items,number,supplement):
    result=[]
    for row in arr(items):
        n=text(row.get(number))
        if n and APP.fullmatch(n.upper()):
            pair={"number":n.upper(),"supplement":text(row.get(supplement))}
            if pair not in result: result.append(pair)
    return sorted(result,key=lambda p:(p["number"],p["supplement"] or ""))

def openfda_projection(row):
    ids=[i for i in arr(row.get("identifiers")) if str(i.get("type","")).casefold()=="primary"]
    # Support explicit field spellings only; never substitute package DI.
    require(len(ids)==1,"missing unique primary DI")
    di=text(ids[0].get("id")); key=text(row.get("record_key"))
    require(di and DI.fullmatch(di) and key and UUID.fullmatch(key),"invalid pair")
    codes=sorted({c["code"] for c in arr(row.get("product_codes")) if isinstance(c.get("code"),str) and CODE.fullmatch(c["code"])})
    return {"di":di,"key":key,"labeler":text(row.get("company_name")),"brand":text(row.get("brand_name")),"model":text(row.get("version_or_model_number")),"ref":text(row.get("catalog_number")),"codes":codes,"submissions":submitted(row.get("premarket_submissions"),"submission_number","supplement_number"),"devicePublishDate":date(row.get("publish_date")),"publicVersionDate":date(row.get("public_version_date")),"distributionStatus":text(row.get("commercial_distribution_status")),"recordStatus":text(row.get("record_status")),"premarketExempt":row.get("is_pm_exempt") if isinstance(row.get("is_pm_exempt"),bool) else None}

def nlm_projection(payload):
    d=payload["gudid"]["device"]
    primary=[i for i in arr((d.get("identifiers") or {}).get("identifier")) if i.get("deviceIdType")=="Primary"]
    require(len(primary)==1,"missing unique primary DI")
    di=text(primary[0].get("deviceId"));key=text(d.get("publicDeviceRecordKey"))
    require(di and DI.fullmatch(di) and key and UUID.fullmatch(key),"invalid pair")
    c=arr((d.get("productCodes") or {}).get("fdaProductCode"))
    # Premarket submission fields can be missing/null or suppressed; no negative inference.
    p=d.get("premarketSubmissions") or {}
    require(isinstance(p,dict),"unreviewed submission shape")
    items=p.get("premarketSubmission") or p.get("premarketSubmissionNumber") or []
    if items and not all(isinstance(i,dict) for i in arr(items)): raise ValueError("unreviewed submission shape")
    packages=[]
    for i in arr((d.get("identifiers") or {}).get("identifier")):
        if i.get("deviceIdType")=="Primary":continue
        child=text(i.get("deviceId"))
        if child and DI.fullmatch(child):
            packages.append({"di":child,"type":text(i.get("deviceIdType")),"containsDI":text(i.get("containsDINumber")),"status":text(i.get("pkgStatus")),"quantity":i.get("pkgQuantity") if type(i.get("pkgQuantity")) is int else None})
    return {"di":di,"key":key,"labeler":text(d.get("companyName")),"brand":text(d.get("brandName")),"model":text(d.get("versionModelNumber")),"ref":text(d.get("catalogNumber")),"codes":sorted({i["productCode"] for i in c if isinstance(i.get("productCode"),str) and CODE.fullmatch(i["productCode"])}),"submissions":submitted(items,"submissionNumber","supplementNumber"),"devicePublishDate":date(d.get("devicePublishDate")),"publicVersionDate":date(d.get("publicVersionDate")),"recordStatus":text(d.get("deviceRecordStatus")),"distributionStatus":text(d.get("deviceCommDistributionStatus")),"premarketExempt":d.get("premarketExempt") if isinstance(d.get("premarketExempt"),bool) else None,"packageIdentifiers":packages}

def compare(a,b):
    fields=("di","key","labeler","brand","model","ref","codes","submissions")
    return [k for k in fields if a.get(k)!=b.get(k)]

def reconcile_nlm_selectors(a,b,expected):
    if (a["di"],a["key"])==expected and a==b:
        return {"nlmStatus":"dual-selector-exact-pair-matched","nlm":a}
    return {"nlmStatus":"selector-disagreement-review",
            "nlmSelectorProjections":{"di":a,"record_key":b},
            "nlmDifferences":[k for k in sorted(set(a)|set(b)) if a.get(k)!=b.get(k)],
            "nlmExpectedPairMatched":{"di":(a["di"],a["key"])==expected,"record_key":(b["di"],b["key"])==expected}}

def reconcile(seed,pages,observations):
    rows=[]
    pairs={(r["di"],r["key"]):r for r in seed}
    originals={}
    for s,receipt,records in pages:
        for row in records:
            pair=(row["di"],row["key"])
            originals.setdefault(pair,[]).append((s,receipt["sha256"],row))
    for pair,r in pairs.items():
        seen=originals.get(pair,[])
        o=observations.get(pair)
        result={"seedOrdinal":r["ordinal"],"di":r["di"],"key":r["key"],"openFdaStatus":"not-found-or-query-unavailable","nlmStatus":"not-attempted","publicationStatus":"held"}
        if len(seen)==1:
            alias,pin,row=seen[0]
            result.update(openFdaStatus="exact-pair-matched",openFdaSourceSha256=pin,openFda= row,upstreamDifferences=compare(r,row))
        elif len(seen)>1: result["openFdaStatus"]="duplicate-pair-review"
        if o: result.update(o)
        rows.append(result)
    extra=[]
    for pair,records in sorted(originals.items()):
        if pair not in pairs:
            extra.append({"di":pair[0],"key":pair[1],"status":"new-public-labeler-lead-not-admitted","observations":len(records),"sources":[p[1] for p in records]})
    return rows,extra

def safe_error(exc):
    return {"kind":type(exc).__name__,**({"httpStatus":exc.code} if isinstance(exc,urllib.error.HTTPError) else {})}

def capture_nlm_pair(row,fetcher=fetch,pause=time.sleep):
    expected=(row["di"],row["key"])
    result={"nlmStatus":"unavailable","nlmSources":[],"nlmSelectorProjections":{},"nlmSelectorErrors":{}}
    stop=False
    for selector,value in (("di",row["di"]),("record_key",row["key"])):
        try:
            data,receipt=fetcher(NLM,{selector:value})
            result["nlmSources"].append({"selector":selector,**receipt})
            result["nlmSelectorProjections"][selector]=nlm_projection(data)
        except (OSError,ValueError,KeyError,TypeError) as e:
            result["nlmSelectorErrors"][selector]=safe_error(e)
            if isinstance(e,urllib.error.HTTPError) and e.code==429:
                stop=True;break
        pause(.5)
    projections=result["nlmSelectorProjections"]
    result["nlmExpectedPairMatched"]={k:(v["di"],v["key"])==expected for k,v in projections.items()}
    if len(projections)==2:
        result.update(reconcile_nlm_selectors(projections["di"],projections["record_key"],expected))
    elif projections:
        result["nlmStatus"]="partial-selector-review"
    return result,stop

def main():
    p=argparse.ArgumentParser();p.add_argument("--output",type=Path,required=True);p.add_argument("--nlm-limit",type=int,default=0);args=p.parse_args()
    seed=json.loads(SEED.read_text())["rows"]
    require(len(seed)==162 and len({(x["di"],x["key"]) for x in seed})==162,"cohort changed")
    require(0<=args.nlm_limit<=162,"request scope too broad")
    aliases=sorted({r["labeler"] for r in seed})
    pages=[];captures=[]
    # Exact literal labeler cohorts. A changed/extra alias is not inferred to be a subsidiary.
    for alias in aliases:
        try:
            data,receipt=fetch(FDA,{"search":'company_name:"'+alias+'"',"limit":1000})
            records=data["results"];total=data["meta"]["results"]["total"]
            require(total==len(records) and total<=1000,"incomplete query; requires pagination review")
            projected=[];rejected=0;other=0
            for row in records:
                if text(row.get("company_name"))!=alias:
                    other+=1;continue
                try: projected.append(openfda_projection(row))
                except (ValueError,TypeError,KeyError):rejected+=1
            captures.append({"labeler":alias,**receipt,"sourceTotal":total,"exactLabelerRecords":len(projected),"nonExactLabeler":other,"unparsed":rejected,"status":"captured"})
            pages.append((alias,receipt,projected))
        except (OSError,ValueError,KeyError,TypeError) as e:
            captures.append({"labeler":alias,"status":"capture-unavailable",**safe_error(e)})
            if isinstance(e,urllib.error.HTTPError) and e.code==429:break
        time.sleep(.5)
    observations={}
    for r in seed[:args.nlm_limit]:
        k=(r["di"],r["key"])
        result,stop=capture_nlm_pair(r)
        observations[k]=result
        if stop:break
    rows,extra=reconcile(seed,pages,observations)
    counts=lambda field:{s:sum(r[field]==s for r in rows) for s in sorted({r[field] for r in rows})}
    payload={"schemaVersion":1,"scope":"Public FDA/NLM source-field receipts; no product merge, current authorization, manufacturing, ownership, ingredient or trade inference. No contact, DUNS, GMDN or raw payload retained. All new records held until review.","sources":captures,"coverage":{"seedPairs":len(seed),"openFda":counts("openFdaStatus"),"nlm":counts("nlmStatus"),"additionalPublicLeads":len(extra),"admitted":0},"rows":rows,"additionalLeads":extra}
    args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(json.dumps(payload,indent=2)+"\n")
    print("UDI_COVERAGE "+json.dumps(payload["coverage"],sort_keys=True),flush=True)
    print("UDI_SOURCE_SUMMARY "+json.dumps(captures,separators=(",",":")),flush=True)

if __name__=="__main__": main()
