"""Replay the checked facts from the six original files, not mirrored sources."""
import hashlib
from html import unescape
import json
from pathlib import Path
import re
import subprocess
import sys

receipt = json.loads(Path(__file__).with_name("receipt.json").read_text())
root = Path(sys.argv[1])
names = dict(us2019="us2019.pdf", us2024="us2024.pdf", global2024="global2024.pdf",
             us2025="us2025.pdf", canadaTraining="ca-training.html", genesiaOverview="genesia.html")
pdfs, html = {}, {}
for key, row in receipt["sources"].items():
    path = root / names[key]
    data = path.read_bytes()
    assert (len(data), hashlib.sha256(data).hexdigest()) == (row["bytes"], row["sha256"]), key
    if "pages" not in row:
        html[key] = data.decode()
        continue
    info = subprocess.check_output(["pdfinfo", str(path)], text=True)
    assert int(re.search(r"^Pages:\s+(\d+)", info, re.M)[1]) == row["pages"], key
    for page in row["locators"]:
        text = subprocess.check_output(["pdftotext", "-f", str(page), "-l", str(page), "-layout", str(path), "-"], text=True)
        pdfs[key, page] = text.replace("\x07", " ")

tests = {
    ("us2019", 17): (r"research use only", r"Thrombinoscope software"),
    ("us2019", 18): (r"86186\s*>\s*CAT System",),
    ("us2019", 28): (r"1 software\s*&\s*\n86191\s+Thrombinoscope Package[^\n]*\n\s*1 dongle",),
    ("us2024", 16): (r"86295\s+CAT System", r"research use only"),
    ("us2024", 17): (r"86191\s+CAT SW Pack[^\n]+1 software\s*&\s*1 dongle",),
    ("global2024", 18): (r"86814\s+ST Genesia",r"86938\s+ST Genesia\s*-\s*Research Use Only"),
    ("global2024", 20): (r"86189\s+CAT System QWERTY",),
    ("us2025", 14): (r"86938\s+ST Genesia\s*-\s*Research Use Only",),
}
assert set(pdfs) == set(tests)
for key, patterns in tests.items():
    for pattern in patterns:
        assert re.search(pattern, pdfs[key], re.I), (key, pattern)

def plain(s):
    return " ".join(unescape(re.sub("<[^>]*>", " ", s)).split())

training = html["canadaTraining"]
assert sum(bool(re.search(r"\b08418\b.*On-Site Basic Operator Training\s*-\s*CAT", plain(row), re.I))
           for row in re.findall(r"<tr\b[^>]*>(.*?)</tr>", training, re.I | re.S)) == 1
assert "Thrombinoscope software" in plain(training)
assert "based on the same principles as the CAT system" in plain(html["genesiaOverview"])
print("Verified 6 original hashes, 8 physical PDF page locators, 2 issuer HTML scopes.")
