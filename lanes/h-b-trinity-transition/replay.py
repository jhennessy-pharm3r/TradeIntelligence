"""Replay approved historical business-role fields from exact SEC bytes."""
from hashlib import sha256
from html import unescape
import json
from pathlib import Path
import re
import sys

SEC = "https://www.sec.gov/Archives/edgar/data/888721/"
SOURCES = {
    "2011.html": ("000119312512152885/d329490d20f.htm", "42b63023f3c36e3a9fa1adde46f25d331c6bfa1b635cdc4701aba1523785996b", "57", "Item 5 and financial statement Note 5; accounting policies on other operating income"),
    "2011-index.html": ("000119312512152885/0001193125-12-152885-index.htm", "95f24f9126dc5037b0aa013edb69712d8e0d097188cce49f05bc38f6ca5cc320", "58", "Filing Date and Period of Report"),
    "2012.html": ("000119312513143194/d516156d20f.htm", "b05f096bacb52d84bd864344994a65df6573c32cfd93abed3ad4b218296937dc", "57", "Item 5 and financial statement Note 5; accounting policies on other operating income"),
    "2012-index.html": ("000119312513143194/0001193125-13-143194-index.htm", "d282820b9ba3defa3f72713496b81eac6af2709be756b32457556b65906d0421", "58", "Filing Date and Period of Report"),
    "2010-sale-agreement.html": ("000095012311035540/c15519exv10wc.htm", "43149fc20a1d2bb5cbe2407c65f2d5550e1153abc0b9530fef3bffa6fa88393c", "58", "Exhibit 10(c), preamble and section 5.8(a), execution version of purchase and sale agreement"),
    "2010-report.html": ("000095012311035540/c15519e20vf.htm", "9dfc8ee194d3702611896af00b45a5b2d5cc4444048fbae1fc8a55ef0ba3d310", "57", "FY 2010 Form 20-F: seller-reported worldwide sale month"),
    "2010-closing-notice.html": ("000095012310045235/c00481e6vk.htm", "329de20b4ece75498e1ecce2da5ac38ee7cd0d0b8606b5c06357b684a765b468", "58", "Form 6-K, attached issuer press release dated May 5, 2010"),
}
REPORTER = "Trinity Biotech plc"
RECIPIENT = "Diagnostica Stago"
POLICY = "Transitional Services Agreement (TSA) which the Group entered into with Diagnostica Stago in April 2010"
DIVESTITURE_NOTE = "Divestiture of Coagulation product line to Diagnostica Stago SAS In April 2010"
ROLE = "provision of services to Diagnostica Stago under a Transition Services Agreement"
NOTE = "As part of the divestiture of the Coagulation product line in April 2010, the Group entered into a "


def need(condition, reason):
    if not condition:
        raise ValueError(reason)


def read_pin(root, key):
    raw = (root / key).read_bytes()
    need(sha256(raw).hexdigest() == SOURCES[key][1], "Unreviewed original bytes: " + key)
    return raw.decode("utf-8")


def plain(html):
    return " ".join(unescape(re.sub(r"<[^>]*>", " ", html)).split())


def match_report(text, year):
    # Distinct anchors for the source's scope, role direction, and reported month.
    clause = NOTE + ("Transitional Services Agreement (TSA) with Diagnostica Stago" if year == 2011 else "TSA")
    need(text.count(POLICY) == 1 and ROLE in text
         and DIVESTITURE_NOTE in text
         and re.search(r"\b5\. OTHER OPERATING INCOME.{0,1200}?" + re.escape(clause), text),
         "Missing scoped post-divestiture service-role disclosure")
    return {
        "asReportedRecipient": RECIPIENT, "providerAsReported": "the Group",
        "filer": REPORTER, "reportedAgreementEntryMonth": "2010-04",
    }


def index_dates(html, year, accession):
    end = str(year) + "-12-31"
    filed = {2011: "2012-04-06", 2012: "2013-04-05"}[year]
    need(accession in html, "Wrong exact EDGAR accession")
    for label, expected in [("Filing Date", filed), ("Period of Report", end)]:
        found = re.findall(label + r'</div>\s*<div[^>]*>([0-9-]+)', html)
        need(found == [expected], "Unexpected EDGAR date: " + label)
    return {"accession": accession, "periodEnded": end, "filedOn": filed}


