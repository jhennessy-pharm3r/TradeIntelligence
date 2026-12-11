"""Reconcile exact device identifiers without conflating U.S. and Canadian records."""
import hashlib
from html import unescape
import re
import json
from pathlib import Path
import sys

H=Path(__file__).resolve().parent
PINS=json.loads((H/"pins.json").read_text())
EXPECTED_US={"00666":("03607450006667","K922565","1992-12-07"),"00667":("03607450006674","K922040","1992-06-23")}
STAGO_LICENCES={14320,14329,72389,83441}
NOTICE_START="2018-07-18"

def same_keys(rows,expected):
    return [r for r in rows if r["device_identifier"]==expected]

def check_originals(root):
    out={}
    assert len(PINS)==31
    for k,p in PINS.items():
        ext=p.get("encoding","json")
        pair=[(root/f"{k}-{suffix}.{ext}").read_bytes() for suffix in ["a","b"]]
        original=pair[0]
        assert original==pair[1] and len(original)==p["bytes"] and hashlib.sha256(original).hexdigest()==p["sha256"],k
        out[k]=json.loads(original) if ext=="json" else original.decode("utf-8")
    return out

def scan(root):
    s=check_originals(root)
    us={}
    ca={}
    for ref,(di,k,dec) in EXPECTED_US.items():
        d=s[f"us-{ref}"]["gudid"]["device"]
        assert d["versionModelNumber"]==ref and d["catalogNumber"] is None and d["companyName"]=="DIAGNOSTICA STAGO"
        ids=d["identifiers"]["identifier"]
        assert [(x["deviceId"],x["deviceIdType"]) for x in ids]==[(di,"Primary")]
        assert d["premarketSubmissions"]["premarketSubmission"]==[{"submissionNumber":k,"supplementNumber":"000"}]
        assert d["publicVersionDate"][:10]=="2021-04-08" and d["devicePublishDate"][:10]=="2016-09-15"
        api=s[f"k-{ref}"]
        assert api["meta"]["results"]["total"]==1 and len(api["results"])==1
        f=api["results"][0]
        assert (f["k_number"],f["applicant"],f["decision_date"],f["decision_code"],f["product_code"])==(k,"American Bioproducts Co.",dec,"SESE","GJS")
        us[ref]={"dI":di,"brandAsFiled":d["brandName"],"versionModelAsFiled":ref,"catalogueAsFiled":None,
                 "labelerAsFiled":d["companyName"],"recordPublished":d["devicePublishDate"][:10],"publicVersionDate":d["publicVersionDate"][:10],
                 "historicalSubmission":{"kNumber":k,"originalApplicant":f["applicant"],"decisionDate":dec,"decisionCode":f["decision_code"],"nameAsFiled":f["device_name"]}}
        assert s[f"ca-di-{ref}"]==[]
        results=s[f"ca-{ref}"]; exact=same_keys(results,ref)
        expected_total,expected_exact,expected_stago = (71,6,5) if ref=="00666" else (73,9,9)
        assert (len(results),len(exact))==(expected_total,expected_exact)
        admitted=[]; excluded=[]
        for a in exact:
            n=a["original_licence_no"]; di_ca=a["device_id"]; lic=s[f"lc-{n}"]; dev=s[f"dev-{di_ca}"]
            assert lic["original_licence_no"]==n==dev["original_licence_no"] and dev["device_id"]==di_ca
            company=s[f'co-{lic["company_id"]}']["company_name"]
            if n not in STAGO_LICENCES:
                assert ref=="00666" and n==9897 and di_ca==403002 and company=="ETHICON INC."
                excluded.append({"reason":"exact_reference_collision_non_stago"})
                continue
            assert company=="DIAGNOSTICA STAGO SAS"
            admitted.append({"licence":n,"licenceName":lic["licence_name"],"device":di_ca,"deviceName":dev["trade_name"],
             "identifierFirstIssueDate":a["first_licence_dt"],"identifierEndDate":a["end_date"],
             "deviceFirstIssueDate":dev["first_licence_dt"],"deviceEndDate":dev["end_date"]})
        assert len(admitted)==expected_stago
        ca[ref]={"substringSearchRows":len(results),"exactReferenceRows":len(exact),"stagoRows":sorted(admitted,key=lambda x:(x["licence"],x["device"])),
                 "excludedExactReferenceRows":excluded,"searchedUsDiResponseRows":0}
    none={r:[x for x in d["stagoRows"] if x["identifierEndDate"] is None] for r,d in ca.items()}
    assert not none["00666"] and {x["licence"] for x in none["00667"]}==STAGO_LICENCES and len(none["00667"])==4
    for item in none["00667"]:
        di=item["device"]; reverse=s[f"rev-{di}"]
        for r in EXPECTED_US:
            by_ref=[x for x in ca[r]["stagoRows"] if x["device"]==di]
            seen=same_keys(reverse,r)
            assert len(seen)==len(by_ref)
            assert [m["end_date"] for m in seen]==[m["identifierEndDate"] for m in by_ref]
    neg=s["rev-403002"]
    assert len(same_keys(neg,"00666"))==1
    def heading_key(text):
        text=unescape(re.sub(r"<[^>]+>"," ",text)).upper()
        text=re.sub(r"^\s*[A-E]\.\s+","",text)
        return " ".join(re.findall(r"[A-Z0-9]+",text))
    raw=s["ca-notice"]
    assert "RA-67412" in raw and "(2018-07-18)" in raw and ">July 18, 2018<" in raw
    blocks=re.split(r"<h4(?:\s[^>]*)?>",raw,flags=re.I)
    headings=[]
    for block in blocks[1:]:
        title,tail=block.split("</h4>",1)
        model=re.search(r"<h5>Model or catalog number</h5>\s*<p>\s*(\d+)\s*</p>",tail,re.I)
        if model:
            assert model[1]=="00667"
            headings.append(" ".join(unescape(re.sub(r"<[^>]+>"," ",title)).split()))
    assert len(headings)==len(set(headings))==5
    exact_ca_names={heading_key(a["deviceName"]) for a in ca["00667"]["stagoRows"]}
    keys={heading_key(h) for h in headings}
    qualified=keys-exact_ca_names
    assert len(keys&exact_ca_names)==4 and qualified=={"STA SATELLITE NEOPLASTINE CL"}
    assert "STA SATELLITE NEOPLASTINE CI" in exact_ca_names
    # Use the later register's printed intervals, not a frozen 2018 export.
    interval={}
    for ref,group in ca.items():
        rows=[x for x in group["stagoRows"] if x["identifierFirstIssueDate"]<=NOTICE_START and
              (x["identifierEndDate"] is None or NOTICE_START<x["identifierEndDate"])]
        interval[ref]=[{"licence":x["licence"],"device":x["device"]} for x in rows]
    assert [(x["licence"],x["device"]) for x in interval["00666"]]==[(14320,546853),(83441,543575)]
    assert [(x["licence"],x["device"]) for x in interval["00667"]]==[(14320,546853),(14329,198748),(72389,225748),(83441,543575)]
    assert all(x["identifierFirstIssueDate"]>NOTICE_START for x in none["00667"])
    return {"noticeStartDateAsPrinted":NOTICE_START,"laterRegisterIdentifierIntervalsSpanningNoticeStart":interval,
            "captureDateUtc":"2026-12-11","us":us,"canada":ca,"reverseCheckedCanadianDeviceRows":4,"canadianNoticeLookup":"RA-67412",
            "comparedNoticeHeadingNames":sorted(headings),"exactNormalizedNoticeHeadings":4,"qualifiedNoticeHeading":{"noticeAsPrinted":"STA Satellite - Neoplastine CL","registryAsPrinted":"STA SATELLITE - NEOPLASTINE CI","sameReference":"00667","matchClass":"qualified_not_exact_name"},
            "boundary":{"differentRecordGrains":True,"noDirectUsDiInExactCanadianQuery":True,"currentLegalAuthorizationInferred":False,"noSeparateRecallOrShipmentCount":True}}

if __name__=="__main__":
    report=scan(Path(sys.argv[1]))
    if len(sys.argv)>2: assert report==json.loads(Path(sys.argv[2]).read_text())
    print(json.dumps(report,ensure_ascii=False,sort_keys=True,indent=2))
