#!/usr/bin/env python3
"""Bounded exact REF witness verification from four public HTML sources.

Records only factual identifiers, SHA-256 and structural source locators.
No raw HTML, descriptions, images, tables, cookies or private identifiers are
retained. A rendered witness never constitutes regulatory or ownership proof.
"""
import datetime, hashlib, json, re, sys, urllib.request, urllib.error
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT=Path(__file__).resolve().parents[1]
SEED=ROOT/"docs/audits/stago-group-brand-catalogue-seed-2026-12-04.json"
ALLOWED={"www.biocytex.com","biocytex.com","agrobio.stago.com","hemosonics.com","www.hemosonics.com"}
MAX_BYTES=8*1024*1024

def normalized(text):
    return " ".join(text.split())

class Parser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack=[]
        self.items=[]
        self.hidden=0
    def handle_starttag(self,tag,attrs):
        if tag in ("script","style","template"):
            self.hidden+=1
        if tag in ("li","tr","td","th"):
            self.stack.append({"tag":tag,"parts":[],"cells":[],"line":self.getpos()[0],"nested":False})
    def handle_data(self,data):
        if not self.hidden:
            for item in self.stack:
                item["parts"].append(data)
    def handle_endtag(self,tag):
        if tag in ("script","style","template"):
            self.hidden=max(0,self.hidden-1)
        if tag not in ("li","tr","td","th"):
            return
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i]["tag"]==tag:
                item=self.stack.pop(i)
                item["text"]=normalized(" ".join(item["parts"]))
                if tag in ("td","th"):
                    parent=next((p for p in reversed(self.stack) if p["tag"]=="tr"),None)
                    if parent is not None:
                        parent["cells"].append(item["text"])
                if tag=="li":
                    for parent in self.stack:
                        if parent["tag"]=="li":
                            parent["nested"]=True
                if tag in ("li","tr"):
                    self.items.append(item)
                break

class BoundedRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        u=urlsplit(newurl)
        if u.scheme!="https" or u.hostname not in ALLOWED or u.username or u.password or u.port not in (None,443):
            raise ValueError("redirect outside allowed catalogue publishers")
        if u.hostname!=urlsplit(req.full_url).hostname and {u.hostname,urlsplit(req.full_url).hostname} not in ({"www.biocytex.com","biocytex.com"},{"www.hemosonics.com","hemosonics.com"}):
            raise ValueError("cross-publisher redirect")
        return super().redirect_request(req,fp,code,msg,headers,newurl)

def fetch(url):
    u=urlsplit(url)
    if u.scheme!="https" or u.hostname not in ALLOWED or u.username or u.password or u.port not in (None,443):
        raise ValueError("non-public publisher")
    opener=urllib.request.build_opener(BoundedRedirect())
    req=urllib.request.Request(url,headers={"User-Agent":"Pharm3r catalogue-source-verification/1.0","Accept":"text/html"})
    with opener.open(req,timeout=45) as response:
        if response.status!=200 or response.headers.get_content_type() not in ("text/html","application/xhtml+xml"):
            raise ValueError("not an original HTML page")
        data=response.read(MAX_BYTES+1)
        if len(data)>MAX_BYTES:
            raise ValueError("source exceeds bound")
        return response.geturl(),data,response.headers.get_content_charset() or "utf-8"

def witness(raw,encoding,source):
    parser=Parser()
    parser.feed(raw.decode(encoding,errors="strict"))
    result=[]
    for ref in source["refs"]:
        locations=[]
        for item in parser.items:
            if source["kind"]=="table":
                matches=item["tag"]=="tr" and ref in item["cells"]
            else:
                matches=item["tag"]=="li" and not item["nested"] and re.match(r"^"+re.escape(ref)+r"(?:\s|$)",item["text"]) is not None
            if matches:
                locations.append({"htmlLine":item["line"],"element":item["tag"]})
        result.append({"reference":ref,"locators":locations,"status":"original-structure-matched" if locations else "not-matched"})
    return result

def main(output):
    seed=json.loads(SEED.read_text())
    receipts=[]
    for source in seed["sources"]:
        row={"id":source["id"],"publisher":source["publisher"],"scope":source["scope"],"url":source["url"],"capturedUtc":datetime.datetime.now(datetime.timezone.utc).isoformat(),"requestedReferences":len(source["refs"])}
        try:
            url,raw,encoding=fetch(source["url"])
            result=witness(raw,encoding,source)
            matched=sum(x["status"]=="original-structure-matched" for x in result)
            row.update(finalUrl=url,sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),encoding=encoding,matchedReferences=matched,unmatchedReferences=len(result)-matched,observations=result,status="matched-seed" if matched==len(result) else "partial-seed")
        except (OSError,ValueError,LookupError,urllib.error.URLError) as exc:
            row.update(status="capture-unavailable",error=type(exc).__name__,matchedReferences=0,unmatchedReferences=len(source["refs"]))
        receipts.append(row)
        print("SOURCE",row["id"],row["status"],row["matchedReferences"],"/",row["requestedReferences"],flush=True)
    payload={"schemaVersion":1,"scope":"Original public HTML exact identifier witnesses, not a complete brand catalogue, unique product master, redistribution-rights clearance or regulatory determination. Raw pages excluded.","sources":receipts,"requested":sum(r["requestedReferences"] for r in receipts),"matched":sum(r["matchedReferences"] for r in receipts)}
    output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text(json.dumps(payload,indent=2)+"\n")
    print("STAGO_BRAND_CATALOGUE_RECEIPT "+json.dumps(payload,separators=(",",":")),flush=True)
    return 0 if payload["matched"]==payload["requested"] else 1

if __name__=="__main__":
    raise SystemExit(main(Path(sys.argv[1])))
