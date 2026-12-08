"""Replay exact gazette notice locators without printing personal names."""
import hashlib
import json
import pathlib
import re
import subprocess
import sys

case = json.loads(pathlib.Path(__file__).with_name("receipt.json").read_text())
root = pathlib.Path(sys.argv[1])
roles = {}
madrid_entries = set()
for source in case["sources"]:
    path = root / source["file"]
    raw = path.read_bytes()
    assert len(raw) == source["bytes"], path.name
    assert hashlib.sha256(raw).hexdigest() == source["sha256"], path.name
    if not source["notices"]:
        continue
    sig = subprocess.check_output(["pdfsig", path], stderr=subprocess.DEVNULL, text=True)
    assert "Total document signed" in sig and "Signature is Valid." in sig, path.name
    pages = subprocess.check_output(["pdftotext", "-layout", path, "-"], text=True).split("\f")
    for n in source["notices"]:
        page = pages[n["pdf_page"] - 1]
        assert re.search(r"Pág\.\s+" + str(n["printed_page"]) + r"\b", page)
        heading = rf"(?m)^\s*{n['number']}\s*-\s*{re.escape(n['company'])}\."
        remainder = re.split(heading, page, maxsplit=1)[1]
        if "continues_on_pdf_page" in n:
            assert n["continues_on_pdf_page"] == n["pdf_page"] + 1
            next_page = pages[n["continues_on_pdf_page"] - 1]
            anchor = re.search(r"Pág\.\s+" + str(n["continues_on_printed_page"]) + r"\b", next_page)
            assert anchor
            remainder += "\n" + next_page[anchor.end():]
        segment = re.split(r"(?m)^\s*\d{5,}\s*-\s+", remainder, maxsplit=1)[0]
        body = " ".join(segment.split())
        assert n["sheet"] in body, n["number"]
        if n["sheet"] == "H M 514067":
            madrid_entries.add(n["entry"])
        assert re.search(rf"I/A {n['entry']}\s*\(\s*{re.escape(n['recorded_as_printed'])}\)", body)
        for fact in n["facts"]:
            assert fact in body, n["number"]
        if n["number"] in (181068, 207832):
            match = re.search(r"Apoderado:\s*(.*?)(?:\. (?:APODERAD|Datos registrales))", body, re.I)
            assert match, n["number"]
            roles[n["number"]] = set(map(str.strip, match[1].upper().split(";")))
        print(f"{n['number']} | {n['sheet']} | I/A {n['entry']} | matched")
assert len(roles[181068] & roles[207832]) == 2
assert madrid_entries == set(range(1,10))
print("Madrid I/A 1–9, one later Barcelona notice and two corroborating same-role strings; no cross-sheet ID asserted.")
