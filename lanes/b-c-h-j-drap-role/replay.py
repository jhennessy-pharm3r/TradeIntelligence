"""Validate three exact DRAP role-table rows without exporting non-role fields."""
import argparse
from dataclasses import dataclass
from datetime import date
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from xml.etree import ElementTree

HERE = Path(__file__).resolve().parent
RECEIPT = json.loads((HERE / "receipt.json").read_bytes())
IMPORTER = "M/s Martin Dow Specialties (Pvt) Limited"
ESTABLISHMENT = "ELI-00160"
LEGAL = "Diagnostic Stago S.A.S."
SITE = "DIAGNOSTICA STAGO S.A.S."
CITY = "Taverny"
# Publisher PDF column bands and complete printed row starts. The last July
# row starts and contains all admitted role cells on page 27; ignore the
# earlier continuation above row 20 rather than borrowing its fields.
LAYOUT = {
    92: dict(row_band=(30, 45), importer=(52, 165), manufacturer=(165, 325),
             identifier=(330, 480), printed_rows=[6, 7], target_rows={6: 2}),
    93: dict(row_band=(50, 72), importer=(92, 200), manufacturer=(200, 347),
             identifier=(348, 480), printed_rows=[20, 21], target_rows={20: 1, 21: 1}),
}


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def verify(raw, source):
    require(raw.startswith(b"%PDF-") and len(raw) == source["bytes"] and sha256(raw).hexdigest() == source["sha256"],
            "Changed/non-PDF original for meeting " + str(source["meeting"]))


@dataclass(frozen=True)
class Word:
    x: float
    y: float
    height: float
    content: str


def page_words(path, physical_page):
    data = subprocess.check_output(["pdftotext", "-f", str(physical_page), "-l", str(physical_page),
                                    "-bbox-layout", str(path), "-"])
    pages = ElementTree.fromstring(data).findall(".//{*}page")
    require(len(pages) == 1 and tuple(float(pages[0].attrib[k]) for k in ("width", "height")) == (612, 792),
            "Unexpected PDF page geometry")
    words = []
    for node in pages[0].findall(".//{*}word"):
        x, y, right, bottom = [float(node.attrib[k]) for k in ("xMin", "yMin", "xMax", "yMax")]
        require(all(math.isfinite(v) for v in (x, y, right, bottom)) and right >= x and bottom >= y,
                "Invalid PDF word geometry")
        words.append(Word(x, y, bottom - y, node.text or ""))
    return words


def lines(words):
    # Restore column-local glyph order; no combined page text is retained.
    grouped = []
    for word in sorted(words, key=lambda w: (w.y, w.x)):
        if not grouped or word.y - grouped[-1][0].y > 0.4:
            grouped.append([])
        grouped[-1].append(word)
    return [" ".join(w.content for w in sorted(line, key=lambda w: w.x)) for line in grouped]


def band(words, xlo, xhi, ylo, yhi, maxheight=11):
    return [w for w in words if xlo <= w.x < xhi and ylo <= w.y < yhi and 7 <= w.height <= maxheight]


def verify_footer(words, source, page):
    stack = " ".join(lines(band(words, 65, 600, 730, 747, 12)))
    date_text = date.fromisoformat(source["meeting_date"]).strftime("%d-%m-%Y")
    suffix = "nd" if source["meeting"] == 92 else "rd"
    require(re.search(rf"\bDecisions of {source['meeting']}  *(?:{suffix} *)?Meeting of MDB \( *{date_text} *\)", stack)
            and re.search(rf"\bPage {page} of {source['pages']}\b", stack),
            "Physical page, meeting or printed date differs from source receipt")


def verify_header(words, source):
    verify_footer(words, source, source["agenda_header_page"])
    header = lines(band(words, 30, 607, 25, 230, 12))
    prefix = f"Item No. {source['agenda_item']}:"
    hits = [line for line in header if line.startswith(prefix)]
    require(len(hits) == 1 and re.fullmatch(
        r"REGISTRATION\s*/\s*ENLISTMENT OF MEDICAL DEVICES? FOR IMPORT[.]", hits[0][len(prefix):].strip()),
        "Exact agenda item title missing or ambiguous")
    role_headers = [line for line in header if "Importer Name" in line and "Manufacturer Details" in line]
    require(len(role_headers) == 1, "Exact source table column headings not found")


