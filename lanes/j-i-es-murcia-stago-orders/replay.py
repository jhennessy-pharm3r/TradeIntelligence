"""Replay the publisher's bounded order listing without attributing a parent agreement."""
import argparse
import csv
from datetime import datetime
from decimal import Decimal
from hashlib import sha256
import io
import json
from pathlib import Path
import re

PIN = "7c0a8a19f4d43ef57d267c2f0357d90df16a90e3b2fd61e9d0554e0dba58f348"
URL = "https://transparencia.ffis.es/ServletDocument?document=181639"


def replay(folder):
    payload, other = ((folder / name).read_bytes() for name in ("child-a", "child-b"))
    if payload != other or sha256(payload).hexdigest() != PIN:
        raise ValueError("Original CSV captures do not match the pinned bytes")
    reader = csv.DictReader(io.StringIO(payload.decode("cp1252"), newline=""), delimiter=";")
    rows = list(reader)
    assert len(rows) == 1408
    assert not any("expediente" in name.lower() or "nif" in name.lower()
                   for name in reader.fieldnames)
    date = lambda row: datetime.strptime(row["Fecha pedido"], "%d/%m/%Y").date().isoformat()
    dates = sorted(date(row) for row in rows)
    cents = lambda amount: int(Decimal(amount.replace(",", ".")) * 100)
    seller = lambda row: re.sub(r"[^A-Z]", "", row["Empresa"].upper())
    orders = {}
    for row in rows:
        if seller(row) != "DIAGNOSTICASTAGOSLU":
            continue
        assert row["Lote"] == "Kits de laboratorio"
        order = row["Pedido"]
        assert {seller(same) for same in rows if same["Pedido"] == order} == {"DIAGNOSTICASTAGOSLU"}
        who = orders.setdefault(order, {"date": date(row), "lines": [], "totalCentsBeforeVAT": 0})
        assert who["date"] == date(row)
        quantity = int(row["Cantidad"])
        unit, total = cents(row["Precio sin IVA"]), cents(row["Precio Sin IVA Total"])
        assert quantity * unit == total
        who["lines"].append({"referenceAsPrinted": row["Referencia"],
                             "quantity": quantity, "totalCentsBeforeVAT": total})
        who["totalCentsBeforeVAT"] += total
    observations = sorted(orders.items(), key=lambda item: item[1]["date"])
    return {
        "source": URL, "sha256": PIN, "sourceLineRecords": len(rows),
        "coverageFrom": dates[0], "coverageThrough": dates[-1],
        "supplierAsPrinted": "DIAGNOSTICA STAGO, S. L. U.",
        "orders": [{"order": ref, **entry} for ref, entry in observations],
        "lineTotalCentsBeforeVAT": sum(entry["totalCentsBeforeVAT"] for _, entry in observations),
        "parentFrameworkVerified": False, "paymentOrDeliveryVerified": False,
        "catalogueProductIdentityVerified": False,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures", type=Path)
    print(json.dumps(replay(parser.parse_args().captures), indent=2, sort_keys=True))
