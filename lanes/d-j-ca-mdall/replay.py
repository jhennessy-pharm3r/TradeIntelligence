"""Verify Health Canada MDALL exact equipment records at licence–device grain."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import hashlib
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
RECEIPT = json.loads((ROOT / "receipt.json").read_bytes())
BASE = "https://health-products.canada.ca/api/medical-devices/"
COMPANY_ID = 103099
COMPANY_NAME = "DIAGNOSTICA STAGO SAS"
COMPACT, RMAX = "STA COMPACT MAX", "STA R MAX"
# These are four exact scope rows, not a full portfolio or a name-only join.
EQUIPMENT = {
    (14320, 1007616): (COMPACT, "dn-sta-compact-max.json"),
    (14329, 591477): (COMPACT, "dn-sta-compact-max.json"),
    (69138, 812253): (RMAX, "dn-sta-r-max.json"),
    (97027, 812253): (RMAX, "dn-sta-r-max.json"),
}
OLD_PAIR = (69138, 812253)
ACTIVE_PAIR = (97027, 812253)
LICENCE_NUMBERS = tuple(sorted({l for l, _ in EQUIPMENT}))
DEVICE_IDS = tuple(sorted({d for _, d in EQUIPMENT}))
COMPANY_FIELDS = ("company_id", "company_name")
LICENCE_FIELDS = ("original_licence_no", "company_id", "licence_name",
                  "first_licence_status_dt", "last_refresh_dt", "end_date")
DEVICE_FIELDS = ("original_licence_no", "device_id", "trade_name", "first_licence_dt", "end_date")
IDENTIFIER_FIELDS = ("original_licence_no", "device_id", "device_identifier", "first_licence_dt", "end_date")
NAME_SEARCHES = {"dn-sta-compact-max.json": COMPACT, "dn-sta-r-max.json": RMAX}
ZERO_SEARCHES = {"model-compactmax3.json": "STA Compact Max 3", "model-rmax3.json": "STA R MAX 3"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def originals():
    result = {
        "company.json": "company/?id=103099&type=json",
        "model-rmax3.json": "device/?device_name=STA%20R%20MAX%203&type=json",
        "model-compactmax3.json": "device/?device_name=STA%20Compact%20Max%203&type=json",
        "dn-sta-r-max.json": "device/?device_name=STA+R+MAX&type=json",
        "dn-sta-r-max-archived.json": "device/?device_name=STA+R+MAX&state=archived&type=json",
        "dn-sta-compact-max.json": "device/?device_name=STA+COMPACT+MAX&type=json",
    }
    for lid in LICENCE_NUMBERS:
        result[f"licence-{lid}.json"] = f"licence/?id={lid}&lang=en&type=json"
    for did in DEVICE_IDS:
        for name in ("device", "deviceidentifier"):
            result[f"{name}-{did}.json"] = f"{name}/?id={did}&type=json"
    return {name: BASE + suffix for name, suffix in result.items()}


def verify(raw, pin, name):
    require(len(raw) == pin["bytes"] and hashlib.sha256(raw).hexdigest() == pin["sha256"],
            f"Changed Health Canada response: {name}")


def unique_object(items):
    d = dict(items)
    require(len(items) == len(d), "Duplicate JSON field in MDALL response")
    return d


def read_verified(path):
    require({s: d["url"] for s, d in RECEIPT["sources"].items()} == originals(), "Unexpected MDALL URL scope")
    raws = {}
    for name, pin in RECEIPT["sources"].items():
        raw = (path / name).read_bytes()
        verify(raw, pin, name)
        raws[name] = json.loads(raw, object_pairs_hook=unique_object)
    return raws


def fields(row, wanted):
    require(isinstance(row, dict) and all(k in row for k in wanted), "Missing allowed MDALL fields")
    return {k: row[k] for k in wanted}


def records(result):
    require(isinstance(result, list) and all(isinstance(r, dict) for r in result), "Expected JSON array of objects")
    return result


def pair(row):
    p = (row["original_licence_no"], row["device_id"])
    require(all(type(x) is int and x > 0 for x in p), "Invalid integer licence/device key")
    return p


def day(value):
    require(isinstance(value, str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value),
            "Invalid MDALL date format")
    require(date.fromisoformat(value).isoformat() == value <= RECEIPT["retrievedOn"], "Date outside captured source")
    return value


def ended(start, end):
    require(end is None or day(start) <= day(end), "MDALL end date precedes source start")


def licence(row, lid):
    out = fields(row, LICENCE_FIELDS)
    require(type(out["original_licence_no"]) is int and out["original_licence_no"] == lid and
            type(out["company_id"]) is int and out["company_id"] == COMPANY_ID,
            "Licence not bound to exact reviewed Health Canada company")
    require(isinstance(out["licence_name"], str) and out["licence_name"], "Missing licence name")
    require(day(out["first_licence_status_dt"]) <= day(out["last_refresh_dt"]), "Licence refresh precedes issue")
    ended(out["first_licence_status_dt"], out["end_date"])
    return out


def approved_device(row, expected, name):
    out = fields(row, DEVICE_FIELDS)
    require(pair(out) == expected and out["trade_name"] == name, "Wrong MDALL equipment licence, device or name")
    day(out["first_licence_dt"])
    ended(out["first_licence_dt"], out["end_date"])
    return out


def identifiers(results, did, devices):
    out, seen = {}, set()
    for ordinal, row in enumerate(records(results)):
        r = fields(row, IDENTIFIER_FIELDS)
        p = pair(r)
        require(p[1] == did and p in devices, "Identifier row not bound to a reviewed licence–device pair")
        require(isinstance(r["device_identifier"], str) and re.fullmatch(r"[0-9]{5}", r["device_identifier"]),
                "Identifier outside bounded label-code scope")
        require(day(devices[p]["first_licence_dt"]) <= day(r["first_licence_dt"]), "Identifier predates device record")
        ended(r["first_licence_dt"], r["end_date"])
        removal = devices[p]["end_date"]
        require(removal is None or (r["end_date"] is not None and r["end_date"] <= removal),
                "Identifier removal extends past removed device row")
        key = (*p, r["device_identifier"], r["first_licence_dt"])
        require(key not in seen, "Duplicate exact identifier row")
        seen.add(key)
        out.setdefault(p, []).append({**r, "source": f"deviceidentifier-{did}.json", "recordIndex": ordinal})
    require(out.keys() == devices.keys(), "Reviewed licence–device pair lacks identifier rows")
    return out


def project(inputs):
    company = fields(inputs["company.json"], COMPANY_FIELDS)
    require(type(company["company_id"]) is int and company == {"company_id": COMPANY_ID, "company_name": COMPANY_NAME},
            "Wrong exact Health Canada company")
    licences = {lid: licence(inputs[f"licence-{lid}.json"], lid) for lid in LICENCE_NUMBERS}
    controls = []
    for filename, searched in ZERO_SEARCHES.items():
        total = len(records(inputs[filename]))
        require(total == 0, "Requested Max 3 search no longer empty")
        controls.append({"query": searched, "source": filename, "returnedRows": total})
    searches = {}
    selected = {}
    for filename, searched in NAME_SEARCHES.items():
        rows = records(inputs[filename])
        searches[filename] = {"returnedRows": len(rows), "matchedRows": 0}
        for i, r in enumerate(rows):
            if r.get("trade_name") != searched:
                continue
            p = pair(r)
            require(p not in selected and EQUIPMENT.get(p) == (searched, filename),
                    "Unexpected or duplicate exact equipment in name response")
            selected[p] = (approved_device(r, p, searched), filename, i)
            searches[filename]["matchedRows"] += 1
    require(selected.keys() == EQUIPMENT.keys(), "Reviewed equipment row missing from exact-name results")

    # The ID response for 812253 has a single root row and would miss the older
    # parent. Only the name+archived response independently attests that pair.
    historical = records(inputs["dn-sta-r-max-archived.json"])
    require(len(historical) == 1 and selected[OLD_PAIR][0] == approved_device(historical[0], OLD_PAIR, RMAX)
            and historical[0]["end_date"] is not None, "Archived exact equipment row mismatch")
    id_pairs = {p[1]: p for p in EQUIPMENT if p != OLD_PAIR}
    require(id_pairs[812253] == ACTIVE_PAIR, "Exact ID scope cannot substitute archived parent")
    for did, p in id_pairs.items():
        lookup = approved_device(inputs[f"device-{did}.json"], p, EQUIPMENT[p][0])
        require(lookup == selected[p][0], "Exact device ID and name response disagree")
    id_rows = {}
    for did in DEVICE_IDS:
        id_rows.update(identifiers(inputs[f"deviceidentifier-{did}.json"], did,
                                  {p: selected[p][0] for p in selected if p[1] == did}))

    equipment = []
    for p in sorted(selected):
        data, filename, ordinal = selected[p]
        lid, did = p
        require(licences[lid]["first_licence_status_dt"] <= data["first_licence_dt"],
                "Device row predates first licence issue")
        alternate = ({"source": "dn-sta-r-max-archived.json", "recordIndex": 0} if p == OLD_PAIR
                     else {"source": f"device-{did}.json", "recordIndex": None})
        equipment.append({"device": data, "searchLocator": {"source": filename, "recordIndex": ordinal},
                          "independentLocator": alternate, "identifiers": id_rows[p]})
    return {"company": company, "licences": [licences[l] for l in LICENCE_NUMBERS], "equipment": equipment,
            "nameSearchReceipts": searches, "emptyQueryControls": controls}


def fetch_one(path, name, url):
    pin = RECEIPT["sources"][name]
    subprocess.run(["curl", "-fsSL", "--proto", "=https", "--proto-redir", "=https",
                    "--max-time", "60", "--max-filesize", str(pin["bytes"]),
                    "-o", str(path / name), url], check=True)


def fetch(path):
    with ThreadPoolExecutor(max_workers=4) as pool:
        jobs = [pool.submit(fetch_one, path, name, url) for name, url in originals().items()]
        for job in jobs:
            job.result()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--originals", type=Path, help="Replay saved exact official responses without network")
    args = parser.parse_args()
    with TemporaryDirectory() as td:
        path = args.originals or Path(td)
        if not args.originals:
            fetch(path)
        result = project(read_verified(path))
    require(result == RECEIPT["projection"], "Replayed MDALL projection differs from reviewed receipt")
    print("Verified 16 MDALL responses, 1 company, 4 licence–device records, 3 distinct device IDs, 9 identifier rows")


if __name__ == "__main__":
    main()
