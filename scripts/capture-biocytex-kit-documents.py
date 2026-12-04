"""Bounded, minimized BioCytex kit original PDF evidence. No body redistribution."""
import argparse, datetime, hashlib, json, pathlib, re, signal, subprocess, time, urllib.error, urllib.parse, urllib.request

ROOT=pathlib.Path(__file__).resolve().parents[1]
REQUEST=ROOT/"docs/audits/biocytex-kit-document-request-2026-12-04.json"
MAX_BYTES=12*1024*1024
MAX_PAGES=80
MAX_TEXT=5*1024*1024
HOST="www.biocytex.com"
SCOPE="Original document access and exact token/label locator candidates only; no product, material, status, commercial variant, legal, or rights admission."

class BudgetStop(RuntimeError):
    pass

def utc():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00","Z")

def git_blob(raw):
    return hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()

def load_pin(pin):
    raw=(ROOT/pin["path"]).read_bytes()
    if git_blob(raw)!=pin["gitBlob"]:
        raise ValueError("pinned source changed")
    return json.loads(raw)

def allowed(url):
    try:
        u=urllib.parse.urlsplit(url)
        path=urllib.parse.unquote(u.path)
        return (u.scheme=="https" and u.netloc==HOST and not u.query and not u.fragment
                and path.startswith("/sites/stago_biocytex/files/")
                and path.lower().endswith(".pdf") and not any(x in (".","..") for x in path.split("/"))
                and not any(ord(c)<32 for c in path))
    except (ValueError,TypeError):
        return False

def select(cross,kit_refs):
    def candidate(row):
        name=urllib.parse.unquote(urllib.parse.urlsplit(row["url"]).path.rsplit("/",1)[-1])
        return any(r in kit_refs for r in row["sourceDetailRefs"]) and bool(
            re.match(r"EN[_ ]package[ #_]+insert|NoticeEN-|CPB0158 - Notice CP010 \(ENG\)|Datasheet_CP068-",name,re.I))
    return [{"url":x["url"],"refs":x["sourceDetailRefs"]} for x in cross["documentReverse"] if candidate(x)]

def pinned_request():
    q=json.loads(REQUEST.read_text(encoding="utf-8"))
    cross=load_pin(q["crosswalk"])
    kit=load_pin(q["kitReceipt"])
    refs={x["ref"] for x in kit["kitDetails"]}
    expected=select(cross,refs)
    if len(refs)!=17 or len(cross["documentReverse"])!=119 or not 15<=len(expected)<=22 or expected!=q["documents"] or len({r["url"] for r in expected})!=len(expected):
        raise ValueError("candidate denominator mismatch")
    if any(not allowed(r["url"]) or not r["refs"] or not set(r["refs"])<=refs for r in expected):
        raise ValueError("candidate source mismatch")
    if not 30<=q["budgetSeconds"]<=240:
        raise ValueError("invalid capture budget")
    return q

class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not allowed(newurl):
            raise ValueError("redirect outside pinned publisher PDF scope")
        return super().redirect_request(req,fp,code,msg,headers,newurl)

def remaining(deadline):
    left=deadline-time.monotonic()
    if left<=0:
        raise BudgetStop("capture deadline")
    return left

def retrieve(url,deadline):
    if not allowed(url):
        raise ValueError("publisher URL outside scope")
    if signal.getitimer(signal.ITIMER_REAL)!=(0.0,0.0):
        raise RuntimeError("unexpected timer")
    old=signal.getsignal(signal.SIGALRM)
    def expire(_sig,_frame):
        raise BudgetStop("capture deadline")
    signal.signal(signal.SIGALRM,expire)
    try:
        signal.setitimer(signal.ITIMER_REAL,remaining(deadline))
        req=urllib.request.Request(url,headers={"User-Agent":"Pharm3r public evidence verification","Accept":"application/pdf"})
        with urllib.request.build_opener(SafeRedirect()).open(req,timeout=min(15,remaining(deadline))) as res:
            final=res.geturl()
            if not allowed(final):
                raise ValueError("unexpected final URL")
            data=res.read(MAX_BYTES+1)
        remaining(deadline)
        if not 0<len(data)<=MAX_BYTES or not data.startswith(b"%PDF-"):
            raise ValueError("unrecognized or over-limit original PDF")
        return final,data,utc()
    finally:
        signal.setitimer(signal.ITIMER_REAL,0)
        signal.signal(signal.SIGALRM,old)

