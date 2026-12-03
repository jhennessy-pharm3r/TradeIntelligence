"""Bounded public-source acquisition for one exact upstream month.

No retry on denial, no cross-origin redirects, no raw source files in output.
The caller controls a temporary directory; only aggregate verification receipts
are emitted. This does not authorize redistribution or runtime network access.
"""
import datetime as dt
from hashlib import sha1, sha256
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import urllib.error
import urllib.request
import zipfile

from replay import COVERAGE_SHA256, UPSTREAM, MONTHS, UNKNOWN, PROJECTION_BLOBS, load_pins, verify_archive

MONTH = "2021-09"
SIZE = 112877558
ARCHIVE_SHA = "f62b11fb64d126bd2b8eb8a608461a783102ee7f30439b60ed4e37f18971429b"
ARCHIVE_URL = "https://datadashboard.fda.gov/content/sdata/Shipment-Details-2021-09.zip"
MANIFEST_URL = "https://datadashboard.fda.gov/content/sdata/shipment-data.json"
COVERAGE_URL = ("https://raw.githubusercontent.com/jhennessy-pharm3r/ImportDemo/" + UPSTREAM
                + "/data/stago/historical/coverage.json")
PDF_URL = "https://www.accessdata.fda.gov/cdrh_docs/reviews/K111822.pdf"
LIMITS = {ARCHIVE_URL: SIZE, MANIFEST_URL: 2*1024*1024,
          COVERAGE_URL: 2*1024*1024, PDF_URL: 16*1024*1024}

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def require(ok, why):
    if not ok:
        raise ValueError(why)

def fetch(url, path, opener=None):
    if url not in LIMITS:
        raise ValueError("URL outside fixed public source inventory")
    ceiling = LIMITS[url]
    opener = opener or urllib.request.build_opener(NoRedirect())
    request = urllib.request.Request(url, headers={
        "User-Agent": "Pharm3rTradeIntelligence public-source verification",
        "Accept-Encoding": "identity",
    })
    digest = sha256()
    count = 0
    with opener.open(request, timeout=45) as response:
        require(response.status == 200 and response.geturl() == url,
                "Unexpected publisher response")
        require(response.headers.get("Content-Encoding", "identity").lower() == "identity",
                "Unexpected encoded source response")
        length = response.headers.get("Content-Length")
        if length is not None:
            require(length.isdigit() and 0 < int(length) <= ceiling,
                    "Source size outside configured boundary")
        with path.open("xb") as f:
            while True:
                block = response.read(1024*1024)
                if not block:
                    break
                count += len(block)
                require(count <= ceiling, "Source exceeded configured boundary")
                digest.update(block)
                f.write(block)
        require(count > 0 and (length is None or count == int(length)),
                "Empty or incomplete publisher response")
    return {"url":url,"retrievedAt":dt.datetime.now(dt.timezone.utc).isoformat(),
            "httpStatus":200,"bytes":count,"sha256":digest.hexdigest()}

def manifest_inventory(path):
    payload=json.loads(path.read_bytes())
    periods=[]
    for group in payload["data"]:
        for item in group["months"]:
            match=re.fullmatch(r"/content/sdata/Shipment-Details-(\d{4}-\d{2})\.zip",item.get("url",""))
            if match:
                periods.append(match.group(1))
    require(bool(periods) and len(periods)==len(set(periods)), "Invalid publisher archive inventory")
    require(all(1 <= int(m[5:]) <= 12 for m in periods), "Invalid publisher archive inventory")
    return {"listedMonthCount":len(periods),"targetMonthListed":MONTH in periods,
            "firstListedMonth":min(periods),"lastListedMonth":max(periods),
            "listedMonths":sorted(periods),"addedSincePinnedCoverage":sorted(set(periods)-set(MONTHS)),
            "absentSincePinnedCoverage":sorted(set(MONTHS)-set(periods)),
            "notReplayedInPinnedCoverage":sorted(set(periods)-(set(MONTHS)-set(UNKNOWN)))}

