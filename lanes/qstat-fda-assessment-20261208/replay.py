"""Verify exact FDA-hosted source pages and distinct group denominators."""
import hashlib
import json
import pathlib
import re
import subprocess
import sys

p = pathlib.Path(__file__)
receipt = json.loads(p.with_name("receipt.json").read_text())
root = pathlib.Path(sys.argv[1])
for document in receipt["originals"]:
    file = root / document["file"]
    raw = file.read_bytes()
    assert len(raw) == document["bytes"]
    assert hashlib.sha256(raw).hexdigest() == document["sha256"]
    pages = subprocess.check_output(["pdftotext", "-layout", file, "-"], text=True).split("\f")
    assert len([page for page in pages if page.strip()]) == document["pages"]
    for check in document["checks"]:
        page = " ".join(pages[check["pdf_page"] - 1].split())
        for phrase in check["expected"]:
            assert phrase in page, (document["name"], check["pdf_page"], phrase)
    if document["name"] == "fda-review":
        page = pages[12]
        cells = re.findall(r"(?m)^\s*Lysis (?:Positive|Negative)\*\*\s+(\d+)\s+(\d+)\s+(\d+)\s*$", page)
        assert cells == [("11", "1", "12"), ("2", "231", "233"), ("0", "0", "0"), ("0", "57", "57")]
        assert (int(cells[0][0]) + int(cells[1][1]), sum(int(c[2]) for c in cells[:2])) == (242, 245)
        assert sum(int(c[2]) for c in cells[2:]) == 57
    print(document["name"], document["pages"], "pages verified")
print("K251404: FDA and applicant evidence remain separately attributed; no cross-registry join.")
