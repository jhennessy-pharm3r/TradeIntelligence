"""Verify the four original, non-redistributed UniHA responses in a local folder."""
import hashlib
import html
from pathlib import Path
import re
import subprocess
import sys

base = Path(sys.argv[1])
files = {
    "uniha-2792.html": (80983, "96ee79697d9c7cfdb84485fc22396cc05cf2dcc93478f106c09d523d3cae110b"),
    "uniha-2792.pdf": (258800, "6685ff9624153fcc7e2d1dd487de9cca4c7bf18813d4830de33e86feda03e567"),
    "uniha-2983.html": (83138, "e357eaca359209a905c007a108e510061510e8745607cb36568a454646d335c1"),
    "uniha-2983.pdf": (298029, "9714a037d21a76ac1e7d3e9d559c17e441a47a3f7dd08a3d279125472cc989a8"),
}
for name, pin in files.items():
    raw = (base / name).read_bytes()
    assert (len(raw), hashlib.sha256(raw).hexdigest()) == pin, name

def flat(s):
    return " ".join(s.split())

def page(name, n):
    return flat(subprocess.check_output(
        ["pdftotext", "-layout", "-f", str(n), "-l", str(n), str(base / name), "-"],
        text=True,
    ))

def issuer(name):
    raw = (base / name).read_text()
    bare = re.sub(r"<(script|style)\b.*?</\1>", " ", raw, flags=re.I | re.S)
    return flat(html.unescape(re.sub(r"<[^>]+>", " ", bare)))

assert "de La Réunion" in page("uniha-2792.pdf", 1)
cols = subprocess.check_output(
    ["pdftotext", "-raw", "-f", "2", "-l", "2", str(base / "uniha-2792.pdf"), "-"],
    text=True,
)
assert re.search(r"STAGO BIOCARE.+239456.+Lot 15.+Qlabs Plus.+Lot 22.+Quantra", flat(cols))
support = page("uniha-2983.pdf", 1)
for x in ("239770 / M_2983", "M_2792", "CHU de Poitiers", "Renouvelable 3 fois"):
    assert x in support, x
assert "23 juin 2023 au 22 mai 2027" in issuer("uniha-2792.html")
assert "1 décembre 2023 au 30 novembre 2027" in issuer("uniha-2983.html")
print("Four original UniHA responses, two listed periods and three cited PDF pages verified.")
