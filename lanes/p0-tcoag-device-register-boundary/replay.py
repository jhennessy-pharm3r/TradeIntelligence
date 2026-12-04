#!/usr/bin/env python3
"""Reconcile exact administrative identifiers across two bounded Tcoag product registers."""
import hashlib
import json
import re
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
PINS = {
    "us_equipment": ("d-i-accessgudid-tcoag-equipment", "0332fbcf929e30c49b6556acd40e21559433f0b7b8e3b32e8ebeda29460fccf4"),
    "us_destiny": ("d-i-accessgudid-destiny", "802ebf956f537057fe8421d5a2e95e4172f297275c35a4d7468909197d9aff0e"),
    "ca_equipment": ("d-j-ca-mdall-other-equipment", "9a687e70139eae61b56b082dc9c8fa1926a5c42e247d2a88f76803dc4f740ee8"),
    "ie_identity": ("b-i-ie-tcoag-cro-history", "78c96e0856c408f15edf2c07f9024ddac092e24e6a6f149ec122b21418f16d68"),
}
ENTITY = "TCOAG IRELAND LIMITED"
DI = {"05391521421005", "05391521421012", "05391521421029", "05391521421081"}
DEVICE_FIELDS = {"original_licence_no", "device_id", "trade_name", "first_licence_dt", "end_date"}
PARENT_FIELDS = {"original_licence_no", "company_id", "first_licence_status_dt", "end_date", "last_refresh_dt"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_pinned():
    inputs, docs = {}, []
    for name, (lane, digest) in PINS.items():
        loc = HERE.parent / lane / "receipt.json"
        original = loc.read_bytes()
        require(hashlib.sha256(original).hexdigest() == digest, "changed reviewed receipt: " + name)
        inputs[name] = json.loads(original)
        docs.append({"role": name, "receipt": f"lanes/{lane}/receipt.json", "sha256": digest})
    return inputs, docs


def valid_day(value):
    require(isinstance(value, str) and bool(re.fullmatch(r"\d{4}-\d{2}-\d{2}", value)), "date field drift")
    date.fromisoformat(value)
    return value


def printed_name_lead(value):
    # Two dated name leads only; this never produces an identity link.
    return re.search(r"(?<![A-Z0-9])DESTINY +(MAX|PLUS)(?![A-Z0-9])", value.upper())


def project(inputs):
    equipment, destiny = inputs["us_equipment"], inputs["us_destiny"]
    canada, ireland = inputs["ca_equipment"], inputs["ie_identity"]
    require(equipment["jurisdiction"] == destiny["jurisdiction"] == "US" and canada["jurisdiction"] == "CA" and
            ireland["sourceJurisdiction"] == "IE", "registry jurisdiction drift")
    require(equipment["references"]["terms"] == destiny["references"]["terms"] == "https://accessgudid.nlm.nih.gov/terms",
            "changed AccessGUDID reuse reference")
    require("Open Government Licence" in canada["attribution"], "changed MDALL reuse attribution")
    require(equipment["capturedOnUtc"] == destiny["capturedOnUtc"], "AccessGUDID captures must align")
    us = [x["identity"] for x in equipment["records"]] + [destiny["identity"]]
    require(len(us) == 4 and {x["primaryDi"] for x in us} == DI and
            len({x["publicDeviceRecordKey"] for x in us}) == 4, "wrong/duplicate exact DI or public record key")
    require(all(x["reportedLabeler"] == ENTITY and "catalogNumber" in x and x["catalogNumber"] is None for x in us),
            "changed labeler or non-null/missing catalogue field requires review")
    require(all(x["versionModelNumber"] and x["publicDeviceRecordKey"] for x in us),
            "changed administrative filed-model/record field")

    companies = [x for x in canada["companies"] if x["company_id"] == 131868]
    require(len(companies) == 1 and companies[0]["company_name"] == ENTITY, "wrong scoped MDALL company record")
    ca = [x for x in canada["equipment"] if x["filedCompanyId"] == 131868]
    require(len(ca) == 2 and {(x["device"]["original_licence_no"], x["device"]["device_id"]) for x in ca} ==
            {(63771, 240324), (82155, 531221)}, "wrong/duplicate expected MDALL pair")
    require(all(set(x["device"]) == DEVICE_FIELDS and set(x["licence"]) == PARENT_FIELDS for x in ca),
            "MDALL projected field shape changed; possible new crosswalk requires review")
    require(all(x["device"]["original_licence_no"] == x["licence"]["original_licence_no"] and
                x["licence"]["company_id"] == 131868 for x in ca), "wrong filed parent licence company")
    exact_company = ireland["projection"]["openCompanyRecord"]
    require(exact_company["companyNumberAsShown"] == "482053" and exact_company["companyNameAsShown"] == ENTITY,
            "wrong separately reviewed Irish registration")

    def mdall_key(row):
        fields = row["device"]
        return f'{fields["original_licence_no"]}/{fields["device_id"]}'

    leads = []
    for u in sorted(us, key=lambda x: x["primaryDi"]):
        u_lead = printed_name_lead(u["brand"])
        for c in sorted(ca, key=mdall_key):
            c_lead = printed_name_lead(c["device"]["trade_name"])
            if u_lead and c_lead and u_lead[1] == c_lead[1]:
                leads.append({"usPrimaryDi": u["primaryDi"], "caLicenceDeviceKey": mdall_key(c),
                              "basis": "two-word-filed-name-overlap-only", "disposition": "held-no-shared-exact-product-key"})
    require(len(leads) == 2 and len({l["usPrimaryDi"] for l in leads}) == 2 and
            len({l["caLicenceDeviceKey"] for l in leads}) == 2, "bounded name-competition inputs changed")
    return {
        "schemaVersion": 1,
        "scope": "Previously reviewed source receipts only; no new original, catalogue or register retrieval.",
        "coverage": {
            "usExactDiPublicKeyPairs": len(us), "caExactLicenceDevicePairs": len(ca),
            "boundedCrossSourcePairsCompared": len(us) * len(ca), "nameOnlyLeadsHeld": len(leads),
            "otherPairsWithoutLink": len(us) * len(ca) - len(leads), "sharedProductKeysVerified": 0,
            "verifiedRefCrosswalks": 0, "usExplicitNullCatalogueFields": len(us),
            "unlinkedUsPairs": len(us), "unlinkedCaPairs": len(ca), "newRuntimeRows": 0,
        },
        "us": {
            "capturedOnUtc": valid_day(equipment["capturedOnUtc"]), "asFiledRole": "reported labeler",
            "records": [{"primaryDi": u["primaryDi"], "publicRecordKey": u["publicDeviceRecordKey"],
                         "devicePublicationDate": valid_day(u["devicePublishDate"]), "catalogueNumberAsFiled": None}
                        for u in sorted(us, key=lambda x: x["primaryDi"])],
        },
        "ca": {
            "capturedOnUtc": valid_day(canada["captureDateUtc"]), "asFiledRole": "company on parent licence",
            "mdallCompanyId": 131868,
            "records": [{"licenceDeviceKey": mdall_key(c), "deviceAddedDate": valid_day(c["device"]["first_licence_dt"]),
                         "deviceRemovalDateAsRecorded": valid_day(c["device"]["end_date"]),
                         "parentLicenceFirstIssueDate": valid_day(c["licence"]["first_licence_status_dt"])}
                        for c in sorted(ca, key=mdall_key)],
        },
        "ieSeparateContext": {
            "croNumber": "482053", "observedOnUtc": valid_day(ireland["retrievedOn"]),
            "crossRegisterEntityJoin": "not-verified-by-a-shared-authority-identifier",
        },
        "nameOnlyLeads": leads,
        "limits": "No company or group affiliation, site, current status, product or variant identity, regulatory authorization, or trade inferred. Not a full Tcoag portfolio or the held catalogue denominator.",
    }


if __name__ == "__main__":
    sources, docs = read_pinned()
    print(json.dumps({**project(sources), "reviewedSourcePins": docs}, indent=2, ensure_ascii=False))