def analyze_text(text,page_count,refs):
    pages=text.split("\f")
    if pages and not pages[-1].strip():
        pages.pop()
    if len(pages)!=page_count:
        raise ValueError("PDF page count mismatch")
    out=[]
    for ref in refs:
        if not re.fullmatch(r"[A-Za-z0-9-]{1,40}",ref):
            raise ValueError("unexpected reference syntax")
        token=re.compile(r"(?<![A-Za-z0-9-])"+re.escape(ref)+r"(?![A-Za-z0-9-])",re.I)
        # Strict same-line label witness, not an identity/admission decision.
        field=re.compile(r"^\s*(?:REF|Catalogue\s+(?:No\.?|Number)|Catalog\s+(?:No\.?|Number)|Reference)\s*[:#]?\s*"+re.escape(ref)+r"(?![A-Za-z0-9-])(?:\s|$)",re.I)
        out.append({"ref":ref,"tokenPages":[i for i,p in enumerate(pages,1) if token.search(p)],
                    "labelCandidatePages":[i for i,p in enumerate(pages,1) if any(field.search(line) for line in p.splitlines())]})
    return {"pageCount":page_count,"textPages":sum(bool(p.strip()) for p in pages),"referenceWitnesses":out}

def inspect(data,refs,deadline):
    try:
        info=subprocess.run(["pdfinfo","-"],input=data,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,
                            check=True,timeout=min(15,remaining(deadline))).stdout.decode("utf-8",errors="replace")
        match=re.search(r"^Pages:\s+([0-9]+)\s*$",info,re.M)
        if not match or not 1<=int(match.group(1))<=MAX_PAGES:
            raise ValueError("page budget or metadata")
        pages=int(match.group(1))
        raw=subprocess.run(["pdftotext","-layout","-enc","UTF-8","-","-"],input=data,stdout=subprocess.PIPE,
                           stderr=subprocess.DEVNULL,check=True,timeout=min(25,remaining(deadline))).stdout
        if len(raw)>MAX_TEXT:
            raise ValueError("extraction output exceeds budget")
        answer=analyze_text(raw.decode("utf-8"),pages,refs)
        remaining(deadline)
        return answer
    except subprocess.TimeoutExpired:
        remaining(deadline)
        raise

def summary(rows):
    return {"requestedDocuments":len(rows),"attempted":sum(r["status"]!="held_unattempted" for r in rows),
            "originalPdfs":sum(r["status"] in ("original_pdf_parsed","original_pdf_unparsed") for r in rows),
            "parsedPdfs":sum(r["status"]=="original_pdf_parsed" for r in rows),
            "distinctOriginalHashes":len({r["sha256"] for r in rows if "sha256" in r}),
            "documentReferenceTokenPairs":sum(bool(w["tokenPages"]) for r in rows for w in r.get("referenceWitnesses",[])),
            "labelCandidatePairs":sum(bool(w["labelCandidatePages"]) for r in rows for w in r.get("referenceWitnesses",[])),
            "unattempted":sum(r["status"]=="held_unattempted" for r in rows),"runtimeAdmissions":0}

