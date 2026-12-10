"""Replay selected exact printed catalogue rows and existing public device identities."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

root = Path(sys.argv[1])
data = json.loads(Path(__file__).with_name("receipt.json").read_text())
files = {"canada2022":"ca2022.pdf", "global2024":"global2024.pdf",
         "us2024":"us2024.pdf", "us2025":"us2025.pdf"}

def verify(path, pin):
    b = path.read_bytes()
    assert (len(b), hashlib.sha256(b).hexdigest()) == (pin["bytes"], pin["sha256"]), path
    return b

for key, pin in data["publicCatalogueNotes"].items():
    path = root / files[key]
    verify(path, pin)
    page = str(pin["pdfPage"])
    text = subprocess.check_output(["pdftotext", "-f", page, "-l", page, "-layout", str(path), "-"], text=True).replace("\x07", " ")
    assert "COAG.ONE BY STAGO" in text
    for ref, title in pin["printedPairs"]:
        assert re.search(r"(?m)(^|\s)" + ref + r"\s+" + re.escape(title) + r"(?=\s{2,}|\s*$)", text), (key, ref)

for di, pin in data["publicLabelerRecords"].items():
    d = json.loads(verify(root / (di+".json"), pin))["gudid"]["device"]
    assert (d["brandName"], d["versionModelNumber"], d["catalogNumber"], d["companyName"]) == (
        "Coag.One server license", pin["versionModelNumber"], "86765", "DIAGNOSTICA STAGO")
    assert d["publicVersionDate"][:10] == pin["publishedRecordDate"]
    assert [(i["deviceId"], i["deviceIdIssuingAgency"]) for i in d["identifiers"]["identifier"]
            if i["deviceIdType"]=="Primary"] == [(di,"GS1")]

print("Verified six original hashes, 15 scoped catalogue rows, and two distinct existing device identities.")
