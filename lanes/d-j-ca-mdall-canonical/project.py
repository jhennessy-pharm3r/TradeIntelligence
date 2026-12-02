"""Promote only twelve previously replayed ordinary Health Canada MDALL tuples."""
import argparse
from hashlib import sha256
import json
from datetime import date
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SOURCES = (
    ("lanes/d-j-ca-mdall/receipt.json", "33ce9582bd88929c5b970c7aecd752bc3c1b37142939e888f2789bf31a21000e"),
    ("lanes/d-j-ca-mdall-other-equipment/receipt.json", "9a687e70139eae61b56b082dc9c8fa1926a5c42e247d2a88f76803dc4f740ee8"),
)
REVIEWED = {
    (14320,1007616): ("STA COMPACT MAX",103099),
    (14329,591477): ("STA COMPACT MAX",103099),
    (69138,812253): ("STA R MAX",103099),
    (97027,812253): ("STA R MAX",103099),
    (14320,546856): ("STA SYSTEM - STA COMPACT INSTRUMENT CLASS 2",103099),
    (14329,550269): ("STA COAGULATION SYSTEM - STA COMPACT INSTRUMENT CLASS 3",103099),
    (63771,240324): ("AMAX DESTINY PLUS COAGULATION ANALYZER",131868),
    (69138,217551): ("STA-R EVOLUTION SYSTEM - ANALYSER",103099),
    (72389,225745): ("STA-R EVOLUTION SYSTEM - INSTRUMENT",103099),
    (81122,540434): ("STA SATELLITE - ANALYZER",103099),
    (82155,531221): ("DESTINY MAX - INSTRUMENT",131868),
    (83441,543568): ("STA SATELLITE - ANALYZER",103099),
}
PUBLISHER = "Health Canada — Medical Devices Active Licence Listing"
LICENCE = "https://open.canada.ca/open-government-licence-canada"


def require(valid, message):
    if not valid:
        raise ValueError(message)


def check_day(value):
    if not isinstance(value,str):
        return False
    try:
        return date.fromisoformat(value).isoformat() == value
    except ValueError:
        return False


