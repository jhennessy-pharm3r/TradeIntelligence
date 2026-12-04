"""Acquire the 74 remaining pinned BioCytex detail pages, retaining minimized evidence."""
import argparse,hashlib,importlib.util,json,pathlib,signal,time,urllib.error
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
def main():
    p=argparse.ArgumentParser();p.add_argument("--output",type=pathlib.Path,required=True);p.add_argument("--budget-seconds",type=int,default=210);a=p.parse_args()
    if not 30<=a.budget_seconds<=240:raise ValueError("budget outside bounded range")
    raw=PRIOR.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=PIN:raise ValueError("prior receipt digest mismatch")
    prior=json.loads(raw);cohort=remaining(prior)
    report={"scope":"Pinned prior catalogue locators for 74 non-kit references; original detail field evidence, publisher status and PDF pointers only. Not commercial equivalence, legal status, composition, rights or current availability.","priorReceiptSha256":PIN,"startedAtUtc":detail.utc_now(),"status":"capture_in_progress","rows":[{"ref":x["ref"],"requestedUrl":x["detailUrls"][0],"status":"held_unattempted"} for x in cohort]}
    def save():
        report["summary"]=summarize(report["rows"])
        a.output.parent.mkdir(parents=True,exist_ok=True)
        tmp=a.output.with_suffix(".tmp");tmp.write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8");tmp.replace(a.output)
    deadline=time.monotonic()+a.budget_seconds
    save()
    for row in report["rows"]:
        if time.monotonic()+15>=deadline:
            report["stopReason"]="budget";break
        time.sleep(.65)
        row.update(status="held_detail_unavailable",attemptedAtUtc=detail.utc_now());save()
        try:
            final,data,enc,retrieved=fetch_before(row["requestedUrl"],deadline)
            row.update(status="original_acquired",url=final,retrievedAtUtc=retrieved,sha256=hashlib.sha256(data).hexdigest(),bytes=len(data),**detail.detail(detail.parse(data,enc,final),row["ref"]))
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
    save()
    print(json.dumps(report["summary"]))
if __name__=="__main__":main()
