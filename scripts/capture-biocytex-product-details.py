"""Bounded BioCytex detail locator and 17 kit detail acquisition. No raw HTML or PDFs retained."""
from datetime import datetime,timezone
import argparse,hashlib,html.parser,json,pathlib,re,time,urllib.request,urllib.parse,urllib.error
ROOT=pathlib.Path(__file__).resolve().parents[1]
HOSTS={"www.biocytex.com","biocytex.com"}
CATALOG="https://www.biocytex.com/products-services/catalogue/"
MAX=8*1024*1024
KIT_REFS={"7008","7014","7502","CP068","7004","7005","7804","7803","7501","7503","7802","7801","CP010","7011","CP011","CP051","7301"}
def utc_now(): return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00","Z")
def normalized(text): return " ".join(text.split())
def safe_url(url):
    p=urllib.parse.urlsplit(url)
    return p.scheme=="https" and p.hostname in HOSTS and not p.username and not p.password and p.port in (None,443)
class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not safe_url(newurl):raise ValueError("redirect outside publisher")
        return super().redirect_request(req,fp,code,msg,headers,newurl)
def fetch(url):
    if not safe_url(url):raise ValueError("non-publisher URL")
    req=urllib.request.Request(url,headers={"User-Agent":"Pharm3r public source verification","Accept":"text/html"})
    with urllib.request.build_opener(Redirect()).open(req,timeout=12) as res:
        if res.status!=200 or res.headers.get_content_type() not in ("text/html","application/xhtml+xml"):raise ValueError("unexpected source response")
        raw=res.read(MAX+1)
        if len(raw)>MAX:raise ValueError("oversize HTML")
        return res.geturl(),raw,res.headers.get_content_charset() or "utf-8",utc_now()
class Page(html.parser.HTMLParser):
    def __init__(self,url):
        super().__init__(convert_charrefs=True);self.url=url;self.lis=[];self.items=[];self.links=[];self.visible=[];self.hidden=0
    def handle_starttag(self,tag,attrs):
        if tag in ("script","style","template"):self.hidden+=1
        if self.hidden:return
        if tag=="li":self.lis.append({"line":self.getpos()[0],"parts":[],"links":[],"nested":False})
        if tag=="a":
            href=dict(attrs).get("href")
            if href:
                url=urllib.parse.urljoin(self.url,href)
                if safe_url(url):
                    self.links.append(url)
                    for item in self.lis:item["links"].append(url)
    def handle_endtag(self,tag):
        if tag in ("script","style","template"):self.hidden=max(0,self.hidden-1)
        if tag=="li" and self.lis:
            item=self.lis.pop();item["text"]=normalized(" ".join(item.pop("parts")));self.items.append(item)
            for parent in self.lis:parent["nested"]=True
    def handle_data(self,data):
        if self.hidden:return
        if data.strip():self.visible.append(normalized(data))
        for item in self.lis:item["parts"].append(data)
def parse(raw,encoding,url):
    p=Page(url);p.feed(raw.decode(encoding,errors="strict"));p.close();return p
def discover(page,refs):
    rows=[]
    for ref in refs:
        items=[x for x in page.items if not x["nested"] and re.match(r"^"+re.escape(ref)+r"(?:\s|$)",x["text"])]
        urls=sorted({url for x in items for url in x["links"] if "/products-services/" in urllib.parse.urlsplit(url).path})
        rows.append({"ref":ref,"htmlLines":[x["line"] for x in items],"detailUrls":urls,"status":"exact_unique_detail_locator" if len(urls)==1 else "held_missing_or_multiple_locator"})
    return rows
def detail(page,ref):
    text=" ".join(page.visible)
    reference=bool(re.search(r"\bReference\s*[: ]?\s*"+re.escape(ref)+r"(?![A-Za-z0-9-])",text,re.I))
    statuses=sorted({m.group(1).upper() for m in re.finditer(r"\bStatus\s*[: ]?\s*(RUO|IVD|CE-IVD|CE|IVDR)(?![A-Za-z0-9-])",text,re.I)})
    pdfs=sorted({u for u in page.links if urllib.parse.unquote(urllib.parse.urlsplit(u).path).lower().endswith(".pdf")})
    # PDF pointers are document leads, not verified content or attribution.
    return {"exactReferenceField":reference,"statusFields":statuses if reference else [],"publisherPdfPointers":pdfs,"disposition":"held_reference_field_verified" if reference else "held_reference_field_unresolved"}
