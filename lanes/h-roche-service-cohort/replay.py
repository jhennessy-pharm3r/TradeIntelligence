"""Verify bounded role direction, corporate identity and date-qualified holds from public originals."""
import argparse
from datetime import timezone
from email.utils import parsedate_to_datetime
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
PRINCIPAL = "Roche Diagnostics Deutschland GmbH"
PROVIDER = "Stago Deutschland GmbH"
ROCHE_NEGATIVE = "Roche Diagnostics GmbH"
TCOAG_NEGATIVE = "Tcoag Deutschland GmbH"
STAGO_RDD_AFFILIATES = "https://www.stago.com/stago-group/stago-worldwide/worldwide-stago-affiliates/"
ROCHE_RIGHTS = "https://www.roche.de/rechtliche-hinweise"
STAGO_RIGHTS = "https://webde.stago.com/additional-topics/footer/impressum/"
GLEIF_RIGHTS = "https://www.gleif.org/en/meta/lei-data-terms-of-use"
INPUTS = {
    "roche-current.pdf": ("https://shell.navifyportal.roche.com/media/misc/de/de-de/distribution-list/Liste_Unterauftragnehmer_Service.pdf", 1282555, "d9ee3bc1af5dc0e57bd393379a3fae2d939acab2c14ee92275957bc11ad5cf6f"),
    "roche-statement.pdf": ("https://www.lobbyregister.bundestag.de/media/9a/5f/851343/Jahresabschluss-Roche-Diagnostics-Deutschland-GmbH-2025.pdf", 722577, "270e9e196bb64af6b8b23df28bc416191f450ba6c0c347d6ca6c7376a395c078"),
    "roche-group.pdf": ("https://assets.roche.com/f/176343/x/4b728dadb5/fb25d.pdf", 19406174, "b81f93adfcb92c67fe9ff61ff625d34105712205ea438a08ff505bf543740062"),
    "roche-negative.pdf": ("https://assets.cwp.roche.com/f/94122/x/f3d266869c/factsheet-diagnostik-distributionszentrum-fur-europa.pdf", 148216, "500157f8b81e8a31040c7e9004a21f6bd6cbe0d956815e12c49302c9485f59c8"),
    "stago-affiliate.html": (STAGO_RDD_AFFILIATES, 67457, "43035f82546e8e149c4ef6b08cef342d28733fab1b26ccb1e1605a65a52f2059"),
    "tcoag-gleif.json": ("https://api.gleif.org/api/v1/lei-records/391200R1EWRCWR115356", 2398, "dad796abb4379406334c627515bd282d7722adf2bc7e0a290aedaf12b316453c"),
    "hnl-announce.html": ("https://www.hnl.com/resources/press-releases/announces-partnership-with-stago", 98640, "f7d7472eccc5e260ea10d9ec2b88c0b401d21a59a4364d98081fb61a7af65792"),
    "hnl-court.pdf": ("https://www.govinfo.gov/content/pkg/USCOURTS-paed-5_24-cv-01142/pdf/USCOURTS-paed-5_24-cv-01142-0.pdf", 541819, "de858ab1f734abbea6414cf3b7a1cd9a053210c2624228202ac5193de9f64881"),
}
UNAVAILABLE = {
    "roche-other.pdf": ("https://shell.navifyportal.roche.com/media/misc/de/de-de/distribution-list/liste-unterauftragnehmer-230816.pdf",403),
    "stago-letter.pdf": ("https://www.bfarm.de/SharedDocs/Kundeninfos/DE/08/2025/42894-25_kundeninfo_de.pdf?__blob=publicationFile",503),
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def flat(text):
    return " ".join(text.casefold().split())


def pdf_text(src, page):
    return subprocess.check_output(["pdftotext","-layout","-f",str(page),"-l",str(page),str(src),"-"],text=True)


def pdf_ocr(src, page, scratch, dpi, psm, crop=()):
    dest = scratch/"render"
    cmd = ["pdftoppm","-f",str(page),"-l",str(page),"-r",str(dpi),"-singlefile","-png"]
    for flag,value in zip(("-x","-y","-W","-H"),crop):
        cmd.extend([flag,str(value)])
    subprocess.run([*cmd,str(src),str(dest)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    return subprocess.check_output(["tesseract",str(dest.with_suffix(".png")),"stdout","--psm",str(psm)],
                                   text=True,stderr=subprocess.DEVNULL)


def validate_role(principal_heading, provider_row):
    heading = flat(principal_heading)
    require("subauftragnehmer der roche" in heading and PRINCIPAL.casefold() in heading
            and "bereich service" in heading, "service principal or heading not verified")
    row = flat(provider_row)
    require(row.startswith(PROVIDER.casefold()) and "customer service" in row and "wartungen" in row
            and "installationen" in row, "exact provider, bounds or reported service role changed")


def headers(path):
    raw = path.read_text()
    steps = re.findall(r"(?mi)^HTTP/\S+ +(\d{3})\b",raw)
    require(steps,"no HTTP observation")
    return int(steps[-1]),raw


def header_date(raw, key):
    values = re.findall(r"(?mi)^"+re.escape(key)+r":\s*([^\r\n]+)",raw)
    require(values, "no "+key+" in retained response")
    return parsedate_to_datetime(values[-1]).astimezone(timezone.utc).isoformat().replace("+00:00","Z")


def facts(originals):
    source_rows = []
    for f,(url,length,sha) in INPUTS.items():
        raw = (originals/f).read_bytes()
        require(len(raw)==length and sha256(raw).hexdigest()==sha, "changed source bytes: "+f)
        source_rows.append({"file":f,"url":url,"bytes":length,"sha256":sha,"access":"original-bytes"})
    misses=[]
    for f,(url,expected_status) in UNAVAILABLE.items():
        require(headers(originals/(f+".headers"))[0]==expected_status,"historical access observation changed")
        misses.append({"url":url,"observedHttpStatus":expected_status,"originalVerified":False})
    status, response = headers(originals/"roche-current.pdf.headers")
    require(status==200, "service-list response is not a successful original")
    retrieval = header_date(response,"date")
    last_modified = header_date(response,"last-modified")
    require(retrieval=="2026-12-02T13:28:17Z" and last_modified=="2026-05-22T10:04:54Z",
            "historical transport metadata changed; review separately")
    meta = subprocess.check_output(["pdfinfo","-isodates",str(originals/"roche-current.pdf")],text=True)
    require(re.search(r"(?m)^CreationDate:\s+2026-05-12T17:03:31\+02$",meta)
            and re.search(r"(?m)^Pages:\s+4$",meta),"PDF metadata changed")
    with TemporaryDirectory() as tmp:
        work=Path(tmp)
        heading=pdf_ocr(originals/"roche-current.pdf",1,work,288,6,(176,470,984,62))
        row=pdf_ocr(originals/"roche-current.pdf",3,work,288,6,(182,1350,1218,102))
        validate_role(heading,row)
        contact = re.search(r"Cecilienallee\s+6[–-]7",row,re.I)
        require(contact is not None,"provider row's city/address key unavailable")
        affiliate=(originals/"stago-affiliate.html").read_text()
        ordinal=affiliate.find(PROVIDER)
        scoped=affiliate[ordinal:ordinal+260]
        require(ordinal>=0 and affiliate.count(PROVIDER)==1 and re.search(r"Cecilienallee 6\s*-\s*7",scoped)
                and "40474" in scoped,"official affiliate directory row mismatch")
        opinion=flat(pdf_ocr(originals/"hnl-court.pdf",1,work,180,3))
        require("filed 02/10/25" in opinion and "document 28" in opinion
                and "defendant's proper legal name is health network laboratories, llc" in opinion,
                "court filing date or limited legal-name clarification changed")

    statement=originals/"roche-statement.pdf"
    signed = pdf_text(statement,22)
    ownership = flat(pdf_text(statement,23))
    require("HRB 708167" in pdf_text(statement,10) and "18.03.2026" in signed,
            "Roche statement registry or signature-date marker changed")
    require(PRINCIPAL.casefold() in ownership and "einhundertprozentige tochtergesellschaft" in ownership
            and "roche deutschland holding gmbh" in ownership and "zu 100% von der roche finanz ag" in ownership,
            "Roche ownership at report grain changed")
    group=pdf_text(originals/"roche-group.pdf",154)
    require(re.search(r"(?m)^\s*"+PRINCIPAL+r"\s+Mannheim.*\b100\s*$",group)
            and re.search(r"(?m)^\s*"+ROCHE_NEGATIVE+r"\s+Mannheim.*\b100\s*$",group),
            "group report did not distinguish both exact names")
    neg=pdf_text(originals/"roche-negative.pdf",5)
    require(ROCHE_NEGATIVE in neg and "AG Mannheim HRB 3962" in neg, "Roche negative registry key changed")
    tc=json.loads((originals/"tcoag-gleif.json").read_bytes())["data"]
    require(tc["id"]=="391200R1EWRCWR115356" and tc["attributes"]["entity"]["legalName"]["name"]==TCOAG_NEGATIVE
            and tc["attributes"]["entity"]["registeredAs"]=="HRB 5903", "Tcoag negative key changed")

    press=(originals/"hnl-announce.html").read_text()
    require(all(label in press for label in ["July 30, 2024","Diagnostica Stago Inc.","Strategic Preferred Partnerships Program"]),
            "HNL public announcement date or attributed role changed")
    return {
      "schemaVersion":1,"reviewedOn":"2026-12-02","sourceRecords":source_rows,"heldAccessObservations":misses,
      "results":{"reviewedLeads":2,"verifiedRoleOriginals":2,"verifiedCorporateOrJudicialOriginals":6,"admittedExternalPartners":0},
      "roche":{
        "principal":{"legalName":PRINCIPAL,"registryKey":"Amtsgericht Mannheim HRB 708167","registrySource":"roche-statement.pdf · physical page 10"},
        "provider":{"legalName":PROVIDER,"affiliationObservation":"Exact corporate affiliate directory name and address checked against role row",
                    "registryLead":{"key":"Amtsgericht Düsseldorf HRB 65801","status":"official-index-only-original-unavailable",
                                    "source":"BfArM-hosted supplier letter, physical page 2"}},
        "negativeControls":[{"legalName":ROCHE_NEGATIVE,"registryKey":"Amtsgericht Mannheim HRB 3962",
                             "why":"Separate Roche company; the Roche group report lists each name independently."},
                            {"legalName":TCOAG_NEGATIVE,"registryKey":"HRB 5903","lei":"391200R1EWRCWR115356",
                             "why":"Separate German company; do not substitute it for the Stago provider."}],
        "observedRole":{"class":"services-only","source":"roche-current.pdf · principal at physical page 1, provider row at physical page 3",
                        "principal":PRINCIPAL,"provider":PROVIDER,"observedOn":"2026-12-02",
                        "responseDate":retrieval,"metadataLastModified":last_modified,"pdfMetadataCreation":"2026-05-12T15:03:31Z",
                        "printedRowDate":None,"agreementDate":None,"contractStart":None,"contractEnd":None,
                        "continuity":"not established"},
        "datedOwnershipContext":{"source":"FY2025 filed financial statement, physical pages 10, 22 and 23; separate FY2025 group report page 154",
                                 "reportPeriod":"FY2025","statementSignature":"2026-03-18",
                                 "reportedDirectParent":"Roche Deutschland Holding GmbH",
                                 "reportedParentOfDirectParent":"Roche Finanz AG",
                                 "sharesAsReported":"100% for each of the two disclosed edges",
                                 "dateCoveringExternalControl":"not established for the service arrangement"},
        "verdict":"held-date-and-continuity",
        "nextProof":"An exact dated or legally effective service observation and affirmative external ownership evidence covering the corresponding role date. Do not extrapolate the FY2025 ownership context from file timestamps."},
      "hnl":{
        "roleObservation":{"observedAs":"issuer-announcement","issuerLabel":"HNL Lab Medicine","namedStagoEntity":"Diagnostica Stago Inc.",
                           "publicationDate":"2024-07-30","agreementDate":None},
        "legalNameContext":{"separateDocument":"U.S. District Court for the Eastern District of Pennsylvania, 5:24-cv-01142-GAW, Document 28, p. 1 n. 1",
                            "filedOn":"2025-02-10","legalNameInThatProceeding":"Health Network Laboratories, LLC",
                            "captionVariant":"Health Network Laboratories, L.P.","sameEntityOrSuccessionAcrossBusinessSources":"not established",
                            "verdict":"no retrospective legal-counterparty or ownership inference"},
        "verdict":"held-exact-2024-counterparty-and-control",
        "nextProof":"A public agreement or dated legal filing explicitly tying the July 2024 announcement to the exact LP or LLC and a dated ownership record."},
      "publicationBoundary":{"rocheTerms":ROCHE_RIGHTS,"stagoTerms":STAGO_RIGHTS,"gleifTerms":GLEIF_RIGHTS,
                             "govinfoSourceScope":"https://www.govinfo.gov/help/uscourts",
                             "kind":"Bibliography and narrow source-status/administrative facts only; no originals or source expression rehosted",
                             "excluded":["product details","technical methods or material facts","personal data","whole-document redistribution","distribution or import roles","shipments","current control"]},
    }


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--originals",type=Path,required=True);parser.add_argument("--write",action="store_true")
    args=parser.parse_args()
    result=facts(args.originals)
    path=HERE/"receipt.json"
    if args.write:
        path.write_text(json.dumps(result,indent=2)+"\n")
    else:
        require(result==json.loads(path.read_text()),"projected role-cohort receipt changed")
    print(result["results"])


if __name__=="__main__":
    main()
