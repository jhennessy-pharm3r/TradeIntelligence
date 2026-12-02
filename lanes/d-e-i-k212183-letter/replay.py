"""Replay selected first-page FDA administrative metadata; no attachments or review text."""
from hashlib import sha256
from html import unescape
import json
from pathlib import Path
import re
from subprocess import run
import sys

KEY = "K212183"
DATE = "2023-06-07"
NAMES = "STA R Max 3, STA Compact Max 3"
PDF = ("letter.pdf", 2450164, "e3dd4745d14353ea80574a66d81757811752a03fcb1fe5b5fc6f0a73d46e3823",
       "https://www.accessdata.fda.gov/cdrh_docs/pdf21/K212183.pdf")
HTML = ("detail.html", 38720, "529b340d97157aa9beef9d5e9e7673b598bddd1a29005b7cea403871130187ba",
        "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K212183")
ARCHIVE_RECEIPT = "4db4d04ff4e98d0e14c35c4a9f5473ebf7bc99e8ae081d7260ef165be277392d"


def require(ok, detail):
    if not ok:
        raise ValueError(detail)


def verified(raw, spec):
    name,size,h,_ = spec
    require(len(raw)==size and sha256(raw).hexdigest()==h, "Unreviewed original bytes: "+name)
    return raw


def pdf_fields(text):
    lines = [" ".join(x.split()) for x in text.splitlines() if x.strip()]
    for label, value in [("Re: ",KEY),("Trade/Device Name: ",NAMES)]:
        require([x for x in lines if x.startswith(label)] == [label+value], "Wrong or duplicate PDF field: "+label)
    date_lines = [x for x in lines if re.fullmatch(r"[A-Z][a-z]+ \d{1,2}, \d{4}",x)]
    require(date_lines==["June 7, 2023"], "Wrong or duplicate printed letter date")
    return {"letterDate":DATE,"reference":KEY,"deviceNamesAsPrinted":NAMES,"pdfPage":1}


def detail_fields(text):
    expected = {"510(k) Number":KEY,"Device Name":NAMES,"Decision Date":"06/07/2023",
                "Decision":"Substantially Equivalent (SESE)","Classification Product Code":"JPA"}
    for label,value in expected.items():
        cells=re.findall(r"<th[^>]*>"+re.escape(label)+r"\s*</th>\s*<td[^>]*>(.*?)</td>",text,re.S)
        norm=[" ".join(unescape(re.sub(r"<[^>]*>"," ",s)).split()) for s in cells]
        require(norm==[value],"Wrong or duplicate FDA detail field: "+label)
    return {"decisionDate":DATE,"decisionCode":"SESE","productCode":"JPA"}


def compare_archive(src):
    require(sha256(src).hexdigest()==ARCHIVE_RECEIPT,"Reviewed archive receipt changed")
    matches=[r for r in json.loads(src)["rows"] if r["kNumber"]==KEY]
    require(len(matches)==1,"Existing exact archive key missing or duplicate")
    r=matches[0]
    require((r["decisionDate"],r["deviceName"],r["decisionCode"],r["productCode"],r["recordNumber"])
            ==(DATE,NAMES,"SESE","JPA",68441),"Archive and original detail disagree")
    return {"existingArchiveLogicalRecord":r["recordNumber"],"existingArchiveReceiptSha256":ARCHIVE_RECEIPT}


def parse_pdf(raw):
    meta=run(["pdfinfo","-"],input=raw,capture_output=True,check=True,timeout=20).stdout.decode("utf8")
    require(re.search(r"(?m)^Pages:\s+19$",meta),"Unexpected original page count")
    # The first-page metadata only; no review pages, images, attachments, or stdout source text.
    first=run(["pdftotext","-f","1","-l","1","-layout","-enc","UTF-8","-","-"],
              input=raw,capture_output=True,check=True,timeout=20).stdout.decode("utf8")
    return pdf_fields(first)


def evidence(spec, locator):
    return {"name":spec[0],"bytes":spec[1],"sha256":spec[2],"url":spec[3],"locator":locator}


def build(root):
    pdf=parse_pdf(verified((root/PDF[0]).read_bytes(),PDF))
    detail=detail_fields(verified((root/HTML[0]).read_bytes(),HTML).decode("utf8"))
    main=Path(__file__).resolve().parents[1] / "d-e-decisions" / "decision-receipt.json"
    known=compare_archive(main.read_bytes())
    return {
        "schema":"fda-k212183-original-letter-v1",
        "publisher":"U.S. Food and Drug Administration",
        "reviewedOn":"2026-12-02",
        "observations":{**pdf,**detail,**known},
        "sources":[evidence(PDF,"physical page 1: printed date, reference and Trade/Device Name line"),
                   evidence(HTML,"510(k) Number, Device Name, Decision Date, Decision and Classification Product Code")],
        "coverage":{"originalDocumentPages":19,"parsedAdministrativePages":1,"identicalPdfCaptures":2,
                    "verifiedExistingDecisionKeys":1,"newDecisionKeys":0,"appRecordsAdded":0},
        "limits":[
            "FDA letter PDF, detail page and previously reviewed archive represent the same historical K212183 decision.",
            "Both printed names stay on one decision. No commercial identity, catalogue/REF/DI, site, partner or shipment match.",
            "No present status, authorization inference, review methods/findings, attachments, individuals, addresses or raw PDF included.",
        ],
    }


if __name__=="__main__":
    if len(sys.argv)!=2: raise SystemExit("Usage: python -B replay.py ORIGINALS_DIR")
    try: print(json.dumps(build(Path(sys.argv[1])),ensure_ascii=False,indent=2))
    except (OSError,ValueError) as e: raise SystemExit("Replay refused: "+str(e)) from None
