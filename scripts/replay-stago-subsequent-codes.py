"""Bounded original FDA detail replay for the 30 other-code direct listing references.
Only minimized decision fields, codes and source fingerprints are retained.
"""
import argparse,datetime as dt,hashlib,html.parser,json,pathlib,re,signal,urllib.request,urllib.parse,urllib.error
ROOT=pathlib.Path(__file__).resolve().parents[1]
RECEIPT=ROOT/"docs/audits/stago-direct-application-original-receipt-2026-12-04.json"
PIN="74fb3cc88cfe5b73bd26d0ee1580e094e43be3d763bf61f0b4b3d72bf00d3766"
KEYS=("K061803","K111822","K253658")
BASE="https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm"
MAX=2*1024*1024
CODE=re.compile(r"[A-Z0-9]{3}")
def require(ok,message):
    if not ok:raise ValueError(message)
def digest(raw):return hashlib.sha256(raw).hexdigest()
def utc():return dt.datetime.now(dt.timezone.utc).isoformat()
def source_url(key):return BASE+"?ID="+key
def exact_url(url,key):
    p=urllib.parse.urlsplit(url)
    return p.scheme=="https" and p.hostname=="www.accessdata.fda.gov" and p.port in (None,443) and not p.username and not p.password and p.path.lower()==urllib.parse.urlsplit(BASE).path.lower() and urllib.parse.parse_qsl(p.query)==[("ID",key)] and not p.fragment
class Redirect(urllib.request.HTTPRedirectHandler):
    def __init__(self,key):self.key=key
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        require(exact_url(newurl,self.key),"redirect outside exact FDA detail")
        return super().redirect_request(req,fp,code,msg,headers,newurl)
def fetch(key):
    require(key in KEYS,"unapproved key")
    request=urllib.request.Request(source_url(key),headers={"User-Agent":"Pharm3r public FDA source reconciliation","Accept":"text/html"})
    def deadline(*_):raise TimeoutError("absolute request deadline")
    previous=signal.signal(signal.SIGALRM,deadline)
    signal.setitimer(signal.ITIMER_REAL,24)
    try:
        with urllib.request.build_opener(Redirect(key)).open(request,timeout=12) as res:
            require(res.status==200 and exact_url(res.geturl(),key),"unexpected FDA response")
            require(res.headers.get_content_type() in ("text/html","application/xhtml+xml"),"unexpected content type")
            raw=res.read(MAX+1)
            require(0<len(raw)<=MAX,"unbounded body")
            return raw,res.headers.get_content_charset() or "utf-8",res.geturl()
    finally:
        signal.setitimer(signal.ITIMER_REAL,0);signal.signal(signal.SIGALRM,previous)
