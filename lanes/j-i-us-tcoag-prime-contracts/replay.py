"""Reproduce a narrow USAspending audit without copying raw award files."""
import argparse
from decimal import Decimal
from hashlib import sha256
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
UEI = "D1ENY45MMEK8"
PERIOD = {"start_date": "2007-10-01", "end_date": "2026-12-09"}
EXPECTED = {
    "VA69D578A10418": ("LUPUS ANTICOAGULANT CONTROLS FOR VA MEDICAL CENTER, HINES, IL", "Lupus anticoagulant controls", "STAGO INTERNATIONAL", "MEHGB3JB5RV6"),
    "W91YTV11F0006": ("PT/APTT/FIBRINOGEN TEST-CPRR", "PT, APTT and fibrinogen tests priced per reportable result", "STAGO INTERNATIONAL", "MEHGB3JB5RV6"),
    "W91YU010P0723": ("MAINTENANCE REPAIR AND SERVICE", "Maintenance, repair and service", "DIAGNOSTICA STAGO INC", "ND7MY2A4ZUE9"),
    "W91YU012F0115": ("COAG SUPPLIES", "Coagulation supplies", "STAGO INTERNATIONAL", "MEHGB3JB5RV6"),
}


def snapshot(path):
    raw = path.read_bytes()
    return json.loads(raw, parse_float=Decimal), {
        "bytes": len(raw), "sha256": sha256(raw).hexdigest(),
    }


def cents(value):
    result = Decimal(value) * 100
    assert result == result.to_integral_value()
    return int(result)


def verify(folder):
    query, query_pin = snapshot(folder / "query-p1.json")
    index, index_pin = snapshot(folder / "index-p1.json")
    assert query["filters"] == {
        "award_type_codes": ["A", "B", "C", "D"],
        "recipient_search_text": [UEI], "time_period": [PERIOD],
    }
    assert query["page"] == index["page_metadata"]["page"] == 1
    assert not index["page_metadata"]["hasNext"]
    candidates = index["results"]
    assert len(candidates) == len(EXPECTED)
    assert {r["Award ID"] for r in candidates} == EXPECTED.keys()
    assert len({r["generated_internal_id"] for r in candidates}) == len(EXPECTED)
    verified = []
    for r in sorted(candidates, key=lambda row: row["Award ID"]):
        key = r["generated_internal_id"]
        piid = r["Award ID"]
        expected, description, reported_parent, parent_uei = EXPECTED[piid]
        a, award_pin = snapshot(folder / (key + ".award.json"))
        t, tx_pin = snapshot(folder / (key + ".tx.json"))
        recipient = a["recipient"]
        assert r["Recipient UEI"] == recipient["recipient_uei"] == UEI
        assert r["Recipient Name"] == recipient["recipient_name"] == "TCOAG US INC"
        assert a["generated_unique_award_id"] == key and a["piid"] == piid
        assert recipient["parent_recipient_name"] == reported_parent
        assert recipient["parent_recipient_uei"] == parent_uei
        assert a["description"].strip() == r["Description"].strip() == expected
        assert not t["page_metadata"]["hasNext"] and t["results"]
        amount = cents(a["total_obligation"])
        assert sum(cents(row["federal_action_obligation"]) for row in t["results"]) == amount
        assert a["total_outlay"] is None
        assert r["Awarding Agency"] == a["awarding_agency"]["toptier_agency"]["name"]
        verified.append({
            "id": piid, "source": "https://www.usaspending.gov/award/" + key + "/",
            "signed": a["date_signed"], "sourceAwardingAgency": r["Awarding Agency"],
            "scope": description, "recipientParentField": reported_parent,
            "recipientParentUeiField": parent_uei, "actions": len(t["results"]),
            "commitmentCents": amount, "outlayReported": False,
            "awardEvidence": award_pin, "transactionEvidence": tx_pin,
        })
    assert sum(row["actions"] for row in verified) == 18
    return {
        "capturedOn": "2026-12-09", "exactRecipient": "TCOAG US INC",
        "recipientUei": UEI, "scope": "U.S. federal prime contract awards returned by the pinned exact-recipient search",
        "searchWindow": PERIOD, "queryEvidence": query_pin, "indexEvidence": index_pin,
        "awards": verified,
    }


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("capture", type=Path)
    p.add_argument("--out", type=Path)
    opts = p.parse_args()
    result = json.dumps(verify(opts.capture), indent=2) + "\n"
    if opts.out:
        opts.out.write_text(result)
    else:
        assert (HERE / "original-receipt-narrow.json").read_text() == result
    print("Four Tcoag US awards and 18 funding actions verified.")
