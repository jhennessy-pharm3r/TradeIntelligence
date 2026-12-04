"""Bounded acquisition of the remaining exact BioCytex publisher PDF pointers."""
import argparse, importlib.util, json, pathlib, re, urllib.parse
HERE=pathlib.Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("kit_document_capture",HERE/"capture-biocytex-kit-documents.py")
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
REQUEST=m.ROOT/"docs/audits/biocytex-remaining-document-request-2026-12-04.json"

def priority(url):
    name=urllib.parse.unquote(urllib.parse.urlsplit(url).path.rsplit("/",1)[-1])
    return 0 if re.search(r"insert|notice|ifu|instructions",name,re.I) else 1 if re.search(r"datasheet|data.sheet",name,re.I) else 2

def request():
    raw=REQUEST.read_bytes()
    q=json.loads(raw)
    cross=m.load_pin(q["crosswalk"])
    kit=m.load_pin(q["kitReceipt"])
    prior=m.load_pin(q["priorDocumentReceipt"])
    if len(cross["documentReverse"])!=119 or len(kit["kitDetails"])!=17 or len(prior["rows"])!=20:
        raise ValueError("prior denominator mismatch")
    if q["priorDocumentReceipt"]["gitBlob"]!="8d30f001c3c80af686c599901875838307003a48":
        raise ValueError("unexpected prior receipt pin")
    if prior["sourcePin"]!=q["crosswalk"] or prior["kitReceiptPin"]!=q["kitReceipt"] or prior["status"]!="complete" or prior["summary"]["originalPdfs"]!=20:
        raise ValueError("prior receipt scope mismatch")
    if any(row["status"]!="original_pdf_parsed" for row in prior["rows"]):
        raise ValueError("prior receipt not acquired")
    prior_rows={r["requestedUrl"]:r["refs"] for r in prior["rows"]}
    inventory={r["url"]:r["sourceDetailRefs"] for r in cross["documentReverse"]}
    if len(inventory)!=119 or len(prior_rows)!=20 or any(inventory.get(url)!=refs for url,refs in prior_rows.items()):
        raise ValueError("prior/inventory reverse mismatch")
    expected=sorted([{"url":r["url"],"refs":r["sourceDetailRefs"]} for r in cross["documentReverse"] if r["url"] not in prior_rows],key=lambda r:priority(r["url"]))
    if len(expected)!=99 or expected!=q["documents"] or any(not m.allowed(r["url"]) or not r["refs"] or any(not re.fullmatch(r"[A-Za-z0-9-]{1,40}",ref) for ref in r["refs"]) for r in expected):
        raise ValueError("remaining exact cohort mismatch")
    if not 30<=q["budgetSeconds"]<=210:raise ValueError("invalid capture budget")
    return q,prior,m.git_blob(raw)

def project(report,q,prior,pin):
    old={r["sha256"] for r in prior["rows"] if "sha256" in r}
    new={r["sha256"] for r in report["rows"] if "sha256" in r}
    acquired=sum(r["status"] in ("original_pdf_parsed","original_pdf_unparsed") for r in report["rows"])
    return {"priorDocumentReceiptPin":q["priorDocumentReceipt"],"requestGitBlob":pin,
            "combinedCoverage":{"publisherUrlDenominator":119,"priorAcquiredUrls":20,"newAcquiredUrls":acquired,
             "totalAcquiredUrls":20+acquired,"unacquiredUrls":99-acquired,
             "priorDistinctOriginalHashes":len(old),"newDistinctOriginalHashes":len(new),
             "sharedOriginalHashes":len(old&new),"combinedDistinctOriginalHashes":len(old|new),"runtimeAdmissions":0}}

def validate(report,q,prior,pin):
    m.validate(report,q)
    if any(report.get(k)!=v for k,v in project(report,q,prior,pin).items()):
        raise ValueError("combined receipt projection mismatch")
    if report["combinedCoverage"]["totalAcquiredUrls"]+report["combinedCoverage"]["unacquiredUrls"]!=119:
        raise ValueError("combined denominator mismatch")
    return report["combinedCoverage"]

def run(output,q,prior,pin):
    report=m.run(output,q)
    report.update(project(report,q,prior,pin))
    validate(report,q,prior,pin)
    temp=output.with_suffix(".tmp")
    temp.write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    temp.replace(output)
    return report

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    mode=parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--output",type=pathlib.Path)
    mode.add_argument("--validate-receipt",type=pathlib.Path)
    args=parser.parse_args()
    q,prior,pin=request()
    result=validate(json.loads(args.validate_receipt.read_text(encoding="utf-8")),q,prior,pin) if args.validate_receipt else run(args.output,q,prior,pin)["combinedCoverage"]
    print(json.dumps(result))
