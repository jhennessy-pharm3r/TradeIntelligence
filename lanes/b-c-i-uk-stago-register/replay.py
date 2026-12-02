"""Replay the exact public Companies House documents without retaining source content."""
from hashlib import sha256
from html import unescape
from pathlib import Path
from subprocess import CalledProcessError, run
import json
import re
import sys

KEY = "05335357"
NAME = "DIAGNOSTICA STAGO UK LTD"
DATE = "2005-01-18"
ORIGIN = "https://find-and-update.company-information.service.gov.uk"
OVERVIEW = f"/company/{KEY}"
HISTORY = OVERVIEW + "/filing-history?category=incorporation&page=3"
FILING_ID = "NzMwNzE1NjFhZGlxemtjeA"
DOCUMENT = OVERVIEW + f"/filing-history/{FILING_ID}/document?format=pdf&download=0"
COPYRIGHT = "https://www.gov.uk/government/publications/companies-house-accreditation-to-information-fair-traders-scheme/public-task-copyright-and-crown-copyright"
SOURCES = {
    "overview.html": (OVERVIEW, "f3d542ee63dbef079b30d1e3faf55fdf5d532be1f932e985b4bc9484272b5c18", ["03:11:57", "03:12:04"]),
    "history.html": (HISTORY, "40999420b9a139f467ac3abbf18ff3d605641e8d31ce8a216b38467030e57773", ["03:12:47", "03:12:47"]),
    "filing.pdf": (DOCUMENT, "f7b67ef0ce0f212b3ee0d10e92a6e966b943f46982914044c3c30e460b2ab972", ["03:13:01", "03:13:01"]),
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def only(pattern, haystack, context, flags=re.S):
    hits = re.findall(pattern, haystack, flags)
    require(len(hits) == 1, "Missing or duplicate " + context)
    return hits[0]


def visible(fragment):
    return " ".join(unescape(re.sub(r"<[^>]*>", " ", fragment)).split())


def by_id(html, key, tag):
    return visible(only(rf'<{tag}\b[^>]*\bid="{key}"[^>]*>(.*?)</{tag}>', html, key))


def overview(html):
    name = visible(only(r'<h1\b[^>]*>(.*?)</h1>', html, "overview heading"))
    number = by_id(html, "company-number", "p")
    company_type = by_id(html, "company-type-value", "span")
    date = by_id(html, "company-creation-date", "dd")
    sic_title = by_id(html, "sic-title", "h2")
    require(name == NAME and number == "Company number " + KEY
            and company_type == "Private limited Company" and date == "18 January 2005",
            "Company overview identity mismatch")
    require(sic_title == "Nature of business (SIC)"
            and re.findall(r'\bid="(sic[0-9]+)"', html) == ["sic0"],
            "Unexpected SIC row boundary")
    sic = by_id(html, "sic0", "span")
    require(sic == "71200 - Technical testing and analysis", "Unexpected overview SIC")
    return {"companyNumber": KEY, "registeredNameAsDisplayed": name,
            "companyTypeAsDisplayed": company_type, "incorporationDate": DATE,
            "registeredSic": [{"code": "71200", "labelAsDisplayed": "Technical testing and analysis"}]}


def history(html):
    target_rows = []
    for row in re.findall(r"<tr\b[^>]*>(.*?)</tr>", html, re.S):
        cells = re.findall(r"<td\b[^>]*>(.*?)</td>", row, re.S)
        if len(cells) >= 2 and visible(cells[1]) == "NEWINC":
            target_rows.append(cells)
    require(len(target_rows) == 1 and len(target_rows[0]) == 4, "Expected one exact NEWINC row")
    dated, filing_type, description, links = target_rows[0]
    require(visible(dated) == "18 Jan 2005" and visible(description) == "Incorporation",
            "Unexpected incorporation filing row")
    link = unescape(only(r'href="([^"]+?/document\?[^"]+)"', links, "filing link"))
    require(link == DOCUMENT and "(17 pages)" in visible(links), "Wrong original filing locator")
    return {"filingCategoryCode": visible(filing_type), "indexRowDate": DATE,
            "documentIdentifier": FILING_ID, "filePageCount": 17}


def certificate(text):
    lines = [" ".join(line.split()) for line in text.splitlines() if line.strip()]
    require(lines.count("CERTIFICATE OF INCORPORATION") == 1
            and lines.count("OF A PRIVATE LIMITED COMPANY") == 1,
            "Certificate title or private-limited form missing")
    number = only(r"^Company No\. ([0-9]+)$", "\n".join(lines), "certificate number", re.M)
    require(number == KEY[1:] and "0" + number == KEY and lines.count(NAME) == 1,
            "Wrong certificate company identity")
    require(len([x for x in lines if re.search(r"\b18th January 2005$", x)]) == 1,
            "Wrong dated certificate")
    return {"physicalPage": 1, "companyNumberAsPrinted": number, "companyNameAsPrinted": NAME,
            "companyType": "private limited company", "certificateDate": DATE}


def verify_raw(path, digest):
    raw = path.read_bytes()
    require(sha256(raw).hexdigest() == digest, "Unreviewed original bytes: " + path.name)
    return raw


def read_certificate(pdf):
    raster = run(["pdftoppm", "-f", "1", "-l", "1", "-scale-to", "1500", "-x", "50",
                  "-y", "320", "-W", "950", "-H", "700", "-gray", "-singlefile", "-png"],
                 input=pdf, capture_output=True, check=True).stdout
    # An in-memory OCR crop on the first page only; never print, save or export OCR text.
    ocr = run(["tesseract", "stdin", "stdout", "--psm", "6"], input=raster,
              capture_output=True, check=True).stdout.decode("utf-8")
    return certificate(ocr)


def build(root):
    raw = {name: verify_raw(root / name, metadata[1]) for name, metadata in SOURCES.items()}
    company = overview(raw["overview.html"].decode())
    filing = history(raw["history.html"].decode())
    cert = read_certificate(raw["filing.pdf"])
    require(company["incorporationDate"] == filing["indexRowDate"] == cert["certificateDate"],
            "Review conflicting register and certificate dates")
    return {
        "schema": "uk-stago-company-register-v1",
        "jurisdiction": "GB",
        "issuer": "Companies House",
        "companyOverview": company,
        "incorporationIndex": filing,
        "incorporationCertificate": cert,
        "provenance": [{
            "source": name, "url": ORIGIN + url, "sha256": digest,
            "retrievalStartedUtc": ["2026-12-02T"+value+"Z" for value in times],
            "access": "original-bytes",
            "locator": locator,
        } for (name, (url, digest, times)), locator in zip(SOURCES.items(), [
            "Overview: company name and number; company type; Incorporated on; Nature of business (SIC)",
            "Filing history page 3: 18 Jan 2005, NEWINC, Incorporation row",
            "Physical PDF page 1 only: cropped certificate title, company number/name, and dated certificate line",
        ], strict=True)],
        "rights": {
            "publisherGuidance": COPYRIGHT,
            "scope": "Selected nonpersonal register facts attributed to Companies House; no licence claimed for the filing bundle, scans, third-party content or full pages.",
        },
        "limits": [
            "One selected legal registry identity. The certificate's number omits the overview's leading zero; the exact filing link and corporate anchors support the match.",
            "The overview SIC is a published register classification as observed, not a 2005 or operational fact inferred from the certificate.",
            "No current operations/status, authorization, ownership or parent, site/address/FEI, or trade conclusion.",
        ],
    }


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python -B replay.py RAW_DIRECTORY")
    try:
        receipt = build(Path(sys.argv[1]))
    except (OSError, ValueError) as e:
        raise SystemExit(f"Replay refused: {e}") from None
    except CalledProcessError as e:
        raise SystemExit(f"Replay tool failed: {type(e).__name__}") from None
    print(json.dumps(receipt, ensure_ascii=False, indent=2))
