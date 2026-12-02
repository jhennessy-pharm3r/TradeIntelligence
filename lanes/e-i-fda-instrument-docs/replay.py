"""Build fixed FDA-authored instrument document bibliography from original bytes."""
import argparse
from collections import Counter
from hashlib import sha256
from html import unescape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urljoin, urlsplit

HERE = Path(__file__).resolve().parent
ARCHIVE = HERE.parent / "d-e-decisions/decision-receipt.json"
REGISTER = "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID="
WEBSITE_POLICY = "https://www.fda.gov/about-fda/about-website/website-policies"
EXPECTED = {
    "K082248": ("decision-summary", 12),
    "K082675": ("ode-review-memorandum", 1),
    "K093001": ("ode-review-memorandum", 1),
    "K093167": ("ode-review-memorandum", 1),
    "K130090": ("ode-review-memorandum", 1),
    "K151867": ("oir-decision-memorandum", 1),
    "K253658": ("decision-summary", 12),
}
NO_REVIEW_ATTACHMENT = "K212183"


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


class RegisterLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.review_links = []
        self.heading, self.link = None, None

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.heading, self.link = [], None
        if tag == "a" and self.heading is not None:
            candidate = dict(attrs).get("href")
            if candidate and "/cdrh_docs/reviews/" in candidate:
                check(self.link is None, "multiple review files in one FDA registry row")
                self.link = candidate

    def handle_data(self, data):
        if self.heading is not None:
            self.heading.append(data)

    def handle_endtag(self, tag):
        if tag == "tr" and self.heading is not None:
            if " ".join(" ".join(self.heading).split()).startswith("FDA Review Decision Summary") and self.link:
                self.review_links.append(unescape(self.link))
            self.heading, self.link = None, None


def verify_register(raw, reference, with_review):
    source = REGISTER + reference
    parser = RegisterLinks()
    text = raw.decode("latin-1")
    parser.feed(text)
    check(bool(parser.review_links) == with_review, f"{reference}: register attachment availability changed")
    if not with_review:
        return None
    check(len(parser.review_links) == 1, f"{reference}: expected one FDA review link")
    parts = urlsplit(urljoin(source, parser.review_links[0]))
    path = "/cdrh_docs/reviews/" + reference + ".pdf"
    check(parts.scheme in ("http", "https") and parts.netloc == "www.accessdata.fda.gov"
          and parts.path == path and not parts.query and not parts.fragment, f"{reference}: linked FDA record changed")
    return "https://" + parts.netloc + path


def verify_headers(lines, reference, kind):
    headers = [line.strip() for line in lines if line.strip()][:8]
    if kind == "decision-summary":
        check(len(headers) >= 6 and all(text in headers for text in
              ("510(k) SUBSTANTIAL EQUIVALENCE DETERMINATION", "DECISION SUMMARY", reference))
              and any(s in headers for s in ("INSTRUMENT ONLY", "INSTRUMENT ONLY TEMPLATE")),
              f"{reference}: FDA instrument decision summary header changed")
        return "printed-510k-and-register-link"
    label = {"ode-review-memorandum": "ODE Review Memorandum (Decision Making Document is Attached)",
             "oir-decision-memorandum": "OIR Decision Memorandum"}[kind]
    check(headers[:2] == ["SPECIAL 510(k): Device Modification", label],
          f"{reference}: FDA administrative memo heading changed")
    # The index is the identity assertion for a memo; never use another number
    # in the memo body (for example a historical device) as this document's key.
    return "exact-register-link"


def build(originals):
    archive = json.loads(ARCHIVE.read_text())
    keys = {r["kNumber"] for r in archive["rows"]}
    check(keys == EXPECTED.keys() | {NO_REVIEW_ATTACHMENT}, "fixed canonical FDA cohort changed")
    documents = []
    for row in archive["rows"]:
        reference = row["kNumber"]
        html = (originals / (reference + ".html")).read_bytes()
        pdf_url = verify_register(html, reference, reference in EXPECTED)
        if not pdf_url:
            missing = {"reference": reference, "decisionRecordUrl": REGISTER + reference,
                       "registerSha256": sha256(html).hexdigest(),
                       "notice": "No separate FDA review PDF linked; existing first-page decision letter remains distinct"}
            continue
        path = originals / (reference + ".pdf")
        raw = path.read_bytes()
        check(raw.startswith(b"%PDF-"), f"{reference}: original is not PDF")
        info = subprocess.check_output(["pdfinfo", str(path)], text=True)
        kind, pages = EXPECTED[reference]
        check(re.search(r"(?m)^Pages:\s+" + str(pages) + r"$", info), f"{reference}: unexpected PDF page count")
        page1 = subprocess.check_output(["pdftotext", "-f", "1", "-l", "1", "-layout", str(path), "-"],
                                        text=True, stderr=subprocess.DEVNULL)
        method = verify_headers(page1.splitlines(), reference, kind)
        documents.append({"reference": reference, "record": row["recordNumber"], "decisionDate": row["decisionDate"],
                          "type": kind, "locator": "Physical PDF page 1: administrative heading",
                          "identityEvidence": method, "pdfBytes": len(raw), "pdfSha256": sha256(raw).hexdigest(),
                          "pdfPages": pages, "reviewUrl": pdf_url, "registerSha256": sha256(html).hexdigest()})
    return {"version": 1, "reviewedOn": "2026-12-02", "publisher": "U.S. Food and Drug Administration",
            "displayScope": "Agency-authored administrative metadata only; no PDF, submission text or technical data",
            "rightsNoticeUrl": WEBSITE_POLICY, "archiveSha256": archive["source"]["sha256"],
            "candidateRegisters": len(keys), "reviewPdfLinks": len(documents), "verifiedOriginalPdfs": len(documents),
            "unknownOrRejected": 0, "missingReviewAttachment": missing,
            "typeCounts": dict(Counter(r["type"] for r in documents)), "documents": documents}


def public_projection(receipt):
    keys = "reference", "record", "decisionDate", "type", "locator", "identityEvidence", "pdfBytes", "pdfSha256", "pdfPages"
    return {"version": receipt["version"], "publisher": receipt["publisher"], "reviewedOn": receipt["reviewedOn"],
            "archiveSha256": receipt["archiveSha256"],
            "documents": [{k: doc[k] for k in keys} for doc in receipt["documents"]]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--originals", required=True, type=Path)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    receipt = build(args.originals)
    for target, doc in ((HERE / "receipt.json", receipt), (HERE / "runtime.json", public_projection(receipt))):
        if args.write:
            target.write_text(json.dumps(doc, indent=2) + "\n", encoding="utf-8")
        else:
            check(json.loads(target.read_text()) == doc, "source receipt or public projection changed")
    print(json.dumps({k:receipt[k] for k in ("candidateRegisters", "verifiedOriginalPdfs", "typeCounts")}))


if __name__ == "__main__":
    main()
