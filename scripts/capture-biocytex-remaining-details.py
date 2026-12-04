"""Acquire the 74 remaining pinned BioCytex detail pages, retaining minimized evidence."""
from datetime import datetime
import argparse,hashlib,importlib.util,json,pathlib,re,signal,time,urllib.error,urllib.parse
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("biocytex_detail",ROOT/"scripts/capture-biocytex-product-details.py")
detail=importlib.util.module_from_spec(spec);spec.loader.exec_module(detail)
PRIOR=ROOT/"docs/audits/biocytex-kit-detail-original-receipt-2026-12-04.json"
PIN="f16040088ecf2ba2bbea203e7aeb885943fcaf0137fd3f0bfcef41d9bd06fb3d"
class AcquisitionDeadline(RuntimeError):
    """Hard deadline for a publisher request, including redirects and streaming reads."""
def fetch_before(url,deadline):
    remaining=deadline-time.monotonic()
    if remaining<=0:raise AcquisitionDeadline("capture deadline")
    # The acquisition CLI runs on the POSIX main thread in the Ubuntu workflow.
    # Refuse an existing timer instead of silently overriding another deadline.
    if signal.getitimer(signal.ITIMER_REAL)!=(0.0,0.0):
        raise RuntimeError("existing acquisition timer")
    old=signal.getsignal(signal.SIGALRM)
    def expire(_signum,_frame):raise AcquisitionDeadline("capture deadline")
    signal.signal(signal.SIGALRM,expire)
    try:
        signal.setitimer(signal.ITIMER_REAL,remaining)
        result=detail.fetch(url)
        if time.monotonic()>=deadline:raise AcquisitionDeadline("capture deadline")
        return result
    finally:
        signal.setitimer(signal.ITIMER_REAL,0)
        signal.signal(signal.SIGALRM,old)
def remaining(prior):
    rows=prior["rows"];kits={x["ref"] for x in prior["kitDetails"]}
    if len(rows)!=91 or len({x["ref"] for x in rows})!=91 or len(kits)!=17:
        raise ValueError("prior cohort mismatch")
    out=[x for x in rows if x["ref"] not in kits]
    if len(out)!=74 or any(x["status"]!="exact_unique_detail_locator" or len(x["detailUrls"])!=1 or not detail.safe_url(x["detailUrls"][0]) for x in out):
        raise ValueError("remaining locator mismatch")
    return out
def summarize(rows):
    return {"remainingReferences":len(rows),"attempted":sum(x["status"]!="held_unattempted" for x in rows),"originalResponses":sum(x["status"]=="original_acquired" for x in rows),"exactReferenceFields":sum(bool(x.get("exactReferenceField")) for x in rows),"publisherStatusFields":sum(bool(x.get("statusFields")) for x in rows),"pdfPointerOccurrences":sum(len(x.get("publisherPdfPointers",[])) for x in rows),"distinctPdfPointers":len({u for x in rows for u in x.get("publisherPdfPointers",[])}),"unattempted":sum(x["status"]=="held_unattempted" for x in rows)}
def pinned_cohort():
    raw=PRIOR.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=PIN:raise ValueError("prior receipt digest mismatch")
    return remaining(json.loads(raw))

