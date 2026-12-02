"""Verify an exact public eForms award separately from an AddLife ownership snapshot."""
import argparse
from datetime import date, datetime
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET

HERE = Path(__file__).resolve().parent
ENTITY = "Triolab Oy"
BUSINESS_ID = "0629706-0"
NOTICE = "136730-2026"
BUYER = "sihtasutus Tartu Ülikooli Kliinikum"
BRAND = "STAR Max (Stago)"
URLS = {
    "compact.html": "https://www.triolab.fi/tuotevalikoima/sta-compact-max-hyytymisanalysaattori/",
    "category.html": "https://www.triolab.fi/en/product-categories/coagulation-analysis/",
    "company.html": "https://www.triolab.fi/en/legal-and-privacy-statement/",
    "addlife.pdf": "https://www.add.life/media/2pbl1ybt/addlife-annual-report-2025.pdf",
    "ted.xml": f"https://ted.europa.eu/en/notice/{NOTICE}/xml",
    "ted-signed.pdf": f"https://ted.europa.eu/et/notice/{NOTICE}/pdfs",
}
NS = {
    "ubl": "urn:oasis:names:specification:ubl:schema:xsd:ContractAwardNotice-2",
    "basic": "urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2",
    "common": "urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2",
    "ext": "urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2",
    "forms": "http://data.europa.eu/p27/eforms-ubl-extensions/1",
    "agg": "http://data.europa.eu/p27/eforms-ubl-extension-aggregate-components/1",
    "efb": "http://data.europa.eu/p27/eforms-ubl-extension-basic-components/1",
}


def require(condition, error):
    if not condition:
        raise ValueError(error)


def verify(path, pin):
    with path.open("rb") as source:
        actual = hashlib.file_digest(source, "sha256").hexdigest()
    require(path.stat().st_size == pin["bytes"] and actual == pin["sha256"],
            f"Changed original bytes: {path.name}")


class Headings(HTMLParser):
    """Keep headings, visible text and two date metadata fields; never execute scripts."""
    def __init__(self, html):
        super().__init__()
        self.headings = {"title": [], "h1": []}
        self.active = None
        self.metadata = {}
        self.visible = []
        self.ignored = None
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.ignored = tag
        if tag in self.headings:
            self.active = tag
        if tag == "meta":
            data = dict(attrs)
            name = data.get("property")
            if name in ("article:published_time", "article:modified_time"):
                require(name not in self.metadata, "Duplicate listing date tag")
                self.metadata[name] = data.get("content")

    def handle_endtag(self, tag):
        if tag == self.active:
            self.active = None
        if tag == self.ignored:
            self.ignored = None

    def handle_data(self, data):
        if self.ignored:
            return
        text = " ".join(data.split())
        if text:
            self.visible.append(text)
            if self.active:
                self.headings[self.active].append(text)


def seller_listing(compact, category, identity):
    item, group, company = map(Headings, (compact, category, identity))
    require(item.headings == {"title": ["STA Compact Max -hyytymisanalysaattori | Triolab Oy"],
                              "h1": ["STA Compact Max -hyytymisanalysaattori"]},
            "Wrong Triolab equipment listing or exact name")
    require(re.search(r"\bStagon\b", " ".join(item.visible)) is not None,
            "Stago name not found in the captured product text")
    require(group.headings == {"title": ["Coagulation analysis | Triolab Oy"], "h1": ["Coagulation analysis"]}
            and any(x.startswith("STA Compact Max") for x in group.visible), "Wrong Triolab category")
    require(company.headings == {"title": ["Legal and privacy statement | Triolab Oy"],
                                 "h1": ["Legal and privacy statement"]}
            and re.search(r"DATA CONTROLLER\s+Triolab Oy\s+Business ID:\s+0629706-0\b",
                          " ".join(company.visible), re.I) is not None, "Wrong first-party legal identity")
    added = item.metadata.get("article:published_time")
    edited = item.metadata.get("article:modified_time")
    require(added and edited and datetime.fromisoformat(added) < datetime.fromisoformat(edited),
            "Missing or out-of-order listing metadata")
    return {"entityAsShown": ENTITY, "firstPartyBusinessId": BUSINESS_ID,
            "listingLabel": "STA Compact Max", "brandMention": "Stago",
            "listingPagePublishedMetadata": added, "listingPageModifiedMetadata": edited,
            "legalIdentityLocator": "Legal and privacy statement, section 1 Data controller",
            "categoryCorroboration": "Coagulation analysis", "datedCommercialRoleFromListing": None}