def main():
    p=argparse.ArgumentParser();p.add_argument("--output",type=pathlib.Path,required=True);a=p.parse_args()
    prior=json.loads((ROOT/"docs/audits/stago-group-brand-catalogue-original-receipt-2026-12-04.json").read_text())
    brand=next(x for x in prior["sources"] if x["id"]=="biocytex-en-catalogue")
    refs=[x["reference"] for x in brand["observations"]]
    if len(set(refs))!=91 or not KIT_REFS.issubset(refs):raise ValueError("pinned denominator changed")
    report={"scope":"Original HTML exact product page references and publisher-stated use status, document pointers only; no current regulatory determination, raw source, product equivalence or rights claim.","status":"unavailable","catalogueUrl":CATALOG,"rows":[],"kitDetails":[]}
    def save():a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(report,indent=2)+"\n")
    try:
        url,raw,encoding,captured=fetch(CATALOG);digest=hashlib.sha256(raw).hexdigest()
        report.update(catalogueRetrievedAtUtc=captured,catalogueSha256=digest,catalogueBytes=len(raw),priorCatalogueHashMatches=digest==brand["sha256"],status="catalogue_acquired")
        if digest!=brand["sha256"]:
            _,second,_,repeat_captured=fetch(CATALOG)
            report["repeatCaptureRetrievedAtUtc"]=repeat_captured
            report["repeatCaptureSha256"]=hashlib.sha256(second).hexdigest()
            if report["repeatCaptureSha256"]!=digest:raise ValueError("unstable catalogue vintage")
        report["rows"]=discover(parse(raw,encoding,url),refs);save()
        for row in report["rows"]:
            if row["ref"] not in KIT_REFS:continue
            item={"ref":row["ref"],"status":"held_detail_unavailable"}
            try:
                if row["status"]!="exact_unique_detail_locator":raise ValueError("ambiguous detail URL")
                time.sleep(0.5)
                final,data,enc,captured=fetch(row["detailUrls"][0])
                item.update(url=final,retrievedAtUtc=captured,sha256=hashlib.sha256(data).hexdigest(),bytes=len(data),status="original_acquired",**detail(parse(data,enc,final),row["ref"]))
            except Exception as e:
                item["errorType"]=type(e).__name__
                if isinstance(e,urllib.error.HTTPError):
                    item["httpStatus"]=e.code
                    if e.code==429:
                        report["kitDetails"].append(item);break
            report["kitDetails"].append(item);save()
        attempted={x["ref"] for x in report["kitDetails"]}
        for ref in sorted(KIT_REFS-attempted):report["kitDetails"].append({"ref":ref,"status":"held_unattempted"})
        report["summary"]={"catalogueRefs":len(refs),"uniqueDetailLocators":sum(x["status"]=="exact_unique_detail_locator" for x in report["rows"]),"kitRefs":len(KIT_REFS),"kitOriginals":sum(x["status"]=="original_acquired" for x in report["kitDetails"]),"exactKitReferenceFields":sum(bool(x.get("exactReferenceField")) for x in report["kitDetails"]),"kitStatusFields":sum(bool(x.get("statusFields")) for x in report["kitDetails"]),"pdfPointerOccurrences":sum(len(x.get("publisherPdfPointers",[])) for x in report["kitDetails"])}
        report["status"]="bounded_capture_complete"
    except Exception as e:report["errorType"]=type(e).__name__
    finally:save()
    print(json.dumps({k:v for k,v in report.items() if k in ("status","summary","errorType","catalogueSha256","priorCatalogueHashMatches")}))
    if report["status"]!="bounded_capture_complete":raise SystemExit("catalogue source hold")
if __name__=="__main__":main()
