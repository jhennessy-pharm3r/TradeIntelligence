"""Reproduce two FDA D-Di event scopes from local official originals."""
from html.parser import HTMLParser
from pathlib import Path
import hashlib
import json
import re
import sys


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, value):
        if value.strip():
            self.parts.append(" ".join(value.split()))


def verify(directory):
    pins = json.loads(Path(__file__).with_name("source-pins.json").read_text())
    docs = {}
    for p in pins:
        buf = (directory / p["file"]).read_bytes()
        assert (len(buf), hashlib.sha256(buf).hexdigest()) == (p["bytes"], p["sha256"]), p["file"]
        parser = Text()
        parser.feed(buf.decode("cp1252" if "fda" in p["file"] else "utf8", errors="replace"))
        docs[Path(p["file"]).stem] = parser.parts
    ca = " ".join(docs["ddi"])
    assert "Identification number RA-78085" in ca
    assert "STA-Liatest D-Di 271382 00515 STA-Liatest D-Di 271411 00515" in ca
    old = " ".join(docs["ddi-fda"])
    assert "Recall Number Z-0205-2026 Recall Event ID 97596" in old
    assert "REF: 00515; UDI-DI: 03607450005158; Lot numbers: 271382, 271411;" in old
    assert "Quantity in Commerce 12740 units" in old
    new_parts = docs["ddi-fda-2026"]
    new = " ".join(new_parts)
    for s in ("Recall Number Z-1585-2026 Recall Event ID 98362",
              "Date Initiated by Firm February 05, 2026", "Date Posted March 19, 2026",
              "Quantity in Commerce 34000 units (28446 US, 5554 OUS)"):
        assert s in new, s
    code = new_parts[new_parts.index("Code Information")+1]
    assert "Model/Catalog Number: REF 00515" in code
    udi_text, lot_text = code.split("Lot numbers:", 1)
    tokens = re.findall(r"\(01\)(\d{14})\(11\)(\d{6})\(17\)(\d{6})\(10\)(\d{6})\(241\)(\d{5})", udi_text)
    numbered_lots = [(int(n), lot) for n, lot in re.findall(r"\((\d+)\)\s*(\d{6})", lot_text)]
    assert [n for n, _ in numbered_lots] == list(range(1, 13))
    assert len({lot for _, lot in numbered_lots}) == 12
    differences = [{"row":n,"udi_lot":t[3],"listed_lot":lot,"udi_expiry":t[2]}
                   for (n, lot), t in zip(numbered_lots, tokens) if lot != t[3]]
    assert differences == [{"row":7,"udi_lot":"273808","listed_lot":"273995","udi_expiry":"261231"}]
    assert {lot for _, lot in numbered_lots}.isdisjoint({"271382","271411"})
    assert len(set(tokens)) == len(tokens) == 12
    assert {(t[0],t[4]) for t in tokens} == {("03607450005158", "00515")}
    lots = sorted({t[3] for t in tokens})
    assert len(lots) == 11 and set(lots).isdisjoint({"271382","271411"})
    assert {(t[1],t[2]) for t in tokens if t[3]=="273808"} == {("250716","261031"),("250716","261231")}
    di = " ".join(docs["gudid-03607450005158"])
    for s in ("Version or Model: 00515", "Company Name: DIAGNOSTICA STAGO", "Primary DI Number: 03607450005158"):
        assert s in di, s
    return {"shared_reference": "00515", "shared_fda_di": "03607450005158",
            "fda_record_ids": ["Z-0205-2026","Z-1585-2026"], "distinct_event_ids": ["97596","98362"],
            "later_udi_rows":len(tokens), "later_unique_udi_lots":lots,
            "later_numbered_lots":dict(numbered_lots), "source_conflicts":differences, "overlap_with_RA-78085":[],
            "later_fda_qty":{"total":34000,"us":28446,"outside_us":5554},
            "canada_lot_counts_verified":False, "runtime_admissions":0}


if __name__ == "__main__":
    print(json.dumps(verify(Path(sys.argv[1])), sort_keys=True))
