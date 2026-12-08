"""Check the original Swissmedic-hosted manufacturer notice without exporting its text."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

RECEIPT = Path(__file__).with_name("receipt.json")


def verify_page(text, receipt):
    literal = ["January 28th 2019", receipt["manufacturerAction"], f'ref. {receipt["reference"]}']
    if not all(x in text for x in literal) or not re.search(r"STA®?\s*[–-]\s*VWF:RCo", text):
        raise ValueError("notice identifier, date or product did not match")
    printed = re.findall(r"Lot (\d{6})\s*[-–]\s*Exp\.\s*(\d{4}-\d{2}-\d{2})", text)
    expected = [(row["number"], row["expiryAsPrinted"]) for row in receipt["lots"]]
    if printed != expected or len({lot for lot, date in printed}) != len(expected):
        raise ValueError("lot and expiry table did not match")


def replay(path):
    receipt = json.loads(RECEIPT.read_text())
    original = receipt["verifiedOriginal"]
    body = path.read_bytes()
    if not body.startswith(b"%PDF-") or (len(body), hashlib.sha256(body).hexdigest()) != (original["bytes"], original["sha256"]):
        raise ValueError("original PDF bytes differ")
    raw = subprocess.check_output(["pdftotext", "-layout", str(path), "-"], text=True)
    pages = [page for page in raw.split("\f") if page.strip()]
    if len(pages) != original["pages"]:
        raise ValueError("page count differs")
    verify_page(pages[0], receipt)
    return {"originals": 1, "lotsVerified": len(receipt["lots"]), "manufacturerAction": receipt["manufacturerAction"]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("original", type=Path)
    print(json.dumps(replay(parser.parse_args().original)))