def classify(exc):
    if isinstance(exc, urllib.error.HTTPError):
        return {"status":"http-error","httpStatus":exc.code}
    if isinstance(exc, urllib.error.URLError):
        return {"status":"network-error","reasonType":type(exc.reason).__name__}
    # Do not echo arbitrary publisher content, parser inputs, or paths.
    if isinstance(exc, ValueError) and type(exc) is ValueError:
        message=str(exc)
        safe=("Source size outside configured boundary","Source exceeded configured boundary",
              "Unexpected publisher response","Unexpected encoded source response",
              "Empty or incomplete publisher response","Invalid publisher archive inventory",
              "Publisher archive hash or size mismatch","Pinned coverage digest mismatch",
              "Target month absent from publisher inventory","Invalid FDA PDF",
              "Unexpected PDF page count","PDF page evidence anchor mismatch",
              "Pinned upstream coverage digest mismatch","Period inventory mismatch",
              "Archive inventory mismatch","Missing whole ZIP pin","Unexpected filer-only cohort",
              "Member inventory mismatch","Projection receipt mismatch","Invalid projection row",
              "Invalid or repeated observation locator","Global projected cohort mismatch",
              "Selected counts do not match pinned member receipt","Whole ZIP size mismatch",
              "Whole ZIP SHA-256 mismatch","Receipt member inventory mismatch",
              "Original ZIP member inventory mismatch","Original compressed member mismatch",
              "Original CSV schema mismatch","Selected-field schema mismatch",
              "Selected source row rejected by original schema","Selected row identity mismatch",
              "Original uncompressed member size/hash mismatch","Selected row locator absent from original member",
              "Original member count reconciliation mismatch","Original archive count identity mismatch",
              "Original archive totals mismatch","Invalid local member header","Truncated compressed member",
              "Hosted checkout head mismatch","Immutable projection tree mismatch")
        if (message in safe or re.fullmatch(r"Selected field mismatch at original CSV record \d+",message)
                or re.fullmatch(r"Pinned projection Git blob mismatch: (?:20(?:1[6-9]|2[0-6])|receipt)\.json",message)):
            return {"status":"validation-failed","reason":message}
    return {"status":"failed","errorType":type(exc).__name__}

def pdf_receipt(path):
    with path.open("rb") as f:
        require(f.read(5)==b"%PDF-", "Invalid FDA PDF")
        f.seek(max(0,path.stat().st_size-2048))
        require(b"%%EOF" in f.read(), "Invalid FDA PDF")
    # No source text is emitted, retained in artifacts, or published.
    info=subprocess.run(["pdfinfo",str(path)],check=True,capture_output=True,text=True,timeout=30)
    require(re.search(r"^Pages:\s+9\s*$",info.stdout,re.M) is not None,"Unexpected PDF page count")
    def page(num):
        data=subprocess.run(["pdftotext","-f",str(num),"-l",str(num),str(path),"-"],
                            check=True,capture_output=True,text=True,timeout=30).stdout
        return " ".join(data.casefold().split())
    p1,p2=page(1),page(2)
    require(all(x in p1 for x in ("k111822","unfractionated","low molecular weight","multi hep calibrator"))
            and all(x in p2 for x in ("bovine factor xa","human plasma","device description","hbpm/lmwh")),
            "PDF page evidence anchor mismatch")
    return {"pages":9,"checkedPages":[1,2],"anchorCheck":"passed",
            "scope":"Byte hash, page count and bounded text anchors only; no document reuse or independent semantic review implied."}

def projection_from_git(root, destination):
    """Reconcile HEAD tree, immutable object bytes, and checkout bytes separately."""
    def git(*args):
        return subprocess.run(["git","-C",str(root),*args],check=True,
                              capture_output=True,timeout=30).stdout
    def blob(data):
        return sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
    head=git("rev-parse","HEAD").decode("ascii").strip()
    require(not os.environ.get("GITHUB_SHA") or os.environ["GITHUB_SHA"]==head,
            "Hosted checkout head mismatch")
    destination.mkdir()
    entries=[]
    for name,expected in PROJECTION_BLOBS.items():
        path="src/trade-lines/"+name
        tree_pin=git("rev-parse","HEAD:"+path).decode("ascii").strip()
        data=git("cat-file","blob",tree_pin)
        actual=blob(data)
        working=(root/path).read_bytes()
        checkout_pin=blob(working)
        entries.append({"file":name,"expected":expected,"tree":tree_pin,
                        "object":actual,"checkout":checkout_pin,
                        "objectBytes":len(data),"checkoutBytes":len(working)})
        if tree_pin==actual==expected:
            (destination/name).write_bytes(data)
    tree_ok=all(x["expected"]==x["tree"]==x["object"] for x in entries)
    checkout_ok=all(x["checkout"]==x["expected"] for x in entries)
    return {"head":head,"treeMatches":tree_ok,"checkoutMatches":checkout_ok,
            "files":entries}