class Rows(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.rows=[];self.stack=[];self.hidden=0
    def handle_starttag(self,tag,attrs):
        if tag in ("script","style","template"):self.hidden+=1
        if self.hidden:return
        if tag=="tr":self.stack.append({"cells":[],"parts":None,"line":self.getpos()[0]})
        if tag in ("td","th") and self.stack:self.stack[-1]["parts"]=[]
    def handle_endtag(self,tag):
        if tag in ("script","style","template"):self.hidden=max(0,self.hidden-1)
        if self.hidden:return
        if tag in ("td","th") and self.stack and self.stack[-1]["parts"] is not None:
            row=self.stack[-1];row["cells"].append(" ".join(" ".join(row["parts"]).split()));row["parts"]=None
        if tag=="tr" and self.stack:self.rows.append(self.stack.pop())
    def handle_data(self,data):
        if self.hidden:return
        if self.stack and self.stack[-1]["parts"] is not None:self.stack[-1]["parts"].append(data)
def parse(raw,encoding):
    parser=Rows();parser.feed(raw.decode(encoding,errors="strict"));parser.close()
    def field(label,required=True):
        hits=[r for r in parser.rows if len(r["cells"])==2 and r["cells"][0].rstrip(":").casefold()==label.casefold()]
        require(len(hits)==1 or (not required and not hits),"ambiguous or missing field: "+label)
        return (hits[0]["cells"][1],hits[0]["line"]) if hits else (None,None)
    key,kl=field("510(k) Number");primary,pl=field("Classification Product Code");date,dl=field("Decision Date")
    subsequent,sl=field("Subsequent Product Codes",False)
    require(re.fullmatch(r"K[0-9]{6}",key) and CODE.fullmatch(primary),"invalid key or primary code")
    iso=dt.datetime.strptime(date,"%m/%d/%Y").date().isoformat()
    codes=[] if subsequent is None else re.split(r"[\s,;]+",subsequent.strip())
    require(all(CODE.fullmatch(c) for c in codes) and len(codes)==len(set(codes)) and primary not in codes,"ambiguous subsequent code field")
    return {"application":key,"primaryCode":primary,"decisionDate":iso,"subsequentCodes":sorted(codes),"subsequentFieldPresent":sl is not None,"locators":{"applicationLine":kl,"primaryCodeLine":pl,"decisionDateLine":dl,"subsequentCodesLine":sl}}
def cohort():
    raw=RECEIPT.read_bytes()
    require(digest(raw)==PIN,"original receipt pin mismatch")
    source=json.loads(raw)
    rows=[r for r in source["rows"] if any(l["productCode"]!=r["decision"]["productCode"] for l in r["directoryReferences"])]
    require(tuple(r["application"] for r in rows)==KEYS,"unexpected target cohort")
    require(sum(sum(l["productCode"]!=r["decision"]["productCode"] for l in r["directoryReferences"]) for r in rows)==30,"unexpected reference denominator")
    return rows
def project(row,page):
    require(page["application"]==row["application"] and page["primaryCode"]==row["decision"]["productCode"] and page["decisionDate"]==row["decision"]["decisionDate"],"FDA identity/date/primary-code disagreement")
    refs=[]
    for l in row["directoryReferences"]:
        if l["productCode"]==page["primaryCode"]:continue
        refs.append({"listingId":l["id"],"reportedFEI":l["fei"],"reportedCode":l["productCode"],"status":"source-declared-subsequent-code" if l["productCode"] in page["subsequentCodes"] else "unresolved-other-code"})
    return refs
def run(output,fetcher=fetch):
    result={"schemaVersion":1,"scope":"Exact other-code directory references in three original FDA detail pages; no runtime admission or product equivalence","priorReceiptSha256":PIN,"startedAtUtc":utc(),"rows":[]}
    for row in cohort():
        key=row["application"];r={"application":key,"requestedUrl":source_url(key),"status":"held-source-unavailable","references":[]}
        try:
            raw,enc,url=fetcher(key)
            require(exact_url(url,key),"unexpected detail location")
            # Retain the original fingerprint even if identity or parsing fails.
            r.update(sourceUrl=url,sourceSha256=digest(raw),sourceBytes=len(raw),retrievedAtUtc=utc())
            page=parse(raw,enc);refs=project(row,page)
            r.update(status="original-fields-matched",fields=page,references=refs)
        except Exception as error:
            r["errorType"]=type(error).__name__
            if isinstance(error,urllib.error.HTTPError):r["httpStatus"]=error.code
            r["references"]=[{"listingId":l["id"],"reportedFEI":l["fei"],"reportedCode":l["productCode"],"status":"unresolved-source-not-verified"} for l in row["directoryReferences"] if l["productCode"]!=row["decision"]["productCode"]]
        result["rows"].append(r)
        if r.get("httpStatus")==429:
            # Respect publisher rate limit: retain untouched denominator, no retries.
            for pending in cohort()[len(result["rows"]):]:
                result["rows"].append({"application":pending["application"],"requestedUrl":source_url(pending["application"]),"status":"held-unattempted-rate-limit","references":[{"listingId":l["id"],"reportedFEI":l["fei"],"reportedCode":l["productCode"],"status":"unresolved-source-not-verified"} for l in pending["directoryReferences"] if l["productCode"]!=pending["decision"]["productCode"]]})
            break
    refs=[v for r in result["rows"] for v in r["references"]]
    require(len(result["rows"])==3 and len(refs)==30 and len({r["listingId"] for r in refs})==30,"incomplete receipt")
    matched=sum(x["status"]=="source-declared-subsequent-code" for x in refs)
    result.update(finishedAtUtc=utc(),summary={"detailTargets":3,"originalFieldsMatched":sum(r["status"]=="original-fields-matched" for r in result["rows"]),"otherCodeReferences":30,"subsequentCodeReferences":matched,"unresolvedReferences":30-matched,"runtimeAdmissions":0})
    output.parent.mkdir(parents=True,exist_ok=True)
    tmp=output.with_suffix(".tmp");tmp.write_text(json.dumps(result,indent=2)+"\n",encoding="utf-8");tmp.replace(output)
    return result
def main():
    p=argparse.ArgumentParser();p.add_argument("--output",type=pathlib.Path,required=True);a=p.parse_args()
    print(json.dumps(run(a.output)["summary"]))
if __name__=="__main__":main()
