"""Verify exact Requena PLACSP originals retained locally."""
import hashlib
import json
import pathlib
import subprocess
import sys

PINS = pathlib.Path(__file__).with_name("source-pins.json")


def reconcile(originals):
    docs = {}
    for rec in json.loads(PINS.read_text()):
        path = originals / rec["file"]
        content = path.read_bytes()
        if (len(content), hashlib.sha256(content).hexdigest()) != (rec["bytes"], rec["sha256"]):
            raise ValueError(f"Unexpected publisher bytes: {path.name}")
        for page in rec["pages"]:
            raw = subprocess.check_output(
                ["pdftotext", "-layout", "-f", str(page), "-l", str(page), str(path), "-"], text=True
            )
            docs[path.stem, page] = " ".join(raw.split())
    witnessed = {
        ("award", 1): ["422/2025", "07-07-2025", "Hospital General de Requena"],
        ("award", 4): ["Nº Lote: 04", "Hemostasia"],
        ("award", 5): [ "B86141009", "221.880", "268.474,8", "04/07/2025"],
        ("formal", 1): ["422/2025", "12-08-2025", "48 Mes(es)", "Hospital General de Requena"],
        ("formal", 4): ["Hemostasia", "B86141009", "221.880", "268.474,8"],
        ("formal", 5): ["422/2025.LOTE 4", "Fecha de Formalización 08/08/2025",
                        "Fecha de Entrada en Vigor del Contrato 08/08/2025", "04/07/2025"],
        ("signed", 1): ["P.A. 422/2025 LOTE 4", "CIF B86141009"],
        ("signed", 2): ["221.880,00", "46.594,80", "268.474,80", "4 de julio de 2025"],
        ("signed", 3): ["CUATRO AÑOS, desde la formalización"],
    }
    for key, tokens in witnessed.items():
        for token in tokens:
            if token not in docs[key]:
                raise ValueError(f"Expected exact field missing from {key}: {token}")
    return {"original_pdfs": 3, "stago_lots": 1, "contract_id": "422/2025.LOTE 4",
            "net_eur_cents": 22188000, "gross_eur_cents": 26847480,
            "dated_formalization": "2025-08-08", "contract_term_months": 48, "runtime_admissions": 0}


if __name__ == "__main__":
    print(json.dumps(reconcile(pathlib.Path(sys.argv[1])), sort_keys=True))
