#!/usr/bin/env python3
"""Offline replay of one approved January 2024 PO line; no raw output."""
import argparse
from datetime import datetime
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin
import json
import fitz

ROOT = Path(__file__).parent
REGISTER, INDEX, FY24, FY25 = "january-po.pdf", "index.html", "fiscal-2024.pdf", "fiscal-2025.pdf"
BUYER = "The University of Texas Health Science Center at San Antonio"
VENDOR = "DIAGNOSTICA STAGO INC"
ORDER = "0001360170"
ITEM = "STA-R Max3 with Cap Piercing"
REFERENCES = {
    REGISTER: "https://wp.uthscsa.edu/purchasing/wp-content/uploads/sites/184/2024/02/JAN-PO-Transp-Report.pdf",
    INDEX: "https://wp.uthscsa.edu/purchasing/transparency-reports/po-transparency-reports/",
    FY24: "https://www.utsystem.edu/sites/default/files/documents/report-state/2024/consolidated-annual-financial-report-fy-2024/uts-fy24-and-fy23-audit-report121324final.pdf",
    FY25: "https://www.utsystem.edu/sites/default/files/documents/report-state/2025/consolidated-annual-financial-report-fy-2025/uts-fy25-and-fy24-audit-reportfinal121125.pdf",
}
REGISTRY_HEADERS = (
    ("PO No.", (629, 654)), ("Line", (430, 447)), ("QTY", (391, 406.5)),
    ("UOM", (365, 384)), ("Item Description", (169, 229)),
    ("Approval Date", (748, 797)), ("Vendor Name", (862, 910)),
)
# Page /Rotate is 90. Text clips use PyMuPDF's unrotated coordinate space.
# Only the reviewed cells are read; monetary and delivery columns are not read.
ROW_FIELDS = {
    "po": (637, 678), "line": (435, 442), "vendor": (862, 973),
    "date": (748, 797), "units": (401, 411), "uom": (365, 384), "item": (152, 364),
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def normalized(raw):
    return " ".join(raw.split())


def text_in(p, rectangle):
    return normalized(p.get_text(clip=fitz.Rect(rectangle)))


def cell_from(p, band, field):
    x0, x1 = band
    y0, y1 = ROW_FIELDS[field]
    return text_in(p, (x0, y0, x1, y1))


class IndexLink(HTMLParser):
    def __init__(self):
        super().__init__()
        self.current = None
        self.labels = []

    def handle_starttag(self, tag, pairs):
        href = dict(pairs).get("href")
        if tag == "a" and href and urljoin(REFERENCES[INDEX], href) == REFERENCES[REGISTER]:
            require(self.current is None, "duplicate nested exact report link")
            self.current = []

    def handle_data(self, value):
        if self.current is not None:
            self.current.append(value)

    def handle_endtag(self, tag):
        if tag == "a" and self.current is not None:
            self.labels.append(normalized("".join(self.current)))
            self.current = None


def verify_index(raw):
    parser = IndexLink()
    parser.feed(raw.decode("utf-8"))
    require(parser.labels == ["JANUARY"], "exact monthly public report link not established")


def open_pdf(raw, pages):
    d = fitz.open(stream=raw, filetype="pdf")
    require(d.page_count == pages, "PDF physical page count differs")
    return d


def verify_line(row):
    require(row["po"] == ORDER and row["line"] == "1", "wrong PO key, leading zero or line")
    require(row["vendor"] == VENDOR, "wrong supplier or supplier absent")
    require(row["item"] == ITEM and row["units"] == "2" and row["uom"] == "EA",
            "wrong equipment record or order unit")
    require(row["date"] == "1/11/2024", "wrong approval date field")
    return {
        "poNumberAsPrinted": row["po"], "lineNumber": 1,
        "approvedOn": datetime.strptime(row["date"], "%m/%d/%Y").date().isoformat(),
        "supplierAsPrinted": row["vendor"], "equipmentDescriptorAsPrinted": row["item"],
        "orderedQuantity": int(row["units"]), "unitAsPrinted": row["uom"],
    }


def verify_controls(rows):
    require(rows == [
        (ORDER, "2", "Instrument Freight Cost"),
        (ORDER, "3", "LESS COMMITTED POST WARRANTY COVERAGE DISCOUNT"),
    ], "wrong exact same-PO exclusion lines")
    return [
        {"lineNumber": 2, "exclusion": "freight"},
        {"lineNumber": 3, "exclusion": "discount"},
    ]


def register_projection(raw):
    with open_pdf(raw, 104) as d:
        p = d[78]
        require(p.rotation == 90 and tuple(p.cropbox) == (0, 0, 612, 1008), "page geometry changed")
        require(text_in(p, (22, 395, 33, 612)) == BUYER, "wrong period purchaser")
        require(text_in(p, (34, 460, 44, 549)) == "PO Transparency Report" and
                text_in(p, (45, 480, 55, 528)) == "January 2024", "wrong report header or month")
        for label, (y0, y1) in REGISTRY_HEADERS:
            require(text_in(p, (59, y0, 68, y1)) == label, "unexpected source column heading: " + label)
        occurrences = [(n + 1, r) for n, page in enumerate(d) for r in page.search_for(ORDER)]
        require(len(occurrences) == 3 and all(n == 79 for n, _ in occurrences),
                "missing, duplicate or outside-page occurrence of the exact PO number")
        bands = [(r.x0 - 0.25, r.x1 + 0.25) for _, r in sorted(occurrences, key=lambda item: item[1].x0)]
        require(all(a[1] < b[0] for a, b in zip(bands, bands[1:])), "ambiguous source row geometry")
        positive = verify_line({field: cell_from(p, bands[0], field) for field in ROW_FIELDS})
        controls = verify_controls([
            tuple(cell_from(p, band, field) for field in ("po", "line", "item"))
            for band in bands[1:]
        ])
    return {
        "buyerAsPrinted": BUYER, "buyerRole": "purchasing institution",
        "supplierRole": "named vendor on the approved order line",
        "evidenceJurisdiction": "US", "reportMonth": "2024-01",
        "recordGrain": "approved purchase order line",
        "sourceLocator": {"source": REGISTER, "physicalPage": 79},
        **positive,
        "samePoRowsChecked": 3, "excludedNonEquipmentLines": controls,
    }


def separately_dated_context(fy24, fy25):
    with open_pdf(fy24, 205) as d:
        p = d[197]
        require(text_in(p, (43, 44, 265, 55)) == BUYER and
                text_in(p, (43, 68, 177, 78)) == "For the Year Ended August 31, 2024",
                "FY2024 institution or period heading disagrees")
    with open_pdf(fy25, 204) as d:
        p = d[196]
        require(len(p.search_for("For the Year Ended August 31, 2025")) == 1 and
                len(p.search_for(BUYER)) == 1, "FY2025 report period or institution disagrees")
        p = d[145]
        require(text_in(p, (71, 463, 152, 479)) == "Subsequent Events",
                "FY2025 subsequent-event section not located")
        event = text_in(p, (72, 636, 565, 662))
        require(event.startswith(
            "On September 1, 2025, The University of Texas System integrated The University of Texas at San Antonio (UTSA) and "
            + BUYER + " (UT Health San Antonio) into a single institution."
        ), "FY2025 subsequent-event date, participants or event wording disagrees")
    return {
        "fy2024": {
            "reportedInstitution": BUYER, "reportYearEnded": "2024-08-31",
            "sourceLocator": {"source": FY24, "physicalPage": 198},
        },
        "fy2025": {
            "reportYearEnded": "2025-08-31",
            "reportPeriodLocator": {"source": FY25, "physicalPage": 197},
            "reportedSubsequentEventDate": "2025-09-01",
            "reportedIntegrationParticipants": ["The University of Texas at San Antonio", BUYER],
            "eventLocator": {"source": FY25, "physicalPage": 146, "section": "Subsequent Events"},
        },
    }


def checked_bytes(directory, name, pin):
    require(set(pin) == {"url", "bytes", "sha256"} and pin["url"] == REFERENCES[name],
            "original locator differs from the exact first-party reference")
    f = directory / name
    require(f.stat().st_size == pin["bytes"], "original byte count changed: " + name)
    raw = f.read_bytes()
    require(sha256(raw).hexdigest() == pin["sha256"], "original digest changed: " + name)
    return raw


def replay(directory, receipt):
    require(receipt["schemaVersion"] == "0.1" and set(receipt["sources"]) == set(REFERENCES),
            "unexpected receipt format or source set")
    originals = {n: checked_bytes(directory, n, pin) for n, pin in receipt["sources"].items()}
    verify_index(originals[INDEX])
    projection = {
        "procurement": register_projection(originals[REGISTER]),
        "periodContextOnly": separately_dated_context(originals[FY24], originals[FY25]),
    }
    require(projection == receipt["projection"], "verified fields differ from reviewed receipt")
    return projection


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--originals", type=Path, required=True)
    args = parser.parse_args()
    try:
        receipt = json.loads((ROOT / "receipt.json").read_text(encoding="utf-8"))
        result = replay(args.originals, receipt)
    except (ValueError, OSError, KeyError, TypeError, RuntimeError) as error:
        parser.exit(1, "Purchase-order replay failed: " + str(error) + "\n")
    print("Verified four exact public inputs, "
          f"one approved equipment line and {len(result['procurement']['excludedNonEquipmentLines'])} excluded same-PO lines.")


if __name__ == "__main__":
    main()
