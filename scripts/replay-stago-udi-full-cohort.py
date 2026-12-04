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

def bool_field(v):
    if type(v) is bool:return v
    if isinstance(v,str) and v.casefold() in ("true","false"):return v.casefold()=="true"
    return None

def openfda_projection(row):
    identifiers=shape_rows(row,"identifiers")
    ids=[i for i in identifiers if i.get("type")=="Primary"]
    # Support explicit field spellings only; never substitute package DI.
    require(len(ids)==1,"missing unique primary DI")
    di=text(ids[0].get("id"));key=text(row.get("public_device_record_key"))
    require(di and DI.fullmatch(di) and key and UUID.fullmatch(key),"invalid documented primary pair")
    alternate=text(row.get("record_key"))
    require(not alternate or not UUID.fullmatch(alternate) or alternate==key,"conflicting undocumented UUID")
    codes=sorted({c["code"] for c in shape_rows(row,"product_codes") if isinstance(c.get("code"),str) and CODE.fullmatch(c["code"])})
    return {"di":di,"key":key,"keySourceField":"public_device_record_key","labeler":text(row.get("company_name")),"brand":text(row.get("brand_name")),"model":text(row.get("version_or_model_number")),"ref":text(row.get("catalog_number")),"codes":codes,"submissions":submitted(shape_rows(row,"premarket_submissions"),"submission_number","supplement_number"),"devicePublishDate":date(row.get("publish_date")),"publicVersionDate":date(row.get("public_version_date")),"distributionStatus":text(row.get("commercial_distribution_status")),"recordStatus":text(row.get("record_status")),"premarketExempt":bool_field(row.get("is_pm_exempt"))}

def nlm_object(parent,key,*,optional=False):
    require(isinstance(parent,dict),"NLM parent shape")
    value=parent.get(key)
    if value is None and optional:return {}
    require(isinstance(value,dict),"NLM object shape: "+key)
    return value

def shape_rows(parent,key):
    records=arr(parent.get(key))
    require(all(isinstance(record,dict) for record in records),"NLM row shape: "+key)
    return records

def nlm_projection(payload):
    d=nlm_object(nlm_object(payload,"gudid"),"device")
    identifiers=shape_rows(nlm_object(d,"identifiers"),"identifier")
    primary=[i for i in identifiers if i.get("deviceIdType")=="Primary"]
    require(len(primary)==1,"missing unique primary DI")
    di=text(primary[0].get("deviceId"));key=text(d.get("publicDeviceRecordKey"))
    require(di and DI.fullmatch(di) and key and UUID.fullmatch(key),"invalid pair")
    codes=shape_rows(nlm_object(d,"productCodes",optional=True),"fdaProductCode")
    # FDA filing history can be missing/null or suppressed; no negative inference.
    p=nlm_object(d,"premarketSubmissions",optional=True)
    items=shape_rows(p,"premarketSubmission") or shape_rows(p,"premarketSubmissionNumber")
    packages=[];units=[];other_types=0
    for i in identifiers:
        role=i.get("deviceIdType")
        if role=="Primary":continue
        child=text(i.get("deviceId"))
        if not child or not DI.fullmatch(child):
            other_types+=1
            continue
        if role=="Unit of Use":
            units.append({"di":child,"type":role})
        elif role=="Package":
            parent=text(i.get("containsDINumber"))
            packages.append({"di":child,"type":role,"containsDI":parent if parent and DI.fullmatch(parent) else None,
                             "status":text(i.get("pkgStatus")),"quantity":i.get("pkgQuantity") if type(i.get("pkgQuantity")) is int else None})
        else:other_types+=1
    return {"di":di,"key":key,"labeler":text(d.get("companyName")),"brand":text(d.get("brandName")),"model":text(d.get("versionModelNumber")),"ref":text(d.get("catalogNumber")),"codes":sorted({i["productCode"] for i in codes if isinstance(i.get("productCode"),str) and CODE.fullmatch(i["productCode"])}),"submissions":submitted(items,"submissionNumber","supplementNumber"),"devicePublishDate":date(d.get("devicePublishDate")),"publicVersionDate":date(d.get("publicVersionDate")),"recordStatus":text(d.get("deviceRecordStatus")),"distributionStatus":text(d.get("deviceCommDistributionStatus")),"premarketExempt":bool_field(d.get("premarketExempt")),"packageIdentifiers":packages,"unitOfUseIdentifiers":units,"unclassifiedNonprimaryCount":other_types}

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