def sale_context(agreement, notice, earlier_report):
    need("PURCHASE AND SALE AGREEMENT dated March 10, 2010 PARTIES: Trinity Biotech Plc" in agreement
         and "AND Stago International S.A.S." in agreement[:6000]
         and re.search(r"5\.8 Transitional Services Agreement \(a\) The Parties have jointly prepared a draft of a transitional services agreement", agreement),
         "Purchase agreement does not bind the exact party and draft scope")
    need("Press Release dated May 5, 2010" in notice
         and "closed its deal to dispose of its coagulation business to the Stago Group" in notice,
         "Unexpected separate divestiture announcement")
    need("For the fiscal year ended December 31, 2010" in earlier_report
         and "In May 2010, the Group sold its worldwide Coagulation business to Diagnostica Stago" in earlier_report,
         "Unexpected early Form 20-F reported sale month")
    return {
        "later20fReportedDivestitureMonth": "2010-04",
        "earlier20fReportedSaleMonth": "2010-05",
        "exactLegalClosingDate": None,
        "announcedClosingOn": "2010-05-05",
        "purchaseAgreementDatedOn": "2010-03-10",
        "purchasePreambleStagoPartyAsPrinted": "Stago International S.A.S.",
        "transitionalAgreementInPurchaseAgreementSection5_8": "draft referenced; not the signed TSA",
    }


def build(root):
    raw = {s: read_pin(root, s) for s in SOURCES}
    reports = [
        index_dates(raw["2011-index.html"], 2011, "0001193125-12-152885"),
        index_dates(raw["2012-index.html"], 2012, "0001193125-13-143194"),
    ]
    disclosures = [match_report(plain(raw[f"{y}.html"]), y) for y in [2011, 2012]]
    need(disclosures[0] == disclosures[1], "Comparative 20-F scope changed")
    context = sale_context(plain(raw["2010-sale-agreement.html"]), plain(raw["2010-closing-notice.html"]),
                           plain(raw["2010-report.html"]))
    return {
        "schema": "trinity-stago-transition-service-v1",
        "historicServiceRole": {
            **disclosures[0], "roleAsReported": "Trinity Group provided transition services to Diagnostica Stago",
            "exactProviderContractingEntity": None, "exactRecipientContractingEntity": None,
            "exactTsaEffectiveDate": None, "exactTsaEndDate": None,
            "datedSeparateControl": "not affirmatively established",
            "externalPartnerAdmission": False,
        },
        "annualReports": reports,
        "separateDivestitureContext": {
            **context, "annualReportDivestitureLabelAsPrinted": "Diagnostica Stago SAS",
            "existingCanonicalFindingId": "org-trinity-coagulation-assets",
            "canonicalChange": False,
        },
        "provenance": [
            {"fileName": key, "issuer": REPORTER if not key.endswith("index.html") else "SEC EDGAR",
             "url": SEC + path, "sha256": pin, "locator": locator,
             "retrievalStartedUtc": ["2026-12-02T03:29:57Z", "2026-12-02T03:30:02Z"] if key == "2010-report.html" else
                 ["2026-12-02T03:26:" + seconds + "Z", "2026-12-02T03:28:12Z"],
             "access": "original-bytes"}
            for key, (path, pin, seconds, locator) in SOURCES.items()
        ],
        "limits": [
            "Two annual reports support one historical issuer-reported service-role observation, not two agreements.",
            "The earlier and later reports give different sale months; the May completion announcement is not a legal closing date.",
            "The share/asset transaction and the separately reported service arrangement do not establish a company-wide acquisition or present relationship.",
            "The shorter name in the service reporting and legal party to the purchase agreement are not treated as equivalent TSA parties.",
            "The purchase exhibit references a draft, not an executed TSA. Company-specific governance disclosures do not bind exact contracting entities or their separate control in April 2010.",
            "No financial amounts, activities or methods, product or material facts, site, authorization, import/export, or shipment conclusions.",
        ],
    }


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python -B replay.py ORIGINAL_DIR")
    try:
        print(json.dumps(build(Path(sys.argv[1])), ensure_ascii=False, indent=2))
    except (OSError, ValueError) as exc:
        raise SystemExit(f"Replay refused: {exc}") from None
