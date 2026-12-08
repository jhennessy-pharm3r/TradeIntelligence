"""Reconcile exact ChileCompra OCDS witnesses, without exporting payloads."""
from copy import deepcopy
import hashlib
import json
from pathlib import Path
import sys

RECEIPT = Path(__file__).with_name("receipt.json")


def exact(path, pin):
    raw = path.read_bytes()
    if (len(raw), hashlib.sha256(raw).hexdigest()) != (pin["bytes"], pin["sha256"]):
        raise ValueError(f"bytes differ for {path.name}")
    return json.loads(raw)


def without_award_urls(pkg):
    pkg = deepcopy(pkg)
    for release in pkg["releases"]:
        for award in release["awards"]:
            for doc in award.get("documents", []):
                doc.pop("url", None)
    return pkg


def validate_case(tender, award, case, policy):
    if any(doc.get("license") != policy["licence"] or doc["publisher"]["name"] != policy["publisher"]
           for doc in (tender, award)):
        raise ValueError("licence or publisher changed")
    ts, ars = tender["releases"], award["releases"]
    if len(ts) != case["tenderReleaseCount"] or len(ars) != 1:
        raise ValueError("release count differs")
    if any(r["ocid"] != case["ocid"] for r in ts + ars) or ars[0]["id"] != case["release"]:
        raise ValueError("OCID or award release differs")
    if any(r["tender"]["procuringEntity"]["id"] != case["buyerId"] for r in ts):
        raise ValueError("procurement entity changed")
    [raw] = ars[0]["awards"]
    pin, line = case["award"], case["selectedLine"]
    fields = ("id", "date", "status")
    if not all(raw[k] == pin[k] for k in fields) or raw["value"] != {
        "amount": pin["amount"], "currency": pin["currency"]
    } or sorted(z["id"] for z in raw["suppliers"]) != pin["supplierIds"]:
        raise ValueError("award identification, value or supplier set changed")
    if len(raw["items"]) != pin["awardLineCount"]:
        raise ValueError("award line count changed")
    if any(sum(x["id"] == line["id"] for x in r["tender"]["items"]) != 1 for r in ts):
        raise ValueError("native tender item not present exactly once")
    [item] = [x for x in raw["items"] if x["id"] == line["id"]]
    if (item["description"], item["quantity"], item["unit"]["name"], item["unit"]["value"]) != (
        line["description"], line["quantity"], line["unit"],
        {"amount": line["unitPrice"], "currency": pin["currency"]}
    ):
        raise ValueError("award line text, quantity, unit or price changed")
    if line["exactStagoReferenceVerified"] or line["soleSupplierAtAward"] != (len(raw["suppliers"]) == 1):
        raise ValueError("award evidence was widened")
    return {"tender": case["tender"], "award": pin["id"], "line": line["id"], "verifiedExactStagoReference": False}


def replay(directories):
    policy = json.loads(RECEIPT.read_text())
    if len(directories) != len(policy["cases"]):
        raise ValueError("provide Santa Cruz and Valparaíso originals, in that order")
    result = []
    for root, case in zip(directories, policy["cases"]):
        files = {n: exact(root / n, pin) for n, pin in case["originals"].items()}
        if files["tender.json"] != files["tender.canonical.json"]:
            raise ValueError("tender mirrors differ")
        if without_award_urls(files["award.json"]) != without_award_urls(files["award.canonical.json"]):
            raise ValueError("award mirrors differ outside opaque document URLs")
        if files["contract.json"].get("status") != case["originals"]["contract.json"]["applicationStatus"]:
            raise ValueError("contract endpoint status differs")
        result.append(validate_case(files["tender.json"], files["award.json"], case, policy))
    return result


if __name__ == "__main__":
    print(json.dumps(replay([Path(x) for x in sys.argv[1:]]), ensure_ascii=False, indent=2))
