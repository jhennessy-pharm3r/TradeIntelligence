"""Reconcile HemoSonics prime award evidence, without publishing raw award bytes."""
import argparse
from decimal import Decimal
from hashlib import sha256
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
UEI = "PFFKCTPB2NX2"
PERIOD = {"start_date": "2007-10-01", "end_date": "2026-12-09"}
VA_EXISTING = "36C26126P0353"
HOLD = {"FA865015C6614", "N0001410M0360", "W81XWH17C0082"}
DESCRIPTIONS = {
    "36C24625P0299": ("VISCOELASTIC TESTING INSTRUMENTATION SYSTEM", "Viscoelastic testing instrumentation", []),
    VA_EXISTING: ("HEMOSONICS QUANTRA TEG SUPPLIES AND SERVICE, BASE PLUS FOUR OPTION YEAR", "Quantra supplies and service", []),
    "36C26222P2100": ("BLOOD ANALYZER.", "Blood analyzer", []),
    "FA441720P0028": ("QUANTR Q PLUS BLOOD ANALYZER", "Blood analyzer", ["QUANTR Q PLUS"]),
    "FA486120P0102": ("HEMOSTASIS ANALYZER", "Hemostasis analyzer", []),
    "FA486120P0122": ("HEMOSONICS QUANTRA QPLUS ANALYZER KITS", "Analyzer kits", ["QUANTRA QPLUS"]),
    "FA486122P0010": ("99 MDG QUANTRA HEMOSTASIS ANALYZER WITH INSTALL KIT AND PRINTER", "Hemostasis analyzer with installation kit and printer", ["QUANTRA"]),
    "FA865014M6521": ("IGF::OT::IGF A POINT-OF-CARE DEVICE FOR DIAGNOSIS OF PLATELET INJURY IN TRAUMA PATIENTS", "Research on a point-of-care device for platelet injury", []),
}

def snapshot(path):
    raw = path.read_bytes()
    return json.loads(raw, parse_float=Decimal), {"bytes": len(raw), "sha256": sha256(raw).hexdigest()}

def cents(number):
    amount = Decimal(number) * 100
    assert amount == amount.to_integral_value()
    return int(amount)

def verify(folder):
    query, qp = snapshot(folder / "query-p1.json")
    index, ip = snapshot(folder / "index-p1.json")
    assert query["filters"] == {"award_type_codes": ["A","B","C","D"], "recipient_search_text": [UEI], "time_period": [PERIOD]}
    assert query["page"] == index["page_metadata"]["page"] == 1 and not index["page_metadata"]["hasNext"]
    assert len(index["results"]) == 11 and len({r["generated_internal_id"] for r in index["results"]}) == 11
    assert {r["Award ID"] for r in index["results"]} == DESCRIPTIONS.keys() | HOLD
    held, rows = [], []
    for r in sorted(index["results"], key=lambda x: x["Award ID"]):
        piid, key = r["Award ID"], r["generated_internal_id"]
        assert r["Recipient UEI"] == UEI
        if piid in HOLD:
            held.append({"id": piid, "reason": "Not all exact original responses independently verified."})
            continue
        a, ap = snapshot(folder / f"{key}.award.json")
        t, tp = snapshot(folder / f"{key}.tx.json")
        p = a["recipient"]
        assert a["piid"] == piid and a["generated_unique_award_id"] == key
        assert p["recipient_uei"] == UEI and r["Recipient Name"] == p["recipient_name"] == "HEMOSONICS, LLC"
        assert r["Awarding Agency"] == a["awarding_agency"]["toptier_agency"]["name"]
        printed, scope, terms = DESCRIPTIONS[piid]
        assert a["description"].strip() == r["Description"].strip() == printed
        assert all(term in printed for term in terms)
        assert not t["page_metadata"]["hasNext"] and t["results"]
        total = cents(a["total_obligation"])
        assert sum(cents(x["federal_action_obligation"]) for x in t["results"]) == total
        assert a["total_outlay"] is None
        parent = "TZTRNAB4M8B5" if piid == "36C26222P2100" else UEI
        assert p["parent_recipient_uei"] == parent
        assert " ".join(p["parent_recipient_name"].replace(",","").split()) == "HEMOSONICS LLC"
        rows.append({"id": piid, "source": "https://www.usaspending.gov/award/"+key+"/", "signed": a["date_signed"],
                     "agency": r["Awarding Agency"], "scope": scope, "printedInstrumentWording": terms,
                     "actions": len(t["results"]), "commitmentCents": total, "outlayReported": False,
                     "recipientParentUeiField": parent, "alreadyPublished": piid == VA_EXISTING,
                     "awardEvidence": ap, "transactionEvidence": tp})
    assert len(rows) == 8 and len(held) == 3 and sum(r["actions"] for r in rows) == 14
    assert len([r for r in rows if r["alreadyPublished"]]) == 1
    return {"capturedOn":"2026-12-09", "recipient":"HEMOSONICS, LLC", "recipientUei":UEI, "searchWindow":PERIOD,
            "indexMatches":11, "queryEvidence":qp, "indexEvidence":ip,"awards":rows,"held":held}

if __name__ == "__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("capture",type=Path)
    p.add_argument("--out",type=Path)
    opts=p.parse_args()
    checked=json.dumps(verify(opts.capture),indent=2)+"\n"
    if opts.out:
        opts.out.write_text(checked)
    else:
        assert (HERE/"original-receipt-narrow.json").read_text()==checked
    print("Eight HemoSonics award originals and 14 actions verified; seven additional awards and one existing case.")