def ownership(text):
    pages = text.split("\f")
    require(len(pages) >= 3 and "Note 19 Non-current finanical assets" in pages[0]
            and "ANNUAL REPORT 2025" in pages[1] and re.search(r"\b128\s*$", pages[1]) is not None,
            "Wrong AddLife Note 19 or page")
    require("Indirect ownership" in pages[1], "Missing indirect ownership section")
    rows = [line.split() for line in pages[1].splitlines()]
    def central(label):
        pattern = label.split()
        matches = [(row, i) for row in rows for i in range(len(row))
                   if row[i:i+len(pattern)+1] == pattern+["100%"]]
        require(len(matches)==1 and matches[0][1]>0 and matches[0][0][matches[0][1]-1]=="100%",
                "Exact AddLife indirect ownership row not found")
    for name in (ENTITY, "Triolab AB", "Triolab (Baltics) Oy"):
        central(name)
    return {"reportingCompany": "AddLife AB (publ)", "reportingYear": 2025,
            "noteNumber": 19, "physicalPage": 130, "printedPage": 128,
            "entityAsShown": ENTITY, "indirectOwnershipPercentAsReported": 100,
            "distinctSimilarRows": ["Triolab AB", "Triolab (Baltics) Oy"],
            "ownershipIntervalVerified": None}


def only(node, path):
    matches = node.findall(path, NS)
    require(len(matches) == 1, f"Missing or ambiguous scoped TED path: {path}")
    return matches[0]


def value(node, path):
    text = only(node, path).text
    require(bool(text and text.strip()), f"Empty scoped TED field: {path}")
    return text.strip()


def match(node, path, expected):
    require(value(node, path) == expected, f"Unexpected scoped TED value: {path}")
    return expected


def ted_notice(blob, business_id):
    require(b"<!DOCTYPE" not in blob.upper() and b"<!ENTITY" not in blob.upper(), "Unexpected XML declaration")
    root = ET.fromstring(blob)
    require(root.tag == f"{{{NS['ubl']}}}ContractAwardNotice", "Not a TED award result")
    match(root, "basic:NoticeTypeCode", "can-standard")
    match(root, "basic:ID", "35df1711-b458-4f2c-98b6-c612ffa09457")
    extensions = [node for node in root.findall("ext:UBLExtensions/ext:UBLExtension/ext:ExtensionContent/forms:EformsExtension", NS)
                  if node.findall("agg:NoticeResult", NS) or node.findall("agg:Publication", NS)]
    require(len(extensions) == 1, "Missing or ambiguous TED result/publication extension")
    ext = extensions[0]
    result = only(ext, "agg:NoticeResult")
    lot, tender, party, contract = (only(result, "agg:"+n) for n in
                                    ("LotResult", "LotTender", "TenderingParty", "SettledContract"))
    match(lot, "basic:TenderResultCode", "selec-w")
    lot_id = match(lot, "agg:TenderLot/basic:ID", "LOT-0000")
    match(root, "common:ProcurementProjectLot/basic:ID", lot_id)
    tender_id = match(lot, "agg:LotTender/basic:ID", "TEN-0001")
    match(tender, "basic:ID", tender_id)
    match(tender, "agg:TenderLot/basic:ID", lot_id)
    match(contract, "agg:LotTender/basic:ID", tender_id)
    contract_id = match(lot, "agg:SettledContract/basic:ID", "CON-0001")
    match(contract, "basic:ID", contract_id)
    match(party, "basic:ID", match(tender, "agg:TenderingParty/basic:ID", "TPA-0001"))
    seller_id = match(party, "agg:Tenderer/basic:ID", "ORG-0004")
    buyer_id = match(root, "common:ContractingParty/common:Party/common:PartyIdentification/basic:ID", "ORG-0001")
    orgs = only(ext, "agg:Organizations")
    def org(identifier, name, country):
        matches = [o for o in orgs.findall("agg:Organization/agg:Company", NS)
                   if value(o, "common:PartyIdentification/basic:ID") == identifier]
        require(len(matches)==1, "Award organization missing or ambiguous")
        company = matches[0]
        match(company, "common:PartyName/basic:Name", name)
        match(company, "common:PostalAddress/common:Country/basic:IdentificationCode", country)
        return company
    seller = org(seller_id, ENTITY, "FIN")
    org(buyer_id, BUYER, "EST")
    require(business_id==BUSINESS_ID, "Unexpected Finnish business ID")
    registered = match(seller, "common:PartyLegalEntity/basic:CompanyID", business_id.replace("-", ""))
    project_title = value(root, "common:ProcurementProject/basic:Name")
    require(project_title.endswith(BRAND) and
            project_title == value(root, "common:ProcurementProjectLot/common:ProcurementProject/basic:Name"),
            "Stago equipment subject not bound to procedure and awarded lot")
    publication = only(ext, "agg:Publication")
    match(publication, "efb:NoticePublicationID", "00"+NOTICE)
    concluded = match(contract, "basic:IssueDate", "2026-02-19+02:00")
    dispatched = match(root, "basic:IssueDate", "2026-02-25+02:00")
    published = match(publication, "efb:PublicationDate", "2026-02-26+01:00")
    require(date.fromisoformat(concluded[:10]) < date.fromisoformat(dispatched[:10]) < date.fromisoformat(published[:10]),
            "Contract/dispatch/publication phases collapsed")
    require(not contract.findall("basic:AwardDate",NS), "A scoped winner decision date now requires review")
    match(root, "common:TenderResult/basic:AwardDate", "2000-01-01+02:00")
    return {"publicationNumber": NOTICE, "sourceJurisdiction": "EE", "buyerAsShown": BUYER,
            "winnerAsShown": ENTITY, "winnerIdAsShown": registered, "winnerOrganizationPointer": seller_id,
            "lotPointer": lot_id, "tenderPointer": tender_id, "contractPointer": contract_id,
            "awardSubjectEquipmentAsShown": BRAND, "contractConclusionDateAsReported": concluded,
            "noticeDispatchDateAsReported": dispatched, "noticePublicationDateAsReported": published,
            "contractScopedWinnerDecisionDate": None, "legacyTopLevelAwardDateExcluded": True}