def boundaries(words, spec):
    tokens = band(words, *spec["row_band"], 34, 719)
    starts = sorted((w.y, int(w.content[:-1])) for w in tokens if re.fullmatch(r"[0-9]{1,2}[.]", w.content))
    require([number for _, number in starts] == spec["printed_rows"], "Missing/ambiguous printed row boundary")
    # The numerical cell can be fractionally above/below the adjacent letters.
    return {number: (y - .6, starts[i+1][0] - .6 if i + 1 < len(starts) else 719)
            for i, (y, number) in enumerate(starts)}


def extract_row(words, source, spec, row, ylo, yhi):
    importer = " ".join(lines(band(words, *spec["importer"], ylo, yhi)))
    require(importer.startswith(IMPORTER + " ") and importer.count(IMPORTER) == 1 and
            re.findall(r"\bELI-[0-9]+\b", importer) == [ESTABLISHMENT],
            "Reported importer name or source locator is missing/ambiguous")
    manufacturer = " ".join(lines(band(words, *spec["manufacturer"], ylo, yhi)))
    require(manufacturer.count("Legal Manufacturer:") == manufacturer.count("Manufacturing Site:") == 1,
            "Legal-manufacturer/site role markers missing/ambiguous")
    front, roles = manufacturer.split("Legal Manufacturer:", 1)
    require(not front.strip(), "Unexpected manufacturing role cell order")
    legal, site = roles.split("Manufacturing Site:", 1)
    require((legal.strip() == LEGAL or legal.strip().startswith(LEGAL + " ")) and site.strip().startswith(SITE + " ") and
            re.findall(r"\bTaverny\b", site) == [CITY], "Source legal or site label/city changed")
    # Count only whole numeric tokens in the exact pinned reviewed rows as a
    # grain check. Discard their values; they are not output or used as join keys.
    identifiers = [w.content for w in band(words, *spec["identifier"], ylo, yhi)
                   if re.fullmatch(r"[0-9]{5}", w.content)]
    require(len(identifiers) == len(set(identifiers)) == spec["target_rows"][row],
            "Reviewed row identifier-count control does not match its boundary")
    meeting = source["meeting"]
    page = source["row_page"]
    return dict(id=f"drap-mdb-{meeting}-p{page}-r{row}-roles", meeting=meeting,
                meeting_date=source["meeting_date"], agenda_item=source["agenda_item"], page=page, row=row,
                importer_label_as_reported=IMPORTER, reported_establishment_key=ESTABLISHMENT,
                legal_manufacturer_label_as_reported=LEGAL, manufacturing_site_label_as_reported=SITE,
                site_city_as_reported=CITY, site_country_as_reported=None)


def replay(root):
    result = []
    for source in RECEIPT["sources"]:
        path = root / source["file"]
        verify(path.read_bytes(), source)
        verify_header(page_words(path, source["agenda_header_page"]), source)
        for physical_page in range(source["agenda_header_page"] + 1, source["row_page"] + 1):
            words = page_words(path, physical_page)
            verify_footer(words, source, physical_page)
            require(not any(line.startswith("Item No.") for line in lines(band(words, 30, 607, 25, 715, 12))),
                    "Intervening agenda item prevents assigning role rows to the pinned heading")
        spec = LAYOUT[source["meeting"]]
        spans = boundaries(words, spec)
        for row in spec["target_rows"]:
            result.append(extract_row(words, source, spec, row, *spans[row]))
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--originals", type=Path, help="Use exact local DRAP originals; never fetch")
    args = parser.parse_args()
    with TemporaryDirectory() as cache:
        folder = args.originals or Path(cache)
        if not args.originals:
            for source in RECEIPT["sources"]:
                subprocess.run(["curl", "-fsSL", "--proto", "=https", "--proto-redir", "=https",
                                "--max-time", "75", "--retry", "2", "--retry-delay", "1",
                                "--max-filesize", str(source["bytes"]), "-o", str(folder / source["file"]),
                                source["url"]], check=True)
        observations = replay(folder)
    require(observations == RECEIPT["observations"] and len(observations) == RECEIPT["admitted_role_rows"],
            "Exact DRAP role-only projection changed")
    print("Verified two pinned DRAP minutes; three distinct role-table rows; no model identifiers projected")


if __name__ == "__main__":
    main()