def project(early, later):
    first = early["projection"]
    parents = {l["original_licence_no"]:l for l in first["licences"]}
    companies = {c["company_id"]: c["company_name"] for c in later["companies"]}
    require(len(first["equipment"]) == 4 and len(later["equipment"]) == 8, "Unexpected source admission cohort")
    require(companies == {103099:"DIAGNOSTICA STAGO SAS",131868:"TCOAG IRELAND LIMITED"} and
            first["company"]["company_id"] == 103099 and
            first["company"]["company_name"] == companies[103099], "Filed company role mismatch")
    rows, sources = [], {}
    def scoped_witness(pin, captured, segment, key, locator):
        expected = f"https://health-products.canada.ca/api/medical-devices/{segment}/?id={key}&" + (
            "lang=en&type=json" if segment == "licence" else "type=json")
        require(pin["url"]==expected and re.fullmatch("[0-9a-f]{64}",pin["sha256"])
                and check_day(captured[:10]), "Invalid parent or company audit source")
        return dict(url=expected,sha256=pin["sha256"],retrievedAt=captured,locator=locator)

    def add(item, parent, source_id, pin, captured, locator, companion, parent_pin, company_pin):
        d = item["device"]
        l, i = d["original_licence_no"], d["device_id"]
        party = parent["company_id"]
        require((l,i) in REVIEWED and REVIEWED[(l,i)] == (d["trade_name"],party)
                and parent["original_licence_no"] == l, "Non-admitted tuple, label or filed company")
        require(all(check_day(v) for v in (d["first_licence_dt"],parent["first_licence_status_dt"],parent["last_refresh_dt"]))
                and all(v is None or check_day(v) for v in (d["end_date"],parent["end_date"])), "Incorrect date fields")
        require(re.fullmatch("[0-9a-f]{64}",pin["sha256"]) and check_day(captured[:10])
                and pin["url"].startswith("https://health-products.canada.ca/api/medical-devices/device/?"),
                "Invalid primary original source pin")
        witness=dict(id=source_id,title="MDALL captured "+("device name response" if source_id.startswith("mdall-ca-name") else "exact device response"),
                     publisher=PUBLISHER,url=pin["url"],retrievedAt=captured,sha256=pin["sha256"],
                     rights="link-only",accessMethod="original-bytes")
        require(source_id not in sources or witness==sources[source_id], "Conflicting exact source pin")
        sources[source_id]=witness
        rows.append(dict(licenceNumber=l,deviceId=i,deviceLabel=d["trade_name"],
            filedCompanyId=party,filedCompanyName=companies[party],
            deviceAdded=d["first_licence_dt"],deviceRemoved=d["end_date"],parentFirstIssue=parent["first_licence_status_dt"],
            parentEnd=parent["end_date"],parentRefresh=parent["last_refresh_dt"],
            sourceId=source_id,locator=locator,companion=companion,
            parentAudit=scoped_witness(parent_pin,parent_pin.get("capturedAtUtc",captured),
                "licence",l,"Exact parent licence response, root object"),
            companyAudit=scoped_witness(company_pin,company_pin.get("capturedAtUtc",captured),
                "company",party,"Exact company response, root object")))
    family_keys={"dn-sta-compact-max.json":"mdall-ca-name-sta-compact-max","dn-sta-r-max.json":"mdall-ca-name-sta-r-max"}
    for src in first["equipment"]:
        d,s = src["device"],src["searchLocator"]
        pin=early["sources"][s["source"]]
        add(src,parents[d["original_licence_no"]],family_keys[s["source"]],pin,pin["capturedAtUtc"],
            f"Device name response; zero-based result index {s['recordIndex']}","four-prior-records",
            early["sources"][f"licence-{d['original_licence_no']}.json"],early["sources"]["company.json"])
    for src in later["equipment"]:
        item=src["deviceSource"]
        parent_key=f"licence-{src['device']['original_licence_no']}"
        require(src["licenceSource"]=={"sourceKey":parent_key,"locator":"root licence object"},
                "Incorrect parent original locator")
        require(item == {"sourceKey":f"device-{src['device']['device_id']}","locator":"root device object"}
                and src["filedCompanyId"]==src["licence"]["company_id"],"Incorrect primary device or companion licence")
        pin=later["sourcePins"][item["sourceKey"]]
        add(src,src["licence"],"mdall-ca-"+item["sourceKey"],pin,later["captureDateUtc"],
            "Exact device-ID response, root object","eight-prior-records",
            later["sourcePins"][parent_key],later["sourcePins"][f"company-{src['filedCompanyId']}"])
    # Many-to-one across rows is intentional; neither shared names nor shared IDs collapse the pair.
    require(len({(r["licenceNumber"],r["deviceId"]) for r in rows})==12 and
            len({r["licenceNumber"] for r in rows})==9 and len(sources)==10,"Tuple/source grain drift")
    return {"schema":"ca-mdall-canonical-ordinary-1","licenceUrl":LICENCE,"sources":list(sources.values()),"rows":rows}


def run():
    arr=[]
    for file,want in SOURCES:
        content=(ROOT/file).read_bytes()
        require(sha256(content).hexdigest()==want,"Changed prior reviewed source receipt")
        arr.append(json.loads(content))
    return json.dumps(project(*arr),ensure_ascii=False,indent=2)+"\n"


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--write-review-candidate",action="store_true")
    args=p.parse_args()
    out=run()
    path=HERE/"admission.json"
    if args.write_review_candidate:
        path.write_text(out)
    else:
        require(path.read_text()==out,"Candidate scope differs from pinned review")
    print("12 exact MDALL licence–device pairs; 9 parent licences; 10 retained primary responses, zero new acquisitions")
