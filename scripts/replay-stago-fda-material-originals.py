"""Bounded public-source byte receipt. No PDFs, extracted text, personal data or screenshots in output."""
import datetime
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPECS = ROOT / "docs/parity/stago-fda-material-source-witnesses.json"
HOST = "www.accessdata.fda.gov"
MAX_BYTES = 20 * 1024 * 1024

class SamePublisherRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        parsed = urllib.parse.urlsplit(newurl)
        if parsed.scheme != "https" or parsed.hostname != HOST or parsed.username or parsed.password or parsed.port not in (None,443):
            raise ValueError("unexpected redirect")
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def normalized(value):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFKC", value).replace("®","").replace("’","'").replace("–","-").lower()).strip()

def fetch_pdf(url):
    opener = urllib.request.build_opener(SamePublisherRedirect())
    request = urllib.request.Request(url, headers={"User-Agent":"Pharm3r TradeIntelligence public-source evidence replay/1.0", "Accept":"application/pdf,application/octet-stream"})
    with opener.open(request, timeout=30) as response:
        if response.getcode() != 200 or urllib.parse.urlsplit(response.geturl()).hostname != HOST:
            raise ValueError("unexpected response")
        content = response.read(MAX_BYTES+1)
        if not content.startswith(b"%PDF-") or len(content) > MAX_BYTES:
            raise ValueError("not a bounded PDF")
        return content

def run_command(args):
    return subprocess.run(args, check=True, capture_output=True, timeout=25).stdout.decode("utf-8", "replace")

def inspect_source(spec):
    decision = spec["id"]
    if not re.fullmatch(r"K\d{6}",decision):
        raise ValueError("invalid fixed decision")
    url = f"https://{HOST}/cdrh_docs/reviews/{decision}.pdf"
    row = {"decision":decision,"url":url,"required":spec["required"],"visualStatus":spec["visualStatus"],
           "capturedUtc":datetime.datetime.now(datetime.timezone.utc).isoformat(),
           "captures":[],"sameBytes":False,"pages":None,"pageAnchors":[],"priorPinMatched":None,
           "status":"held"}
    try:
        first = fetch_pdf(url)
        row["captures"].append({"sha256":hashlib.sha256(first).hexdigest(),"bytes":len(first)})
        second = fetch_pdf(url)
        row["captures"].append({"sha256":hashlib.sha256(second).hexdigest(),"bytes":len(second)})
        row["sameBytes"] = first == second
        if not row["sameBytes"]:
            raise ValueError("capture bytes differ")
        if spec["priorSha256"]:
            row["priorPinMatched"] = row["captures"][0] == {"sha256":spec["priorSha256"],"bytes":spec["priorBytes"]}
            if not row["priorPinMatched"]:
                raise ValueError("previous exact PDF pin differs")
        with tempfile.TemporaryDirectory() as td:
            p=Path(td)/"source.pdf"
            p.write_bytes(first)
            meta=run_command(["pdfinfo",str(p)])
            matched=re.search(r"(?m)^Pages:\s+(\d+)\s*$",meta)
            row["pages"]=int(matched.group(1)) if matched else None
            if row["pages"] != spec["pages"]:
                raise ValueError("physical page count differs")
            for a in spec["anchors"]:
                page=a["page"]
                if not isinstance(page,int) or not 1<=page<=row["pages"]:
                    raise ValueError("invalid page locator")
                text=normalized(run_command(["pdftotext","-f",str(page),"-l",str(page),str(p),"-"]))
                flags=[normalized(term) in text for term in a["terms"]]
                row["pageAnchors"].append({"page":page,"checked":len(flags),"matched":sum(flags),"allMatched":all(flags)})
            if not all(x["allMatched"] for x in row["pageAnchors"]):
                raise ValueError("page-local anchor check failed")
        row["status"]="byte-and-anchor-check-passed"
    except urllib.error.HTTPError as exc:
        row["error"]={"kind":"http","status":exc.code}
    except (urllib.error.URLError,TimeoutError,subprocess.SubprocessError,ValueError,OSError) as exc:
        row["error"]={"kind":type(exc).__name__,"detail":str(exc)[:200] if isinstance(exc,ValueError) else None}
    return row

def main():
    if len(sys.argv)!=2:
        raise SystemExit("provide receipt output path")
    policy=json.loads(SPECS.read_text())
    sources=[inspect_source(spec) for spec in policy["sources"]]
    result={"schemaVersion":1,"scope":"Byte and page-anchor receipt only, not visual, semantic, rights or runtime admission. No original contents retained.","sources":sources,
            "passedRequired":all(s["status"]=="byte-and-anchor-check-passed" for s in sources if s["required"])}
    out=Path(sys.argv[1]);out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(result,indent=2)+"\n")
    for s in sources:
        print(s["decision"],s["status"],s["captures"],s.get("error"),s["pageAnchors"],flush=True)
    return 0 if result["passedRequired"] else 1

if __name__=="__main__":
    raise SystemExit(main())
