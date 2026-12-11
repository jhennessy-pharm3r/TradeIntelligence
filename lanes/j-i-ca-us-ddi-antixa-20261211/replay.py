"""Replay exact public Health Canada and FDA recall identities from local captures."""
import csv
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import sys


class Text(HTMLParser):
    def __init__(self, main_only=False):
        super().__init__()
        self.main_only, self.in_main, self.skip, self.parts = main_only, False, 0, []

    def handle_starttag(self, tag, attrs):
        if tag == "main":
            self.in_main = True
        if tag in ("script", "style"):
            self.skip += 1

    def handle_endtag(self, tag):
        if tag == "main":
            self.in_main = False
        if tag in ("script", "style"):
            self.skip = max(0, self.skip - 1)

    def handle_data(self, data):
        if not self.skip and (self.in_main or not self.main_only) and data.strip():
            self.parts.append(" ".join(data.split()))


def verify(originals):
    pin = json.loads(Path(__file__).with_name("source-pins.json").read_text())
    sources = {}
    for rec in pin:
        path = originals / rec["file"]
        buf = path.read_bytes()
        if (len(buf), hashlib.sha256(buf).hexdigest()) != (rec["bytes"], rec["sha256"]):
            raise ValueError(f"Unexpected original bytes: {path.name}")
        sources[path.stem] = path
    fields = {
        "ddi": ["STA-Liatest D-Di 271382 00515 STA-Liatest D-Di 271411 00515",
                "Recall class Type II Recall date 2025-09-05 Identification number RA-78085",
                "Original published date: 2025-09-17", "Last updated 2025-09-17"],
        "ddi-fda": ["Class 2 Device Recall STA Liatest DDi", "Date Initiated by Firm September 12, 2025",
                    "Date Posted October 16, 2025", "Recall Number Z-0205-2026 Recall Event ID 97596",
                    "Code Information REF: 00515; UDI-DI: 03607450005158; Lot numbers: 271382, 271411;",
                    "Quantity in Commerce 12740 units", "Distribution Worldwide distribution- US Nationwide and the country of Canada."],
        "antixa-2014": ["Starting date: July 28, 2014 Posting date: September 3, 2014",
                       "Hazard classification: Type III", "Identification number: RA-41243",
                       "Lot or serial number 112366 Model or catalog number 00311US"],
        "antixa-2014-fda": ["Class 3 Device Recall Stago IVD, Liquid AntiXa", "Date Initiated by Firm July 18, 2014",
                           "Date Posted September 16, 2014", "Recall Number Z-2650-2014 Recall Event ID 69070",
                           "Code Information 510(k) #K111822, Lot #112366, Part # REF 00311US",
                           "Quantity in Commerce 514 kits", "Distribution Distributed USA (nationwide) and the country of Canada."],
    }
    for key, tokens in fields.items():
        canadian = not key.endswith("-fda")
        parser = Text(main_only=canadian)
        parser.feed(sources[key].read_text(encoding="utf-8" if canadian else "cp1252", errors="replace"))
        t = " ".join(parser.parts)
        for substring in tokens:
            if substring not in t:
                raise ValueError(f"Expected exact field missing in {key}: {substring}")
    with sources["corpus"].open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    assert len(rows) == len({x["NID"] for x in rows}) == 34492
    assert max(x["Last updated"] for x in rows) == "2026-12-08"
    found = {x["NID"]: x for x in rows if x["NID"] in {"78085", "52383"}}
    for nid, k, klass, updated in (("78085", "ddi", "Type II", "2025-09-17"),
                                    ("52383", "antixa-2014", "Type III", "2014-09-03")):
        row = found[nid]
        assert (row["URL"], row["Recall class"], row["Last updated"]) == (
            next(x["url"] for x in pin if x["file"] == k + ".html"), klass, updated
        )
    return {"canada_notices": 2, "fda_records": 2, "exact_catalogue_lot_pairs": 3,
            "fda_quantity_fields": {"Z-0205-2026": [12740, "units"], "Z-2650-2014": [514, "kits"]},
            "canada_qty_per_lot_verified": False, "actual_shipments_verified": False, "runtime_admissions": 0}


if __name__ == "__main__":
    print(json.dumps(verify(Path(sys.argv[1])), sort_keys=True))