def receipt_utc(value):
    if not isinstance(value,str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z",value):
        raise ValueError("invalid receipt UTC timestamp")
    return datetime.fromisoformat(value[:-1]+"+00:00")

def publisher_pdf(value):
    return isinstance(value,str) and detail.safe_url(value) and urllib.parse.unquote(urllib.parse.urlsplit(value).path).lower().endswith(".pdf")

def validate_final_receipt(report,cohort):
    """Reject an incomplete checkpoint or inconsistent final disposition."""
    if report.get("status")!="bounded_capture_complete" or not report.get("finishedAtUtc") or not report.get("startedAtUtc") or report.get("priorReceiptSha256")!=PIN:
        raise ValueError("not a finalized pinned receipt")
    started=receipt_utc(report["startedAtUtc"])
    finished=receipt_utc(report["finishedAtUtc"])
    if finished<started:raise ValueError("receipt finished before it started")
    rows=report.get("rows",[])
    expected=[(x["ref"],x["detailUrls"][0]) for x in cohort]
    if [(x.get("ref"),x.get("requestedUrl")) for x in rows]!=expected:
        raise ValueError("final receipt cohort mismatch")
    reason=report.get("stopReason")
    if reason not in ("budget","publisher_rate_limit","cohort_attempted"):raise ValueError("invalid terminal reason")
    unattempted=False
    preceding=started
    rate_limited=False
    for i,row in enumerate(rows):
        status=row.get("status")
        if status not in ("original_acquired","held_detail_unavailable","held_unattempted"):
            raise ValueError("unknown row disposition")
        if status=="held_unattempted":
            unattempted=True
            if "attemptedAtUtc" in row:raise ValueError("unattempted row has timestamp")
        elif unattempted or not row.get("attemptedAtUtc"):
            raise ValueError("invalid attempted prefix")
        if status!="held_unattempted":
            attempt=receipt_utc(row["attemptedAtUtc"])
            if not preceding<=attempt<=finished:raise ValueError("attempt timestamp is outside capture order")
            preceding=attempt
        if "httpStatus" in row and (status!="held_detail_unavailable" or type(row["httpStatus"]) is not int or not 300<=row["httpStatus"]<=599 or row.get("errorType")!="HTTPError"):
            raise ValueError("invalid held HTTP response")
        evidence={"url","retrievedAtUtc","sha256","bytes","exactReferenceField","statusFields","publisherPdfPointers","disposition"}
        if status=="original_acquired":
            if not evidence.issubset(row) or not isinstance(row["url"],str) or not detail.safe_url(row["url"]) or type(row["bytes"]) is not int or not 0<row["bytes"]<=detail.MAX or not isinstance(row["sha256"],str) or len(row["sha256"])!=64 or any(c not in "0123456789abcdef" for c in row["sha256"]):
                raise ValueError("invalid acquired row")
            if not row["retrievedAtUtc"] or type(row["exactReferenceField"]) is not bool or not isinstance(row["statusFields"],list) or not isinstance(row["publisherPdfPointers"],list) or ("errorType" in row):
                raise ValueError("invalid acquired evidence")
            retrieval=receipt_utc(row["retrievedAtUtc"])
            if not attempt<=retrieval<=finished:raise ValueError("retrieval timestamp is outside capture order")
            preceding=retrieval
            statuses=row["statusFields"]
            pdfs=row["publisherPdfPointers"]
            if any(not isinstance(value,str) or value not in {"RUO","IVD","CE-IVD","CE","IVDR"} for value in statuses) or sorted(set(statuses))!=statuses:
                raise ValueError("invalid publisher status fields")
            if not all(publisher_pdf(value) for value in pdfs) or sorted(set(pdfs))!=pdfs:
                raise ValueError("invalid publisher PDF pointers")
            if not row["exactReferenceField"] and row["statusFields"]:raise ValueError("status without exact reference")
            if row["disposition"]!=("held_reference_field_verified" if row["exactReferenceField"] else "held_reference_field_unresolved"):raise ValueError("incorrect reference disposition")
        elif evidence.intersection(row):
            raise ValueError("held row contains admitted evidence")
        if row.get("httpStatus")==429:
            if rate_limited or reason!="publisher_rate_limit" or any(r["status"]!="held_unattempted" for r in rows[i+1:]):
                raise ValueError("rate limit does not terminate capture")
            rate_limited=True
    if reason=="cohort_attempted" and unattempted:raise ValueError("incomplete cohort")
    if reason=="publisher_rate_limit" and not rate_limited:raise ValueError("missing rate-limit evidence")
    if report.get("summary")!=summarize(rows):raise ValueError("receipt summary mismatch")
    return report["summary"]

def run_capture(output,budget_seconds):
    if not 30<=budget_seconds<=240:raise ValueError("budget outside bounded range")
    cohort=pinned_cohort()
    report={"scope":"Pinned prior catalogue locators for 74 non-kit references; original detail field evidence, publisher status and PDF pointers only. Not commercial equivalence, legal status, composition, rights or current availability.","priorReceiptSha256":PIN,"startedAtUtc":detail.utc_now(),"status":"capture_in_progress","rows":[{"ref":x["ref"],"requestedUrl":x["detailUrls"][0],"status":"held_unattempted"} for x in cohort]}
    def save():
        report["summary"]=summarize(report["rows"])
        output.parent.mkdir(parents=True,exist_ok=True)
        tmp=output.with_suffix(".tmp");tmp.write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8");tmp.replace(output)
    deadline=time.monotonic()+budget_seconds
    save()
    for row in report["rows"]:
        if time.monotonic()+15>=deadline:
            report["stopReason"]="budget";break
        time.sleep(.65)
        row.update(status="held_detail_unavailable",attemptedAtUtc=detail.utc_now());save()
        try:
            final,data,enc,retrieved=fetch_before(row["requestedUrl"],deadline)
            # Build evidence off-row. A response that arrives in time but whose
            # parsing, hashing or projection crosses the budget stays held.
            projected=dict(url=final,retrievedAtUtc=retrieved,sha256=hashlib.sha256(data).hexdigest(),bytes=len(data),**detail.detail(detail.parse(data,enc,final),row["ref"]))
            if time.monotonic()>=deadline:raise AcquisitionDeadline("capture deadline before admission")
            row.update(status="original_acquired",**projected)
        except AcquisitionDeadline as e:
            row["errorType"]=type(e).__name__
            report["stopReason"]="budget";save();break
        except Exception as e:
            row["errorType"]=type(e).__name__
            if isinstance(e,urllib.error.HTTPError):
                row["httpStatus"]=e.code
                if e.code==429:
                    report["stopReason"]="publisher_rate_limit";save();break
            elif isinstance(e,urllib.error.URLError):row["reasonType"]=type(e.reason).__name__
        save()
    report["finishedAtUtc"]=detail.utc_now()
    report["status"]="bounded_capture_complete"
    report.setdefault("stopReason","cohort_attempted")
    report["summary"]=summarize(report["rows"])
    validate_final_receipt(report,cohort)
    save()
    return report

def main():
    p=argparse.ArgumentParser()
    mode=p.add_mutually_exclusive_group(required=True)
    mode.add_argument("--output",type=pathlib.Path)
    mode.add_argument("--validate-receipt",type=pathlib.Path)
    p.add_argument("--budget-seconds",type=int,default=210)
    a=p.parse_args()
    if a.validate_receipt:
        summary=validate_final_receipt(json.loads(a.validate_receipt.read_text(encoding="utf-8")),pinned_cohort())
    else:
        summary=run_capture(a.output,a.budget_seconds)["summary"]
    print(json.dumps(summary))
if __name__=="__main__":main()
