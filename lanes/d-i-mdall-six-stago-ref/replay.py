"""Replay a six-reference Health Canada identifier screen from pinned JSON."""
import argparse
from hashlib import sha256
import json
from pathlib import Path

REFS = ("00311US", "00322US", "01163", "00333", "39430", "T1103")
FIRMS = {103099, 131868}
API = "https://health-products.canada.ca/api/medical-devices"


def replay(folder, pins):
    def read(name):
        content = (folder / name).read_bytes()
        if sha256(content).hexdigest() != pins[name]:
            raise ValueError(f"Unexpected original bytes: {name}")
        return json.loads(content)

    def single(kind, id_):
        row = read(f"{kind}-{id_}.json")
        if isinstance(row, list):
            assert len(row) == 1
            row = row[0]
        return row

    results = {}
    for ref in REFS:
        candidates = read(f"{ref}.json")
        exact = [r for r in candidates if r["device_identifier"] == ref]
        matches = []
        for r in exact:
            parent_id, child_id = r["original_licence_no"], r["device_id"]
            parent = single("licence", parent_id)
            unrelated = parent["company_id"] not in FIRMS
            if unrelated:
                matches.append({"result": "unrelated literal code excluded", "licence": parent_id})
                continue
            historical = r["end_date"] is not None
            approved_parent = parent["licence_status"] == "I"
            result = ("under issued system" if not historical and approved_parent else
                      "historical identifier" if approved_parent else "discontinued parent")
            item = {"licence": parent_id, "device": child_id, "identifierAdded": r["first_licence_dt"],
                    "identifierEnd": r["end_date"], "result": result,
                    "parentStatusAsFiled": parent["licence_status"], "parentClassAsFiled": parent["appl_risk_class"],
                    "parentEnd": parent["end_date"], "parentTypeAsFiled": parent["licence_type_desc"]}
            if f"device-{child_id}.json" in pins:
                child = single("device", child_id)
                item["childNameAsFiled"] = child["trade_name"]
                item["childEnd"] = child["end_date"]
            matches.append(item)
        results[ref] = {"source": f"{API}/deviceidentifier/?device_identifier={ref}&lang=en&type=json",
                        "returnedRows": len(candidates), "exactRows": len(exact), "records": matches}
    return {"asOf": "2026-12-11", "results": results, "pins": pins,
            "limits": "Source record and parent class only. No standalone class, shipment, importer, or current formulation inferred."}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures", type=Path)
    args = parser.parse_args()
    # Prefer the immutable original SHA-256 list from a checked-in receipt.
    receipt = json.loads(Path(__file__).with_name("receipt.json").read_text())
    print(json.dumps(replay(args.captures, receipt["pins"]), indent=2, sort_keys=True, ensure_ascii=False))