def capture_nlm_pair(row,fetcher=fetch,pause=time.sleep,may_start=lambda:True,save=lambda _:None):
    expected=(row["di"],row["key"])
    result={"nlmStatus":"unavailable","nlmSources":[],"nlmSelectorProjections":{},"nlmSelectorErrors":{}}
    stop=False
    for selector,value in (("di",row["di"]),("record_key",row["key"])):
        if not may_start():
            result["nlmSelectorErrors"][selector]={"kind":"capture-budget-exhausted"}
            stop=True;break
        try:
            data,receipt=fetcher(NLM,{selector:value})
            result["nlmSources"].append({"selector":selector,**receipt})
            result["nlmSelectorProjections"][selector]=nlm_projection(data)
        except (OSError,ValueError,KeyError,TypeError) as e:
            result["nlmSelectorErrors"][selector]=safe_error(e)
            if isinstance(e,urllib.error.HTTPError) and e.code==429:
                stop=True
        if result["nlmSelectorProjections"]:
            result["nlmStatus"]="partial-selector-review"
        save(result)
        if stop:break
        pause(.5)
    projections=result["nlmSelectorProjections"]
    result["nlmExpectedPairMatched"]={k:(v["di"],v["key"])==expected for k,v in projections.items()}
    if len(projections)==2:
        result.update(reconcile_nlm_selectors(projections["di"],projections["record_key"],expected))
    elif projections:
        result["nlmStatus"]="partial-selector-review"
    return result,stop

PRIOR_SHA="db01d6377f3e7b746f6732f5698e45b3c6e646bfa1036e9c93701d006ae0b35f"

def prior_receipt(path,seed):
    raw=path.read_bytes()
    require(digest(raw)==PRIOR_SHA,"prior receipt hash mismatch")
    prior=json.loads(raw)
    require(prior["coverage"]["seedPairs"]==162 and prior["coverage"]["admitted"]==0,"unexpected prior receipt")
    require([(r["seedOrdinal"],r["di"],r["key"]) for r in prior["rows"]]==[(r["ordinal"],r["di"],r["key"]) for r in seed],"prior/seed identity drift")
    require(sum(r["nlmStatus"]=="dual-selector-exact-pair-matched" for r in prior["rows"])==133,"prior match count drift")
    return prior

def write_checkpoint(output,payload):
    output.parent.mkdir(parents=True,exist_ok=True)
    tmp=output.with_suffix(output.suffix+".tmp")
    tmp.write_text(json.dumps(payload,indent=2)+"\n",encoding="utf-8")
    tmp.replace(output)

