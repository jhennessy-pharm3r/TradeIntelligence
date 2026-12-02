"""Replay one Greek recall decision and one distinct Colombian safety alert."""
import argparse
from datetime import datetime
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import unquote, urljoin, urlsplit

HERE = Path(__file__).resolve().parent
RECEIPT = json.loads((HERE / "receipt.json").read_bytes())
EOF_POST = ("https://www.eof.gr/%CE%B1%CE%BD%CE%AC%CE%BA%CE%BB%CE%B7%CF%83%CE%B7-%CF%84%CE%B7%CF%82-"
            "%CF%80%CE%B1%CF%81%CF%84%CE%AF%CE%B4%CE%B1%CF%82-272955-%CF%84%CE%BF%CF%85-"
            "%CE%B9%CE%B1%CF%84%CF%81%CE%BF%CF%84%CE%B5%CF%87%CE%BD/")
EOF_PDF = ("https://www.eof.gr/wp-content/uploads/2026/07/"
           "%CE%91%CE%9D%CE%91%CE%9A%CE%9B%CE%97%CE%A3%CE%97-%CE%99%CE%A0-STAGO-89087.pdf")
INVIMA_POST = "https://www.invima.gov.co/alertas-sanitarias/sta-ck-prest-5"
INVIMA_PDF = "https://www.invima.gov.co/alertas-sanitarias/9999/pdf"
URLS = {"eof.pdf": EOF_PDF, "eof.html": EOF_POST, "invima.pdf": INVIMA_PDF, "invima.html": INVIMA_POST}
GR_NAME = "Kits STA- C.K. Prest"
CO_NAME = "STA® - C.K. PREST® 5"
DISTRIBUTOR = "MAGIRAS DIAGNOSTICS S.A."
IMPORTERS = ("ANNAR DIAGNOSTICA IMPORT S.A.S", "DISTRIQUIMICOS ALDIR S.A.S")
NOTE_HEAD = "Nota: Los importadores " + IMPORTERS[0] + " y DISTRIQUIMICOS ALDIR"
NOTE_TAIL = "S.A.S indican que el producto impactado no se ha comercializado en Colombia."


def require(condition, message):
    if not condition:
        raise ValueError(message)


def verify(raw, pin, name):
    require(len(raw) == pin["bytes"] and hashlib.sha256(raw).hexdigest() == pin["sha256"],
            f"Changed public source bytes: {name}")



# The only independently observed non-evidence render differences in the
# official INVIMA HTML. These are never reused, retained or printed.
CSRF = re.compile(rb'(?m)^([ 	]+csrf_token:[ 	]*")[0-9a-f]{40}o[0-9]{10}(",[ 	]*)$')
FOOTER_IMAGE = re.compile(
    rb'(?m)^([ 	]*<h5 class="[^"\r\n]+">&nbsp; &nbsp; &nbsp;&nbsp;<img src=")'
    rb'/(?:el-instituto/informacion-de-planeacion/)?false("[^>\r\n]*?/>S\xc3\xadganos</h5>[ 	]*)$'
)


def invima_reviewed_envelope(raw):
    require(len(re.findall(rb'\bcsrf_token[ 	]*:', raw)) == 1,
            "Unexpected number of INVIMA render-token declarations")
    raw, csrf_count = CSRF.subn(rb'\g<1>__REDACTED_RENDER_TOKEN__\g<2>', raw)
    raw, footer_count = FOOTER_IMAGE.subn(rb'\g<1>/__REVIEWED_FOOTER_PLACEHOLDER__\g<2>', raw)
    require(csrf_count == footer_count == 1, "Unknown INVIMA non-evidence render variation")
    return raw


def verify_invima_html(raw, pin, allow_render_variant=False):
    digest = hashlib.sha256(raw).hexdigest()
    if any(len(raw) == candidate["bytes"] and digest == candidate["sha256"]
           for candidate in [pin, *pin["additionalExactCaptures"]]):
        return "exact"
    require(allow_render_variant, "Changed INVIMA HTML original bytes")
    verify(invima_reviewed_envelope(raw), pin["normalizedBody"], "INVIMA normalized body")
    return "bounded_render_variant"

def compact(value):
    return " ".join(value.split())


def lone(pattern, value, flags=0):
    found = list(re.finditer(pattern, value, flags))
    require(len(found) == 1, "Missing or ambiguous required notice field")
    return found[0]


