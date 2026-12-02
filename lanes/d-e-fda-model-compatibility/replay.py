"""Verify one named analyzer observation and two separate FDA decision dates."""
import argparse
from datetime import datetime, timezone
from hashlib import sha256
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
RECEIPT = json.loads((HERE / "receipt.json").read_bytes())
REVIEW = "K260214"
ANALYZER = "K212183"
MODEL = "STA R Max 3"
OTHER = "STA Compact Max 3"
SUBJECT = "STA Liquid Anti-Xa"
REVIEW_PATH = "/cdrh_docs/reviews/K260214.pdf"
LABELS = {"510(k) Number", "Device Name", "Decision Date"}
MODEL_ADDITION = re.compile(
    r"addition of the (?P<model>STA(?: [A-Za-z0-9]+){2,6})"
    r" \((?P<decision>K[0-9]{6})\) analyzer as a compatible analyzer"
    r" for use with the (?P<subject>STA Liquid Anti-Xa) assay[.]"
)


def require(value, message):
    if not value:
        raise ValueError(message)


def verify(raw, pin, name):
    require(len(raw) == pin["bytes"] and sha256(raw).hexdigest() == pin["sha256"],
            f"Original source bytes changed: {name}")


class DecisionPage(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.disclosure = {}
        self.page_updates = []
        self.review_links = []
        self.cells = None
        self.cell = None

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.finish_row()
            self.cells = []
        elif tag in ("th", "td") and self.cells is not None:
            self.finish_cell()
            self.cell = []
        elif tag == "a":
            link = dict(attrs).get("href") or ""
            url = urlsplit(link)
            if url.hostname == "www.accessdata.fda.gov" and url.path == REVIEW_PATH:
                self.review_links.append(url)

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)
        if data.strip().startswith("Page Last Updated:"):
            self.page_updates.append(data.strip().split(":", 1)[1].strip())

    def finish_cell(self):
        if self.cell is not None:
            self.cells.append(" ".join("".join(self.cell).split()))
            self.cell = None

    def finish_row(self):
        if self.cells is None:
            return
        self.finish_cell()
        if self.cells and self.cells[0] in LABELS:
            label = self.cells[0]
            require(len(self.cells) == 2 and label not in self.disclosure, f"Ambiguous decision field: {label}")
            self.disclosure[label] = self.cells[1]
        self.cells = None

    def handle_endtag(self, tag):
        if tag in ("th", "td"):
            self.finish_cell()
        elif tag == "tr":
            self.finish_row()


def us_date(text):
    require(bool(re.fullmatch(r"[0-9]{2}/[0-9]{2}/[0-9]{4}", text)), "Unexpected FDA date format")
    return datetime.strptime(text, "%m/%d/%Y").date().isoformat()


def parse_decision(html, number):
    page = DecisionPage()
    page.feed(html)
    page.close()
    page.finish_row()
    fields = page.disclosure
    require(LABELS == set(fields) and fields["510(k) Number"] == number and len(page.page_updates) == 1,
            f"Missing or mismatched FDA decision identity: {number}")
    decision, updated = us_date(fields["Decision Date"]), us_date(page.page_updates[0])
    require(decision <= updated, "FDA decision date comes after page update")
    names = [name.strip() for name in fields["Device Name"].split(",")]
    expected = {REVIEW: ["STA® - Liquid Anti-Xa"], ANALYZER: [MODEL, OTHER]}
    require(names == expected[number], f"Unexpected decision device names: {number}")
    if number == REVIEW:
        require(len(page.review_links) == 1 and page.review_links[0].scheme in ("http", "https"),
                "Decision entry does not locate exactly the reviewed FDA document")
    return dict(decision_number=number, device_names_as_filed=names, decision_date=decision, page_last_updated=updated)