def make_payload(seed,pages,captures,observations,prior,target_ordinals,complete,stop_reason):
    rows,extra=reconcile(seed,pages,observations)
    prior_rows={r["seedOrdinal"]:r for r in prior["rows"]} if prior else {}
    captures_by_labeler={r["labeler"]:r for r in captures}
    for seed_row,row in zip(seed,rows):
        capture=captures_by_labeler.get(seed_row["labeler"])
        if row["openFdaStatus"]=="not-found-or-query-unavailable":
            if not capture:row["openFdaStatus"]="query-not-attempted"
            elif capture["status"]=="captured":
                row["openFdaStatus"]="unparsed-cohort-review" if capture["unparsed"] else "exact-pair-not-found-in-captured-cohort"
            else:row["openFdaStatus"]="query-unavailable"
        old=prior_rows.get(row["seedOrdinal"])
        if old:
            row["priorNlmStatus"]=old["nlmStatus"]
            row["priorReceiptOrdinal"]=old["seedOrdinal"]
        if row.get("openFda"):
            witness=row.get("nlm") or (old or {}).get("nlm")
            if witness:
                fields=("di","key","labeler","brand","model","ref","codes","submissions","devicePublishDate","publicVersionDate","distributionStatus","recordStatus","premarketExempt")
                row["fdaNlmComparison"]={"nlmReceipt":"supplement" if row.get("nlm") else "prior","differences":[f for f in fields if row["openFda"].get(f)!=witness.get(f)]}
    counts=lambda field:{s:sum(r[field]==s for r in rows) for s in sorted({r[field] for r in rows})}
    preserved=sum(r.get("priorNlmStatus")=="dual-selector-exact-pair-matched" for r in rows)
    recovered=sum(r.get("priorNlmStatus")!="dual-selector-exact-pair-matched" and r["nlmStatus"]=="dual-selector-exact-pair-matched" for r in rows)
    return {"schemaVersion":3,"scope":"Public FDA/NLM minimized source receipts; all new facts held. Exact identity is not current authorization, manufacturer, ownership, commercial product, material or trade equivalence.","priorReceiptSha256":PRIOR_SHA if prior else None,"plannedSelectorsAttempted":complete,"stopReason":stop_reason,"targetNlmOrdinals":target_ordinals,"sources":captures,"coverage":{"seedPairs":len(seed),"openFda":counts("openFdaStatus"),"nlm":counts("nlmStatus"),"priorNlmExactPairsPreserved":preserved,"additionalNlmExactPairs":recovered,"combinedNlmExactPairs":preserved+recovered,"additionalPublicLeads":len(extra),"admitted":0},"rows":rows,"additionalLeads":extra}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--output",type=Path,required=True);p.add_argument("--nlm-limit",type=int,default=0)
    p.add_argument("--prior",type=Path);p.add_argument("--max-seconds",type=int,default=720);args=p.parse_args()
    seed=json.loads(SEED.read_text())["rows"]
    require(len(seed)==162 and len({(x["di"],x["key"]) for x in seed})==162,"cohort changed")
    require(0<=args.nlm_limit<=162 and 60<=args.max_seconds<=840,"request scope/budget too broad")
    prior=prior_receipt(args.prior,seed) if args.prior else None
    targets=([r for r,old in zip(seed,prior["rows"]) if old["nlmStatus"]!="dual-selector-exact-pair-matched"] if prior else seed[:args.nlm_limit])
    target_ordinals=[r["ordinal"] for r in targets]
    if prior:require(len(targets)==29,"supplement must target only 29 unresolved prior pairs")
    aliases=sorted({r["labeler"] for r in seed})
    pages=[];captures=[];observations={};stop_reason=None
    deadline=time.monotonic()+args.max_seconds
    def may_start():return time.monotonic()+30<deadline
    # Completion of planned attempts includes failures; the separate counters define coverage.
    def checkpoint(complete=False):
        payload=make_payload(seed,pages,captures,observations,prior,target_ordinals,complete,stop_reason)
        write_checkpoint(args.output,payload)
        return payload
    checkpoint()
    for alias in aliases:
        if not may_start():stop_reason="capture-budget-exhausted";break
        receipt={}
        try:
            data,receipt=fetch(FDA,{"search":'company_name:"'+alias+'"',"limit":1000})
            records=data["results"];total=data["meta"]["results"]["total"]
            require(isinstance(records,list) and type(total) is int and total==len(records) and total<=1000,"incomplete query; requires pagination review")
            projected=[];rejected=0;other=0;errors={};key_fields={"public_device_record_key":0,"record_key":0,"both":0}
            for row in records:
                if not isinstance(row,dict):
                    rejected+=1
                    errors["row-shape"]=errors.get("row-shape",0)+1
                    continue
                if text(row.get("company_name"))!=alias:
                    other+=1;continue
                if text(row.get("public_device_record_key")):key_fields["public_device_record_key"]+=1
                if text(row.get("record_key")):key_fields["record_key"]+=1
                if text(row.get("public_device_record_key")) and text(row.get("record_key")):key_fields["both"]+=1
                try:projected.append(openfda_projection(row))
                except (ValueError,TypeError,KeyError) as e:
                    rejected+=1
                    reason=str(e) if type(e) is ValueError and str(e) in ("missing unique primary DI","invalid documented primary pair","conflicting undocumented UUID","unexpected array") else type(e).__name__
                    errors[reason]=errors.get(reason,0)+1
            captures.append({"labeler":alias,**receipt,"sourceTotal":total,"exactLabelerRecords":len(projected),"nonExactLabeler":other,"unparsed":rejected,"parseErrorCounts":errors,"nonemptyKeyFieldCounts":key_fields,"status":"captured"})
            pages.append((alias,receipt,projected))
        except (OSError,ValueError,KeyError,TypeError) as e:
            captures.append({"labeler":alias,**receipt,"status":"capture-unavailable",**safe_error(e)})
            if isinstance(e,urllib.error.HTTPError) and e.code==429:stop_reason="rate-limited"
        checkpoint()
        if stop_reason:break
        time.sleep(.5)
    if not stop_reason:
        for r in targets:
            if not may_start():stop_reason="capture-budget-exhausted";break
            k=(r["di"],r["key"])
            def save_partial(value):
                observations[k]=value
                checkpoint()
            result,stop=capture_nlm_pair(r,may_start=may_start,save=save_partial)
            observations[k]=result
            if stop:stop_reason="rate-limited" if any(e.get("httpStatus")==429 for e in result["nlmSelectorErrors"].values()) else "capture-budget-exhausted"
            checkpoint()
            if stop_reason:break
    payload=checkpoint(complete=stop_reason is None and len(captures)==len(aliases) and len(observations)==len(targets))
    print("UDI_COVERAGE "+json.dumps(payload["coverage"],sort_keys=True),flush=True)
    print("UDI_SOURCE_SUMMARY "+json.dumps(captures,separators=(",",":")),flush=True)
    print("UDI_CAPTURE_STATE "+json.dumps({"plannedSelectorsAttempted":payload["plannedSelectorsAttempted"],"stopReason":stop_reason,"targets":len(targets)},separators=(",",":")),flush=True)

if __name__=="__main__": main()
