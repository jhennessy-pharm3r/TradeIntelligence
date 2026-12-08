"""Replay the original public PDFs without printing personal data."""
from decimal import Decimal
from pathlib import Path
import hashlib
import json
import re
import subprocess
import sys

receipt = json.loads(Path(__file__).with_name("receipt.json").read_text())
root = Path(sys.argv[1])
for source in receipt["sources"]:
    f = root / source["file"]
    raw = f.read_bytes()
    assert len(raw) == source["bytes"] and hashlib.sha256(raw).hexdigest() == source["sha256"]
    pages = subprocess.check_output(["pdftotext", "-layout", f, "-"], text=True).split("\f")
    for page, tokens in source["locators"].items():
        txt = " ".join(pages[int(page) - 1].split())
        for token in tokens:
            assert token in txt, (f.name, page, token)
    if f.name == "pallars-contract.pdf":
        def cents(s):
            return int(Decimal(s.replace(".", "").replace(",", ".")) * 100)
        parsed = []
        for ref, *_ in receipt["pallars_ref_rows"]:
            entry = next(line for line in pages[3].splitlines() if ref + "-" in line)
            terms = re.search(ref+r"-.*?\s+([\d.]+)\s+([\d.,]+) €\s+([\d.,]+) €\s+([\d.,]+) €\s+([\d.,]+) €",entry)
            qty, _, _, net, gross = terms.groups()
            parsed.append([ref,int(qty.replace(".","")),cents(net),cents(gross)])
        assert parsed == receipt["pallars_ref_rows"]
        assert (sum(r[2] for r in parsed),sum(r[3] for r in parsed)) == (3469620,4198240)
    print(f.name, "verified")