def parse_review_page_one(page_text, analyzer_entry):
    require(len(re.findall(r"(?m)^\s*K260214\s*$", page_text)) == 1, "Unexpected review page identity")
    headings = list(re.finditer(r"(?m)^[ \t]*II[ \t]+Review Summary:", page_text))
    require(len(headings) == 1, "Review section II missing or ambiguous")
    section = page_text[headings[0].end():]
    markers = list(re.finditer(r"(?m)^[ \t]*([0-9]+)[.][ \t]+", section))
    require([m[1] for m in markers] == ["1", "2", "3"], "Expected page 1 review items 1, 2 and 3")
    item = section[markers[-1].end():]
    hits = list(MODEL_ADDITION.finditer(" ".join(item.split())))
    require(len(hits) == 1, "No unique named analyzer addition in review item II.3")
    hit = hits[0]
    require(hit["model"] == MODEL and hit["decision"] == ANALYZER and
            analyzer_entry["decision_number"] == ANALYZER and analyzer_entry["device_names_as_filed"] == [MODEL, OTHER],
            "Wrong model or decision; co-listed model is not a compatibility link")
    require(OTHER not in item and len(re.findall(r"\bK[0-9]{6}\b", item)) == 1,
            "Unexpected secondary analyzer reference in reviewed item")
    return dict(id="fda-review-k260214-p1-ii-3-k212183-sta-r-max-3",
                kind="FDA review records addition of a named compatible analyzer",
                review_decision_number=REVIEW, page=1, review_section="II, item 3", subject_device_name=hit["subject"],
                analyzer_decision_number=hit["decision"], named_analyzer=hit["model"])


def original_pdf_metadata(path):
    info = subprocess.check_output(["pdfinfo", "-isodates", str(path)], text=True,
                                   env={**os.environ, "LC_ALL": "C"})
    fields = dict(line.split(":", 1) for line in info.splitlines() if ":" in line)
    require(fields["Title"].strip() == REVIEW and int(fields["Pages"]) == 2, "Unexpected original PDF identity")

    def utc(key):
        # Poppler can emit an ISO hour-only offset; datetime handles that and HH:MM.
        value = datetime.fromisoformat(fields[key].strip())
        require(value.tzinfo is not None, "PDF metadata timestamp has no offset")
        return value.astimezone(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")

    return dict(decision_number=REVIEW, pdf_pages=2, pdf_created_at=utc("CreationDate"),
                pdf_modified_at=utc("ModDate"), review_item_date=None, publication_date=None)


def replay(originals):
    for name, pin in RECEIPT["sources"].items():
        verify((originals / name).read_bytes(), pin, name)
    decision, analyzer = [
        parse_decision((originals / f"{k}-decision.html").read_bytes().decode("utf-8"), k)
        for k in (REVIEW, ANALYZER)
    ]
    pdf = originals / f"{REVIEW}-review.pdf"
    require(pdf.read_bytes().startswith(b"%PDF-"), "Original review is not a PDF")
    link = parse_review_page_one(
        subprocess.check_output(["pdftotext", "-f", "1", "-l", "1", "-layout", str(pdf), "-"], text=True),
        analyzer,
    )
    return dict(review_document=original_pdf_metadata(pdf), decision_entries=[decision, analyzer], observation=link,
                shared_decision_model_not_named_in_review_item=OTHER)


def fetch(directory):
    for name, pin in RECEIPT["sources"].items():
        subprocess.run(["curl", "-fsSL", "--proto", "=https", "--proto-redir", "=https", "--max-time", "60",
                        "--max-filesize", str(pin["bytes"]), "-o", str(directory / name), pin["url"]], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--originals", type=Path, help="Check exact local FDA bytes without network")
    args = parser.parse_args()
    with TemporaryDirectory() as temp:
        path = args.originals or Path(temp)
        if not args.originals:
            fetch(path)
        result = replay(path)
    require(result == RECEIPT["projection"], "Exact FDA review projection changed")
    print("Verified 3 FDA sources, 2 separate decision entries, 1 review-item analyzer observation, 0 inferred model joins")


if __name__ == "__main__":
    main()