class PublicPage(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.skip = set()
        self.text = []
        self.links = []
        self.published = []
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        mapped = dict(attrs)
        if tag in ("script", "style", "template"):
            self.skip.add(tag)
        if not self.skip and tag == "a" and mapped.get("href"):
            self.links.append(mapped["href"])
        if tag == "meta" and mapped.get("property") == "article:published_time":
            self.published.append(mapped.get("content"))

    def handle_endtag(self, tag):
        self.skip.discard(tag)

    def handle_data(self, data):
        if not self.skip:
            self.text.append(data)

    def text_content(self):
        return compact(" ".join(self.text))


def require_document_link(page, base, url):
    expected = urlsplit(unquote(url))
    candidates = [urlsplit(unquote(urljoin(base, href))) for href in page.links]
    require(any(c.scheme == expected.scheme and c.netloc == expected.netloc and c.path == expected.path
                and not c.query for c in candidates), "Official posting does not link its exact reviewed PDF")


def parse_eof(pdf, html):
    header = lone(r"Χολαργός\s+(\d{1,2}/\d{1,2}/\d{4})", pdf)
    number = lone(r"Αρ\.Πρωτ\.:\s*(\d+)\s*$", pdf, re.M)[1]
    subject = compact(lone(r"ΘΕΜΑ:(.*?)Κατασκευαστής:", pdf, re.S)[1])
    lot, product = lone(r"^Ανάκληση της παρτίδας (\d{6}).*?, (Kits STA- C\.K\. Prest)\.$", subject).groups()
    lone(r"^[ \t]*ΑΠΟΦΑΣΗ[ \t]*$", pdf, re.M)
    distributor = lone(r"^\s*Διάθεση στην Ελληνική αγορά:\s*([^\n]+)", pdf, re.M)[1].strip()
    require(number == "89087" and product == GR_NAME and distributor == DISTRIBUTOR, "Greek source role or decision differs")
    # Never transfer the Colombian code to the recall. No such field is admitted.
    require(not re.search(r"\b00597\b", pdf), "Unexpected reference string in the Greek page-one scope")
    decision = datetime.strptime(header[1], "%d/%m/%Y").date().isoformat()
    page = PublicPage(html)
    require_document_link(page, EOF_POST, EOF_PDF)
    page_text = page.text_content()
    require(f"Ανάκληση της παρτίδας {lot}" in page_text and product in page_text
            and re.search(r"Αρ\. πρωτ\.:\s*89087", page_text), "EOF posting and decision identifiers disagree")
    require(len(page.published) == 1, "EOF posting timestamp missing or ambiguous")
    timestamp = datetime.fromisoformat(page.published[0])
    require(timestamp.tzinfo is not None and decision <= timestamp.date().isoformat(), "Invalid EOF posting chronology")
    return {
        "jurisdiction": "GR", "publisher": "National Organization for Medicines (EOF)",
        "actionType": "recall decision", "decisionNumberAsPrinted": number,
        "decisionDate": decision, "postingDate": timestamp.date().isoformat(), "postingTimestampAsShown": page.published[0],
        "printedProductLabel": product, "printedLot": lot, "productReferenceFromSource": None,
        "reportedDistributor": {"nameAsPrinted": distributor, "roleScope": "distribution on the Greek market as stated on PDF page 1"},
        "decisionLocator": {"file": "eof.pdf", "physicalPage": 1},
        "postingLocator": {"file": "eof.html", "fields": ["notice title", "PDF link", "article:published_time"]},
    }


def parse_invima(pdf_one, pdf_two, html):
    number = lone(r"Alerta No\.\s*([0-9]{3}-[0-9]{4})", pdf_one)[1]
    issued = lone(r"Bogotá,\s*(\d{1,2}) Agosto de (\d{4})", pdf_one)
    issue = datetime.strptime(f"{issued[1]}/08/{issued[2]}", "%d/%m/%Y").date().isoformat()
    product = lone(r"Nombre del producto:\s*([^\n]+)", pdf_one)[1].strip()
    ref = lone(r"Referencia\(s\) / Código\(s\):[ \t]*([0-9]+)\s*$", pdf_one, re.M)[1]
    lot = lone(r"Lote\(s\) / Serial\(es\):[ \t]*([0-9]+)\s*$", pdf_one, re.M)[1]
    require(number == "254-2026" and product == CO_NAME and ref == "00597", "INVIMA alert or exact source fields differ")
    # Only the safely bounded importer attribution is matched. No surrounding
    # prose, technical context, advice or individual data is emitted.
    require(compact(pdf_one).endswith(NOTE_HEAD) and compact(pdf_two).startswith(NOTE_TAIL),
            "INVIMA importer attribution is not continuous across the exact page break")
    page = PublicPage(html)
    require_document_link(page, INVIMA_POST, INVIMA_PDF)
    visible = page.text_content()
    published = lone(r"Publicada el\s+(\d{2}-\d{2}-\d{4})", visible)[1]
    posting = datetime.strptime(published, "%d-%m-%Y").date().isoformat()
    require("Alerta sanitaria" in visible and f"ALERTA No. {number}" in visible and
            product in visible and re.search(rf"(?<!\d){re.escape(lot)}(?!\d)", visible) and
            NOTE_HEAD+" "+NOTE_TAIL in visible, "INVIMA web fields or attribution disagree with the exact PDF")
    return {
        "jurisdiction": "CO", "publisher": "Instituto Nacional de Vigilancia de Medicamentos y Alimentos (INVIMA)",
        "actionType": "health alert", "alertNumberAsPrinted": number,
        "pdfIssueDate": issue, "webPublicationDateAsShown": published, "webPublicationDate": posting,
        "printedProductLabel": product, "printedLot": lot, "productReferenceFromSource": ref,
        "marketStatement": {"attributedToListedImporters": list(IMPORTERS), "scope": "Colombia",
                            "reportedMeaning": "The importers indicated the affected product had not been marketed in Colombia.",
                            "pdfLocator": {"file": "invima.pdf", "physicalPages": [1, 2]}},
        "alertFieldsLocator": {"file": "invima.pdf", "physicalPage": 1},
        "webLocator": {"file": "invima.html", "fields": ["alert header", "publication label", "product", "importer note", "PDF link"]},
    }


def compare(gr, co):
    require(gr["jurisdiction"] == "GR" and co["jurisdiction"] == "CO" and
            gr["actionType"] == "recall decision" and co["actionType"] == "health alert", "Distinct action/source grain lost")
    require(gr["printedLot"] == co["printedLot"] == "272955" and
            gr["printedProductLabel"] == GR_NAME and co["printedProductLabel"] == CO_NAME,
            "Exact source label and shared printed lot comparison failed")
    require(gr["productReferenceFromSource"] is None and co["productReferenceFromSource"] == "00597",
            "A product reference cannot be joined across these records")
    return {"samePrintedLot": gr["printedLot"], "basis": "Same literal lot in two distinct notices with related labels.",
            "combinedEventEstablished": False}


def read_pdf_page(p, page):
    return subprocess.check_output(
        ["pdftotext", "-layout", "-f", str(page), "-l", str(page), str(p), "-"], text=True, encoding="utf-8",
    )


def replay(originals, allow_render_variant=False):
    require({n: p["url"] for n, p in RECEIPT["sources"].items()} == URLS, "Unexpected public source scope")
    for name, pin in RECEIPT["sources"].items():
        payload = (originals/name).read_bytes()
        if name == "invima.html":
            kind = verify_invima_html(payload, pin, allow_render_variant)
            if kind != "exact":
                print("INVIMA HTML: checked bounded render-equivalent body; not an exact captured byte match.")
        else:
            verify(payload, pin, name)
    gr = parse_eof(read_pdf_page(originals/"eof.pdf", 1), (originals/"eof.html").read_text(encoding="utf-8"))
    co = parse_invima(read_pdf_page(originals/"invima.pdf", 1), read_pdf_page(originals/"invima.pdf", 2),
                      (originals/"invima.html").read_text(encoding="utf-8"))
    return {"greece": gr, "colombia": co, "comparison": compare(gr, co)}


def fetch(path):
    for name, url in URLS.items():
        subprocess.run(["curl", "-fsSL", "--proto", "=https", "--proto-redir", "=https", "--retry", "1",
                        "--max-time", "60", "--max-filesize", str(RECEIPT["sources"][name]["bytes"]),
                        "-o", str(path/name), url], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--originals", type=Path, help="Replay the exact saved originals offline")
    args = parser.parse_args()
    with TemporaryDirectory() as td:
        path = args.originals or Path(td)
        if not args.originals:
            fetch(path)
        projection = replay(path, allow_render_variant=args.originals is None)
    require(projection == RECEIPT["projection"], "Replayed notice metadata changed")
    print("Verified 4 official source inputs, 2 distinct notice actions, a shared printed lot and Colombia-only REF.")


if __name__ == "__main__":
    main()
