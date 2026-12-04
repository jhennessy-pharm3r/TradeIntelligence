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
# Extract only explicit labelled structures. The FDA site may use table
# rows with blank spacer cells or definition/list/grid label-value pairs.
# Never search the entire page for bare codes or dates.
class Element:
    def __init__(self,tag,line,parent=None):
        self.tag=tag;self.line=line;self.parent=parent;self.parts=[];self.children=[]
    def text(self):
        return " ".join(" ".join(p.text() if isinstance(p,Element) else p for p in self.parts).split())
class DetailParser(html.parser.HTMLParser):
    VOID={"area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"}
    def __init__(self):
        super().__init__(convert_charrefs=True);self.root=Element("root",1);self.stack=[self.root];self.elements=[]
    def handle_starttag(self,tag,attrs):
        if tag in ("td","th") and self.stack[-1].tag in ("td","th"):self.stack.pop()
        if tag in ("dt","dd") and self.stack[-1].tag in ("dt","dd"):self.stack.pop()
        if tag=="tr" and self.stack[-1].tag=="tr":self.stack.pop()
        parent=self.stack[-1];node=Element(tag,self.getpos()[0],parent)
        a=dict(attrs)
        node.hidden=getattr(parent,"hidden",False) or tag in ("script","style","template","noscript","svg") or "hidden" in a or (a.get("aria-hidden") or "").lower()=="true" or bool(re.search(r"(?:^|;)\s*display\s*:\s*none\b",a.get("style") or "",re.I))
        parent.children.append(node)
        if not node.hidden:parent.parts.append(node)
        self.elements.append(node)
        if tag not in self.VOID:self.stack.append(node)
    def handle_startendtag(self,tag,attrs):
        self.handle_starttag(tag,attrs)
        if tag not in self.VOID:self.handle_endtag(tag)
    def handle_endtag(self,tag):
        for i in range(len(self.stack)-1,0,-1):
            if self.stack[i].tag==tag:
                del self.stack[i:];return
    def handle_data(self,data):
        if not getattr(self.stack[-1],"hidden",False):self.stack[-1].parts.append(data)
LABELS={"application":"510(k) Number","primaryCode":"Classification Product Code","decisionDate":"Decision Date","subsequentCodes":"Subsequent Product Codes"}
def label_text(value):
    return re.sub(r"\s+"," ",value).strip().rstrip(":").strip().casefold()
class FieldProblem(ValueError):
    def __init__(self,reason,diagnostic):
        super().__init__(reason);self.reason=reason;self.diagnostic=diagnostic
def parse(raw,encoding):
    parser=DetailParser();parser.feed(raw.decode(encoding,errors="strict"));parser.close()
    visible=[n for n in parser.elements if not n.hidden]
    candidates={}
    diagnostics={}
    for key,label in LABELS.items():
        aliases={label_text(label)}
        if key=="subsequentCodes":aliases.add(label_text("Subsequent Product Code"))
        exact=[n for n in visible if n.tag in ("td","th","dt","label","div","span","strong","b","p") and label_text(n.text()) in aliases]
        leaves=[n for n in exact if not any(c in exact for c in n.children)]
        hits={}
        for node in leaves:
            n=node
            # Ascend label-only wrappers, then pair the label with immediate
            # value siblings. This excludes navigation and unlabelled mentions.
            while n.parent and n.parent.tag not in ("root","html","body","tr","dl") and label_text(n.parent.text()) in aliases:
                n=n.parent
            parent=n.parent
            if not parent:continue
            siblings=[c for c in parent.children if not c.hidden and c.text()]
            if n not in siblings:continue
            index=siblings.index(n)
            value=None
            if parent.tag=="tr" and n.tag in ("td","th") and index==0:
                following=[c for c in siblings[1:] if c.tag in ("td","th")]
                if len(following)==1 or (key=="subsequentCodes" and following):
                    value=" ".join(c.text() for c in following)
            elif n.tag=="dt" and parent.tag=="dl" and index+1<len(siblings) and siblings[index+1].tag=="dd":
                value=siblings[index+1].text()
            elif parent.tag in ("div","p","section","li") and index==0 and len(siblings)==2 and n.tag in ("label","div","span","strong","b","p"):
                value=siblings[1].text()
            if value is not None:hits[id(n)]=(value,n.line)
        candidates[key]=list(hits.values())
        diagnostics[key]={"exactLabels":len(leaves),"structuredPairs":len(hits),"labelTags":sorted({n.tag for n in leaves}),"parentTags":sorted({n.parent.tag for n in leaves if n.parent})}
    def field(key,required=True):
        hits=candidates[key]
        if len(hits)!=1:
            if not required and not hits and not diagnostics[key]["exactLabels"]:return None,None
            raise FieldProblem("missing-or-ambiguous-"+key,diagnostics)
        return hits[0]
    key,kl=field("application");primary,pl=field("primaryCode");date,dl=field("decisionDate")
    subsequent,sl=field("subsequentCodes",False)
    if not re.fullmatch(r"K[0-9]{6}",key) or not CODE.fullmatch(primary):raise FieldProblem("invalid-key-or-primary-code",diagnostics)
    try:
        iso=dt.datetime.strptime(date,"%m/%d/%Y").date().isoformat() if "/" in date else dt.date.fromisoformat(date).isoformat()
    except ValueError:raise FieldProblem("invalid-decision-date",diagnostics) from None
    codes=[] if subsequent is None else re.split(r"[\s,;]+",subsequent.strip())
    if not all(CODE.fullmatch(c) for c in codes) or len(codes)!=len(set(codes)) or primary in codes:raise FieldProblem("invalid-subsequent-code-field",diagnostics)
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
            if "sourceSha256" in r:r["status"]="held-field-validation-failed"
            if isinstance(error,FieldProblem):r.update(validationReason=error.reason,fieldStructure=error.diagnostic)
            elif "sourceSha256" in r and isinstance(error,ValueError):r["validationReason"]="source-field-or-identity-disagreement"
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