def pdf_check(text, award):
    pages = text.split("\f")
    require(len(pages)==6 and NOTICE in pages[0] and BRAND in pages[0], "Wrong signed-form notice body")
    require(award["winnerAsShown"] in pages[2] and "Lepingu sõlmimise kuupäev: 19/02/2026" in pages[2]
            and "ORG-0004" in pages[3] and ENTITY in pages[3] and "Registreerimisnumber: 06297060" in pages[4]
            and "Teate saatmise kuupäev: 25/02/2026" in pages[4] and "Avaldamise kuupäev: 26/02/2026" in pages[4],
            "Signed-form notice does not corroborate role, ID or dates")


def read_pdf(path, first, last):
    return subprocess.check_output(["pdftotext","-f",str(first),"-l",str(last),"-layout",str(path),"-"],
                                   text=True,encoding="utf-8")


def replay(originals, receipt):
    require({key: pin["url"] for key,pin in receipt["sources"].items()} == URLS, "Changed original URL scope")
    for key,pin in receipt["sources"].items():
        verify(originals/key,pin)
    read=lambda key:(originals/key).read_text(encoding="utf-8")
    listing=seller_listing(read("compact.html"),read("category.html"),read("company.html"))
    holding=ownership(read_pdf(originals/"addlife.pdf",129,130))
    award=ted_notice((originals/"ted.xml").read_bytes(),listing["firstPartyBusinessId"])
    pdf_check(read_pdf(originals/"ted-signed.pdf",1,5),award)
    return {"sellerListing":listing,"reportPeriodOwnership":holding,"estoniaPublicAward":award,
            "admission":{"sameFinnishLegalEntity":True,"ownershipAtAwardDateVerified":False,
                         "directStagoCommercialCounterpartyVerified":False,"addTradingPartner":False}}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--originals", type=Path, help="Check the six saved public originals offline")
    args=parser.parse_args()
    receipt=json.loads((HERE/"receipt.json").read_bytes())
    with TemporaryDirectory() as temporary:
        path=args.originals or Path(temporary)
        if not args.originals:
            for key,url in URLS.items():
                subprocess.run(["curl","-fsSL","--proto","=https","--proto-redir","=https","--max-time","120",
                                "--max-filesize",str(receipt["sources"][key]["bytes"]),"-o",str(path/key),url],check=True)
        require(replay(path,receipt)==receipt["projection"], "Changed source facts")
    print("Verified six originals. One exact TED award, separate first-party listing and ownership period. No partner admission.")


if __name__=="__main__":
    main()
