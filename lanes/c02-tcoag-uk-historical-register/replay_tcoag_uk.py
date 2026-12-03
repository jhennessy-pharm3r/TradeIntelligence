#!/usr/bin/env python3
"""Replay exact TCOAG UK registry dates and separate seller-reported chronology."""
import argparse
import hashlib
import json
import re
import runpy
from pathlib import Path

HERE = Path(__file__).resolve().parent
CH = runpy.run_path(str(HERE.parent / "b-c-i-uk-stago-register" / "replay.py"))
need, only, visible, by_id = (CH[k] for k in ("require", "only", "visible", "by_id"))
TARGET, PEER = "04524238", "05335357"
NAME, PREVIOUS = "TCOAG UK LIMITED", "TRINITY BIOTECH (UK SALES) LIMITED"
PEER_NAME, SELLER = "DIAGNOSTICA STAGO UK LTD", "Trinity Biotech plc"
COMPANY = CH["ORIGIN"] + "/company/"
SEC = "https://www.sec.gov/Archives/edgar/data/888721/"
SOURCES = {
    "overview.html": (COMPANY+TARGET, "Companies House", "Overview company-number/status/creation/cessation and previousNameTable"),
    "history.html": (COMPANY+TARGET+"/filing-history", "Companies House", "Exact rows RESOLUTIONS (RES15), CONNOT, GAZ1(A), GAZ2(A)"),
    "peer.html": (COMPANY+PEER, "Companies House", "Overview company-number and heading; distinct-company control only"),
    "closing.html": (SEC+"000095012310045235/c00481e6vk.htm", SELLER, "Form 6-K first press release, dated 5 May 2010; opening paragraph"),
    "july.html": (SEC+"000095012310070156/c03995e6vk.htm", SELLER, "Form 6-K press release dated 29 July 2010; Quarter 2 Results revenue paragraphs 1 and 4"),
    "fy2010.html": (SEC+"000095012311035540/c15519e20vf.htm", SELLER, "FY 2010 Form 20-F, financial statements Note 9(b), paragraph on carried-forward losses"),
}
AGREEMENT = SEC+"000095012311035540/c15519exv10wc.htm"


def identity(page, expected_number, expected_name):
    name = visible(only(r"<h1\b[^>]*>(.*?)</h1>", page, "company heading"))
    require_number = by_id(page, "company-number", "p")
    need(name == expected_name and require_number == "Company number "+expected_number, "exact company identity mismatch")
    return {"companyNumber":expected_number,"registeredName":name}


def overview(page):
    observation = identity(page, TARGET, NAME)
    need(by_id(page,"company-status","dd")=="Dissolved" and by_id(page,"cessation-date","dd")=="24 December 2013",
         "dissolution field mismatch")
    need(by_id(page,"company-creation-date","dd")=="2 September 2002", "incorporation field mismatch")
    previous = only(r'<table\b[^>]*\bid="previousNameTable"[^>]*>(.*?)</table>',page,"previous names table")
    need(by_id(previous,"previous-name-1","td")==PREVIOUS and
         by_id(previous,"previous-date-1","td")=="02 Sep 2002 - 09 Jun 2010", "previous-name period mismatch")
    return {**observation,"incorporatedOn":"2002-09-02","statusAtCapture":"Dissolved","dissolvedOn":"2013-12-24",
            "priorName":{"name":PREVIOUS,"periodFrom":"2002-09-02","periodTo":"2010-06-09"}}


def filing_history(page):
    identity(page,TARGET,NAME)
    cells = [tuple(visible(x) for x in re.findall(r"<td\b[^>]*>(.*?)</td>",row,re.S)[:3])
             for row in re.findall(r"<tr\b[^>]*>(.*?)</tr>",page,re.S)]
    anchors = (
        ("09 Jun 2010", "RESOLUTIONS", "Resolutions RES15 ‐ Change company name resolution on 2010-05-04",
         {"indexType":"RESOLUTIONS","indexedFilingDate":"2010-06-09","resolutionDate":"2010-05-04"}),
        ("09 Jun 2010", "CONNOT", "Change of name notice", {"indexType":"CONNOT","indexedFilingDate":"2010-06-09"}),
        ("10 Sep 2013", "GAZ1(A)", "First Gazette notice for voluntary strike-off",
         {"indexType":"GAZ1(A)","indexedFilingDate":"2013-09-10"}),
        ("24 Dec 2013", "GAZ2(A)", "Final Gazette dissolved via voluntary strike-off",
         {"indexType":"GAZ2(A)","indexedFilingDate":"2013-12-24"}),
    )
    for dated, code, description, _ in anchors:
        need(cells.count((dated,code,description)) == 1, "missing or duplicated filing anchor: "+code)
    return [x[3] for x in anchors]


