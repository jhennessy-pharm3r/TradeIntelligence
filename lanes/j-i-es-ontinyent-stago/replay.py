"""Verify local PLACSP originals without publishing document bytes or signatory fields."""
import hashlib
import json
import pathlib
import subprocess
import sys

PINS = pathlib.Path(__file__).with_name("source-pins.json")


def verify(root):
    docs = {}
    for source in json.loads(PINS.read_text()):
        path = root / source["file"]
        value = path.read_bytes()
        if len(value) != source["bytes"] or hashlib.sha256(value).hexdigest() != source["sha256"]:
            raise ValueError(f"Unexpected publisher bytes: {path.name}")
        for page in source["pages"]:
            cmd = ["pdftotext", "-layout", "-f", str(page), "-l", str(page), str(path), "-"]
            docs[path.stem, page] = " ".join(subprocess.check_output(cmd, text=True).split())
    for key, tokens in {
        ("award", 1): ["PA SARA 583 2025", "12-06-2025", "General d’Ontinyent"],
        ("award", 3): ["Diagnostica Stago, S.L.U.", "NIF B86141009", "Francia", "260.308,8", "314.973,65", "11/06/2025"],
        ("formal", 1): ["PA SARA 583 2025", "11-07-2025", "01/10/2025 durante 36 Mes(es)"],
        ("formal", 3): ["Diagnostica Stago, S.L.U.", "NIF B86141009", "Francia", "260.308,8", "314.973,65",
                        "CONTPASARA5832025L1DSXO", "08/07/2025", "01/08/2025", "11/06/2025"],
        ("signed", 1): ["DIAGNOSTICA STAGO, S.L.U. con NIF B86141009"],
        ("signed", 2): ["36 meses (3 años)", "1 de septiembre de 2025", "31/08/2028",
                        "260.308,80", "54.664,85", "314.973,65", "12 meses más"],
    }.items():
        for token in tokens:
            if token not in docs[key]:
                raise ValueError(f"Expected exact field missing from {key}: {token}")
    return {
        "original_pdfs": 3, "stago_lots": 1, "contract_id": "CONTPASARA5832025L1DSXO",
        "pre_vat_eur_cents": 26030880, "vat_eur_cents": 5466485, "with_vat_eur_cents": 31497365,
        "executed_notice_date": "2025-07-08", "notice_effective_date": "2025-08-01",
        "signed_initial_planned_start": "2025-09-01", "notice_planned_start": "2025-10-01",
        "actual_start": None, "runtime_admissions": 0,
    }


if __name__ == "__main__":
    print(json.dumps(verify(pathlib.Path(sys.argv[1])), sort_keys=True))