def validate(report,q):
    if report.get("scope")!=SCOPE or report.get("status")!="complete" or not report.get("finishedAtUtc") or report.get("stopReason") not in ("cohort_attempted","budget","publisher_rate_limit"):
        raise ValueError("not a finalized receipt")
    if report.get("sourcePin")!=q["crosswalk"] or report.get("kitReceiptPin")!=q["kitReceipt"]:
        raise ValueError("source pins differ")
    rows=report["rows"]
    if [{"url":r["requestedUrl"],"refs":r["refs"]} for r in rows]!=q["documents"]:
        raise ValueError("cohort mismatch")
    prefix=False
    for i,r in enumerate(rows):
        status=r["status"]
        if status not in ("held_unattempted","held_original_unavailable","original_pdf_unparsed","original_pdf_parsed"):
            raise ValueError("bad status")
        if status=="held_unattempted":
            prefix=True
            if "attemptedAtUtc" in r:
                raise ValueError("unattempted timestamp")
        elif prefix or not r.get("attemptedAtUtc"):
            raise ValueError("attempt order")
        if status.startswith("original_pdf_"):
            if not allowed(r["finalUrl"]) or not re.fullmatch(r"[0-9a-f]{64}",r["sha256"]) or type(r["bytes"]) is not int or not 0<r["bytes"]<=MAX_BYTES or not r.get("retrievedAtUtc"):
                raise ValueError("invalid source fingerprint")
        elif any(k in r for k in ("sha256","bytes","finalUrl","retrievedAtUtc","referenceWitnesses")):
            raise ValueError("unavailable source has witness")
        if status=="original_pdf_parsed":
            if not 1<=r["pageCount"]<=MAX_PAGES or not 0<=r["textPages"]<=r["pageCount"] or [w["ref"] for w in r["referenceWitnesses"]]!=r["refs"]:
                raise ValueError("parsed projection mismatch")
            for w in r["referenceWitnesses"]:
                for k in ("tokenPages","labelCandidatePages"):
                    if sorted(set(w[k]))!=w[k] or any(type(p) is not int or p<1 or p>r["pageCount"] for p in w[k]):
                        raise ValueError("invalid page locator")
                if not set(w["labelCandidatePages"])<=set(w["tokenPages"]):
                    raise ValueError("label witness lacks token")
        elif "referenceWitnesses" in r or "pageCount" in r or "textPages" in r:
            raise ValueError("unparsed document has text witness")
        if r.get("httpStatus")==429 and (report["stopReason"]!="publisher_rate_limit" or any(x["status"]!="held_unattempted" for x in rows[i+1:])):
            raise ValueError("rate limit not terminal")
    if report["stopReason"]=="cohort_attempted" and prefix:
        raise ValueError("incomplete cohort")
    if report["stopReason"]=="publisher_rate_limit" and not any(r.get("httpStatus")==429 for r in rows):
        raise ValueError("missing 429")
    if report.get("summary")!=summary(rows):
        raise ValueError("summary mismatch")
    return report["summary"]

def run(output,q):
    report={"scope":SCOPE,"sourcePin":q["crosswalk"],"kitReceiptPin":q["kitReceipt"],
            "startedAtUtc":utc(),"status":"in_progress","rows":[{"requestedUrl":x["url"],"refs":x["refs"],"status":"held_unattempted"} for x in q["documents"]]}
    def save():
        output.parent.mkdir(parents=True,exist_ok=True)
        report["summary"]=summary(report["rows"])
        temp=output.with_suffix(".tmp")
        temp.write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
        temp.replace(output)
    deadline=time.monotonic()+q["budgetSeconds"]
    save()
    for r in report["rows"]:
        if time.monotonic()+10>=deadline:
            report["stopReason"]="budget";break
        time.sleep(.75)
        r.update(status="held_original_unavailable",attemptedAtUtc=utc());save()
        try:
            final,data,captured=retrieve(r["requestedUrl"],deadline)
            original={"finalUrl":final,"retrievedAtUtc":captured,"sha256":hashlib.sha256(data).hexdigest(),"bytes":len(data)}
            remaining(deadline)
            r.update(status="original_pdf_unparsed",**original);save()
            try:
                projected=inspect(data,r["refs"],deadline)
                remaining(deadline)
                r.update(status="original_pdf_parsed",**projected)
            except BudgetStop:
                raise
            except Exception as e:
                r["parseErrorType"]=type(e).__name__
        except BudgetStop as e:
            r["errorType"]=type(e).__name__;report["stopReason"]="budget";save();break
        except Exception as e:
            r["errorType"]=type(e).__name__
            if isinstance(e,urllib.error.HTTPError):
                r["httpStatus"]=e.code
                if e.code==429:
                    report["stopReason"]="publisher_rate_limit";save();break
        save()
    report.update(status="complete",finishedAtUtc=utc())
    report.setdefault("stopReason","cohort_attempted")
    report["summary"]=summary(report["rows"])
    validate(report,q);save()
    return report

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    mode=parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--output",type=pathlib.Path)
    mode.add_argument("--validate-receipt",type=pathlib.Path)
    args=parser.parse_args()
    q=pinned_request()
    print(json.dumps(validate(json.loads(args.validate_receipt.read_text(encoding="utf-8")),q) if args.validate_receipt else run(args.output,q)["summary"]))
