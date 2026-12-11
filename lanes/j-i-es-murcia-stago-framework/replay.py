"""Reconcile the scope of a Spanish contract notice with its linked contract."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
from subprocess import check_output


PINS = {
    "a.pdf": "ebff15cc0d76ba087f7885c2445c4b9e9d8639321ec5379cadb78b94763d438f",
    "b.pdf": "ebff15cc0d76ba087f7885c2445c4b9e9d8639321ec5379cadb78b94763d438f",
    "signed-a.pdf": "31250aba24beec609b8b30afb9f5bc048d6779caa46014dc6d4de02b6671aa96",
    "signed-b.pdf": "31250aba24beec609b8b30afb9f5bc048d6779caa46014dc6d4de02b6671aa96",
}


def replay(captures):
    for name, pin in PINS.items():
        if sha256((captures / name).read_bytes()).hexdigest() != pin:
            raise ValueError(f"Digest mismatch: {name}")

    def pages(name):
        return check_output(["pdftotext", "-layout", str(captures / name), "-"],
                            text=True).split("\f")

    notice, agreement = pages("a.pdf"), pages("signed-a.pdf")
    normalize = lambda value: " ".join(value.split())
    assert "Número de Expediente FFIS/AM/2024/2" in notice[0]
    assert "13-10-2025" in notice[0]
    assert "Valor estimado del contrato 2.880.000 EUR" in notice[0]
    assert "Nº Lote: 2" in notice[1] and "Valor estimado del contrato 1.000.000 EUR" in notice[1]
    assert re.findall(r"Nº Lote:\s*(\d+)", " ".join(notice)) == ["2"]
    bidders = re.split(r"^\s*Adjudicatario\s*$", notice[9], flags=re.M)
    stago = next(b for b in bidders if "Diagnostica Stago, S.L.U." in b)
    for field in ("B86141009", "28/05/2025", "DIAGNOSTICA STAGO Contrato.pdf",
                  "Importe total ofertado (sin impuestos) 0 EUR",
                  "Importe total ofertado (con impuestos) 0 EUR"):
        assert field in stago, field
    notated = normalize(agreement[1])
    assert "30 de abril de 2025" in notated and "lotes 2 y 4 del acuerdo marco" in notated
    assert "Lote 2: Kits de Laboratorio" in agreement[2]
    assert "Lote 4: Pequeño equipamiento científico" in agreement[2]
    assert "El volumen total del gasto vendrá determinado por los pedidos concretos" in normalize(" ".join(agreement))
    return {
        "expediente": "FFIS/AM/2024/2",
        "entity": {"name": "Diagnostica Stago SLU", "nif": "B86141009", "role": "framework supplier"},
        "frameworkCount": 1,
        "notice": {"publicationDate": "2025-10-13", "formalizationDateShown": "2025-05-28",
                   "scopeLotNumbers": [2], "supplierOfferedAmountEUR": 0,
                   "lot2EstimateEUR": 1000000, "frameworkEstimateEUR": 2880000},
        "agreement": {"awardResolutionDate": "2025-04-30", "scopeLotNumbers": [2, 4],
                      "expenditureDependsOnSpecificOrders": True},
        "verifiedSpecificOrders": [], "spendVerified": False,
        "shipmentOrDeliveryVerified": False, "exactProductsVerified": False, "pins": PINS,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures", type=Path)
    print(json.dumps(replay(parser.parse_args().captures), indent=2, sort_keys=True))
