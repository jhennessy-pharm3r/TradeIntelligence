"""Bounded original capture; broad text-layer tokens are investigation candidates only."""
import argparse,hashlib,json,pathlib,re,subprocess,tempfile,urllib.request,urllib.parse
ROOT=pathlib.Path(__file__).resolve().parents[1]
SEED=ROOT/"docs/audits/stago-global-en-2024-visual-seed-2026-12-04.json"
TOKEN=re.compile(r"(?<![A-Za-z0-9-])[0-9]{5}(?![A-Za-z0-9-])")
ROW=re.compile(r"^\s*([0-9]{5})(?=\s|$)")
class PublisherRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        u=urllib.parse.urlsplit(newurl)
        if u.scheme!="https" or u.hostname not in {"www.stago.com","stago.com"} or u.username or u.password or u.port not in (None,443): raise ValueError("redirect outside publisher")
        return super().redirect_request(req,fp,code,msg,headers,newurl)
def witnesses(pages):
    result=[]
    for i,page in enumerate(pages):
        tokens=set(TOKEN.findall(page))
        row_tokens={m.group(1) for line in page.splitlines() if (m:=ROW.match(line)) and m.group(1) in tokens}
        for ref in sorted(tokens):
            scope="body_row_start_candidate" if 5<=i<=67 and ref in row_tokens else "body_other_token" if 5<=i<=67 else "non_body_token"
            result.append({"ref":ref,"pageIndex":i,"scope":scope})
    return result
def main():
    p=argparse.ArgumentParser();p.add_argument("--output",type=pathlib.Path,required=True);a=p.parse_args()
    seed=json.loads(SEED.read_text());report={"source":seed["source"],"status":"unavailable"}
    try:
        req=urllib.request.Request(seed["source"]["url"],headers={"User-Agent":"Pharm3r public evidence replay","Accept":"application/pdf"})
        with urllib.request.build_opener(PublisherRedirect()).open(req,timeout=45) as res:
            if res.status!=200:raise ValueError("unexpected HTTP status")
            raw=res.read(60000001)
        if len(raw)>60000000 or not raw.startswith(b"%PDF-"):raise ValueError("not bounded PDF")
        report.update(sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),status="original_acquired")
        with tempfile.TemporaryDirectory() as temp:
            file=pathlib.Path(temp)/"catalogue.pdf";file.write_bytes(raw)
            data=subprocess.check_output(["pdftotext","-layout",str(file),"-"],timeout=70).decode("utf8")
        pages=data.split("\f")
        if pages and not pages[-1].strip():pages.pop()
        ws=witnesses(pages)
        actual={(x["ref"],x["pageIndex"]) for x in ws}
        expected=[{"ref":x["ref"],"pageIndex":x["pageIndex"],"found":(x["ref"],x["pageIndex"]) in actual} for x in seed["rows"]]
        report.update(pageCount=len(pages),pageWitnesses=ws,seedWitnesses=expected,summary={"allCodePagePairs":len(ws),"bodyRowStartPairs":sum(x["scope"]=="body_row_start_candidate" for x in ws),"bodyRowStartDistinctRefs":len({x["ref"] for x in ws if x["scope"]=="body_row_start_candidate"}),"allDistinctTokens":len({x["ref"] for x in ws}),"seedExpected":len(expected),"seedMatched":sum(x["found"] for x in expected)})
        report["status"]="verified_seed_witnesses" if len(pages)==seed["source"]["pageCount"] and all(x["found"] for x in expected) else "source_or_locator_discrepancy"
    except Exception as e:
        report["errorType"]=type(e).__name__
        if hasattr(e,"reason"):report["reasonType"]=type(e.reason).__name__
    a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps({k:v for k,v in report.items() if k in ("status","sha256","bytes","pageCount","summary","errorType","reasonType")}))
    if report["status"]!="verified_seed_witnesses":raise SystemExit("original/locator hold")
if __name__=="__main__":main()