def reported_context(closing, july, annual):
    text = [visible(x) for x in (closing,july,annual)]
    may, q2, fy = text
    need("Press Release dated May 5, 2010" in may and
         "announced that it had closed its deal to dispose of its coagulation business to the Stago Group" in may,
         "seller May announcement not established")
    need("Press Release dated July 29, 2010" in q2 and
         re.search(r"Quarter 2 Results.{0,600}divestiture of the coagulation product line which was effective from 30 April 2010",q2) and
         "at the end of the first month of the quarter — 30 April 2010" in q2,
         "seller July scoped effective-date statement not established")
    need("For the fiscal year ended December 31, 2010" in fy and
         re.search(r"unutilised net operating losses in France, Germany and UK were transferred to Diagnostica Stago on April 30, 2010"
                   r".{0,250}Trinity Biotech \(UK Sales\) Limited respectively",fy),
         "seller tax-transfer statement not established")
    return {"filer":SELLER,"closingAnnouncementDate":"2010-05-05",
            "productLineEffectiveDateReportedInJulyResults":"2010-04-30","julyResultsAnnouncementDate":"2010-07-29",
            "taxItemTransferDateReportedInFY2010":"2010-04-30","exactUKShareTransferOrLegalClosingDate":None,
            "exactUKBuyerIdentifier":None,"sellerReportIdentifierJoinEstablished":False}


def reconcile(pages):
    need(set(pages)==set(SOURCES),"exact capture set required")
    return {"ukRegister":overview(pages["overview.html"]),"indexEvents":filing_history(pages["history.html"]),
            "distinctPeerControl":identity(pages["peer.html"],PEER,PEER_NAME),
            "sellerReportedContext":reported_context(pages["closing.html"],pages["july.html"],pages["fy2010.html"])}


def replay(directory):
    need({p.name for p in directory.glob("*.html")}==set(SOURCES),"exact original file set required")
    pages, originals = {}, []
    for filename,(url,authority,locator) in SOURCES.items():
        raw = (directory/filename).read_bytes()
        need(0 < len(raw) <= 3_000_000,"unexpected original byte count")
        pages[filename] = raw.decode("utf-8")
        originals.append({"fileName":filename,"url":url,"authority":authority,"locator":locator,
                          "bytes":len(raw),"sha256":hashlib.sha256(raw).hexdigest()})
    return {"schemaVersion":1,"retrievedOnUtc":"2026-12-03","jurisdiction":"GB",
            "companiesHouseReuse":CH["COPYRIGHT"],
            "secReuse":"https://www.sec.gov/about/webmaster-frequently-asked-questions",
            **reconcile(pages),"referenceOnly":{
              "url":AGREEMENT,"locator":"Exhibit 10(c), clause 15.7(c), conditional Share Purchaser/Business Asset Purchaser designation",
              "treatment":"Issuer-filed March 10 agreement permits designation of wholly owned affiliates subject to timely notice and confirmation of continuing joint and several liability; no nomination or share transfer verified. Rendered reference only, not an original in this capture set.",
              "exactNomineeIdentified":False},
            "originals":originals}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures",type=Path)
    parser.add_argument("--emit",action="store_true")
    args = parser.parse_args()
    receipt = json.dumps(replay(args.captures),ensure_ascii=False,indent=2)+"\n"
    if args.emit:
        print(receipt,end="")
    else:
        need(receipt==(HERE/"receipt.json").read_text(),"pinned evidence changed; exact review required")
        print("Verified six exact official responses, four registry index events and scoped seller chronology")