def main(output):
    out={"schema":"fda-bounded-source-acquisition.v1","upstreamCommit":UPSTREAM,
         "archiveMonth":MONTH,"runtimePublication":False,"reuseCleared":False,
         "sourceResults":{}}
    results=out["sourceResults"]
    root=Path(__file__).resolve().parents[2]
    try:
        with tempfile.TemporaryDirectory(prefix="fda-source-") as tmp:
            tmp=Path(tmp)
            try:
                p=tmp/"coverage.json"
                coverage=fetch(COVERAGE_URL,p)
                results["coverage"]={"status":"downloaded",**coverage}
                require(coverage["sha256"]==COVERAGE_SHA256,"Pinned coverage digest mismatch")
                projection=projection_from_git(root,tmp/"projection")
                results["projection"]={"status":"verified" if projection["treeMatches"] and projection["checkoutMatches"] else "validation-failed",**projection}
                require(projection["treeMatches"],"Immutable projection tree mismatch")
                # Replay exact Git objects, never an altered working copy. A checkout
                # discrepancy remains an explicit failed release gate.
                manifests,selected=load_pins(p,tmp/"projection")
                results["coverage"]={"status":"verified",**coverage}
            except Exception as exc:
                results["coverage"]={**results.get("coverage",{"url":COVERAGE_URL}),**classify(exc)}
                manifests=None
            stop_archive=False
            try:
                p=tmp/"manifest.json"
                acq=fetch(MANIFEST_URL,p)
                inv=manifest_inventory(p)
                results["availability"]={"status":"checked",**acq,**inv}
                stop_archive=not inv["targetMonthListed"]
            except Exception as exc:
                results["availability"]={"url":MANIFEST_URL,**classify(exc)}
                # Honor denial and do not try another path on that host.
                stop_archive=isinstance(exc,urllib.error.HTTPError) and exc.code in (401,403,429)
            if stop_archive or manifests is None:
                results["archive"]={"url":ARCHIVE_URL,"status":"not-attempted",
                                     "reason":"Publisher denial/target missing or pinned inputs unavailable"}
            else:
                try:
                    p=tmp/"archive.zip"
                    acq=fetch(ARCHIVE_URL,p)
                    results["archive"]={"status":"downloaded",**acq}
                    require(acq["bytes"]==SIZE and acq["sha256"]==ARCHIVE_SHA,
                            "Publisher archive hash or size mismatch")
                    with zipfile.ZipFile(p) as z:
                        # No file contents or filenames are published; record only whether
                        # ancillary non-CSV files or ZIP comments need separate review.
                        ancillary=sum(not i.is_dir() and not i.filename.lower().endswith(".csv")
                                      for i in z.infolist())
                        comments=sum(bool(i.comment) for i in z.infolist())+bool(z.comment)
                    replay=verify_archive(p,manifests[MONTH],selected[MONTH])
                    results["archive"].update(status="verified",replay=replay,
                                              ancillaryNonCsvMembers=ancillary,zipCommentCount=comments)
                except Exception as exc:
                    results["archive"]={**results.get("archive",{"url":ARCHIVE_URL}),**classify(exc)}
            try:
                p=tmp/"review.pdf"
                acq=fetch(PDF_URL,p)
                results["pdf"]={"status":"downloaded",**acq}
                results["pdf"].update(status="verified",**pdf_receipt(p))
            except Exception as exc:
                results["pdf"]={**results.get("pdf",{"url":PDF_URL}),**classify(exc)}
    finally:
        output.parent.mkdir(parents=True,exist_ok=True)
        output.write_text(json.dumps(out,indent=2,sort_keys=True)+"\n",encoding="utf-8")
        print(json.dumps(out,indent=2,sort_keys=True))
    return 0 if all(results.get(k,{}).get("status")=="verified"
                    for k in ("coverage","projection","archive","pdf")) else 1

if __name__=="__main__":
    import argparse
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--receipt",type=Path,required=True)
    raise SystemExit(main(p.parse_args().receipt))
