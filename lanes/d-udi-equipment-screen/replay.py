"""Audit a pinned public UDI discovery inventory without publishing out-of-scope data.

Default replay takes retained original bytes. The explicit --current option performs
the exact public GETs in memory, then fails closed unless the recorded bytes match.
"""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urlencode
from urllib.request import Request, urlopen
import zipfile

HERE = Path(__file__).resolve().parent
COMMIT = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
COMPARATOR_PATH = "data/stago/udi/catalogue.json"
COMPARATOR_SHA = "b5452db01fd99db00983a2c53ffe9ac27e5d04d9ccfa1229e72232a523e69b0c"
CLASS_URL = "https://www.accessdata.fda.gov/premarket/ftparea/foiclass.zip"
CLASS_PUBLISHER = "U.S. Food and Drug Administration"
CLASS_SHA = "137f6aaae56c039c422a1a96e656d73d3b99f25b016d0bf4d52ce3d9d8a9729b"
API = "https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json"
PRIOR_VERIFIED = {12,13,26,27,28,29,30,31,32,33,34,99,100,108,109,111,112}
PRIOR_EXCLUDED = {36,110,117}
PRIOR_HOLD = {16,35}
CANDIDATE_CLASSES = {"GKP","KQJ","QFR"}
EXACT_INSTRUMENT = (25, "03607450582307", "9f0d0195-cd64-41d6-b391-425a3da26565", "ST art®", "58230", "DIAGNOSTICA STAGO")
CODE = re.compile(r"[A-Z]{3}")
DI = re.compile(r"[0-9]{14}")
KEY = re.compile(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
CONTEXT = re.compile(r"\banalysers?\b|\banalyzers?\b", re.IGNORECASE)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def read_discovery(upstream):
    raw = subprocess.check_output(["git", "-C", str(upstream), "show", f"{COMMIT}:{COMPARATOR_PATH}"])
    require(digest(raw) == COMPARATOR_SHA, "discovery bytes drifted")
    rows = json.loads(raw)["records"]
    pairs = [identity(row) for row in rows]
    require(len(rows) == len(set(pairs)) == len({di for di,_ in pairs}) == len({key for _,key in pairs}) == 162,
            "discovery keys do not reconcile")
    return rows


def identity(row):
    di, key = row["device_identifier"], row["public_device_record_key"]
    require(DI.fullmatch(di) and KEY.fullmatch(key), "invalid discovery selector")
    return di, key


def discovery_codes(row):
    codes = [x["productCode"] if isinstance(x, dict) else x for x in row["product_codes"]]
    require(len(codes) == len(set(codes)) and all(CODE.fullmatch(c) for c in codes), "invalid discovery code")
    return set(codes)


def classify_archive(raw):
    require(digest(raw) == CLASS_SHA, "classification archive bytes drifted")
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        members=archive.infolist()
        require(len(members)==1 and members[0].filename=="foiclass.txt", "changed classification member")
        meta=members[0]
        with io.TextIOWrapper(archive.open(meta), encoding="cp1252", errors="replace", newline="") as fh:
            rows={}
            for rec, cols in enumerate(csv.reader(fh,delimiter="|"),1):
                if len(cols)>4 and CODE.fullmatch(cols[2]):
                    require(cols[2] not in rows, "duplicate classification code")
                    rows[cols[2]]=(cols[3],rec)
    require(len(rows)==7106 and rows["GKP"] == ("Instrument, Coagulation, Automated",2546),
            "classification roster changed")
    return rows, {"publisher": CLASS_PUBLISHER, "url": CLASS_URL, "sha256": digest(raw),
                  "bytes": len(raw), "member":meta.filename,"member_bytes":meta.file_size,
                  "packaged_unzoned":list(meta.date_time), "code_count":len(rows),
                  "instrument_code":"GKP", "instrument_logical_record":2546}


def candidate_set(rows, class_index):
    remaining={n for n in range(1,163)}-(PRIOR_VERIFIED|PRIOR_EXCLUDED|PRIOR_HOLD)
    discovered=set()
    for n in remaining:
        row=rows[n-1]
        codes=discovery_codes(row)
        require(codes <= class_index.keys(), "one or more discovery codes are unavailable in official classification")
        contextual=any(CONTEXT.search(str(row.get(field) or ""))
                       for field in ("brand_name","version_model_number","device_description"))
        if codes & CANDIDATE_CLASSES or contextual or not codes:
            discovered.add(n)
    require(discovered=={25,54,93,94,95,96,97,98,101,102,103,104,116,143,144,145,151,152},
            "unexpected candidate inventory; re-review instead of auto-admission")
    return discovered|PRIOR_HOLD, remaining-discovered


def current(url):
    request=Request(url,headers={"User-Agent":"Pharm3r Public Data Evidence Audit/1.0"})
    with urlopen(request,timeout=22) as resp:
        require(resp.status==200 and resp.geturl()==url, "original returned unexpected status or destination")
        raw=resp.read(5_000_001)
    require(0<len(raw)<=5_000_000,"original size outside bounds")
    return raw


def selector_url(selector,value):
    return API+"?"+urlencode({selector:value})


def record(row,n,body_by_selector):
    di,key=identity(row)
    raw=body_by_selector["di"]
    require(raw==body_by_selector["record_key"], "public selectors disagreed on bytes")
    d=json.loads(raw)["gudid"]["device"]
    primary=[e for e in d["identifiers"]["identifier"] if e["deviceIdType"]=="Primary"]
    require(len(primary)==1 and primary[0]["deviceId"]==di and d["publicDeviceRecordKey"]==key,
            "primary DI or public record key differs")
    require(d["deviceRecordStatus"]=="Published","unexpected publication state")
    packet={"ordinal":n,"bytes_per_selector":len(raw),"sha256_per_selector":digest(raw),
            "di_http":200,"record_key_http":200}
    if d["deviceKit"] is True:
        packet["disposition"]="excluded_filed_as_kit"
        return packet,None
    if n!=25:
        require(n==35 and d["deviceDescription"] is None and d["deviceKit"] is False,
                "a non-kit outside the fixed approved scope needs review")
        packet["disposition"]="scope_unresolved"
        return packet,None
    actual=(n,di,key,d["brandName"],d["versionModelNumber"],d["companyName"])
    codes=[c["productCode"] for c in (d.get("productCodes") or {})["fdaProductCode"]]
    require(actual==EXACT_INSTRUMENT and primary[0]["deviceIdIssuingAgency"]=="GS1" and codes==["GKP"]
            and d["singleUse"] is False and d["deviceKit"] is False and d["deviceCombinationProduct"] is False
            and d["deviceHCTP"] is False and d["deviceDescription"] is None and d["catalogNumber"] is None,
            "ordinary equipment scope or exact administrative identity differs")
    require(d["devicePublishDate"]=="2016-09-15T00:00:00.000Z" and
            d["publicVersionDate"]=="2018-07-06T00:00:00.000Z" and d["publicVersionNumber"]==3,
            "public record dates/revision changed")
    packet["disposition"]="admitted_ordinary_instrument"
    return packet,{"discovery_ordinal":n,"primary_di":di,"public_record_key":key,"issuer":"GS1",
                   "filed_brand":d["brandName"],"filed_model":d["versionModelNumber"],"labeler_as_filed":d["companyName"],
                   "record_publication":"2016-09-15","public_version_on":"2018-07-06","public_version":3,
                   "fda_product_code":"GKP", "catalogue_ref":None,
                   "audit_url":"https://accessgudid.nlm.nih.gov/devices/"+di,
                   "di_original":selector_url("di",di),"record_key_original":selector_url("record_key",key)}


def build(rows, class_raw, read_packet):
    index, fda=classify_archive(class_raw)
    queried, unassessed=candidate_set(rows,index)
    with ThreadPoolExecutor(max_workers=4) as ex:
        verified=list(ex.map(lambda n:record(rows[n-1],n,read_packet(rows[n-1],n)),sorted(queried)))
    packets=[packet for packet,_ in verified]
    instrument=[accepted for _,accepted in verified if accepted]
    bin_counts=Counter(p["disposition"] for p in packets)
    require(bin_counts=={"excluded_filed_as_kit":18,"scope_unresolved":1,"admitted_ordinary_instrument":1},
            "disposition changed; refresh requires review")
    return {"schema":"tradeintelligence.udi-ordinary-equipment-screen.v1",
            "captured_on":"2026-12-02","publisher":"National Library of Medicine, AccessGUDID (FDA device data)",
            "terms":"https://accessgudid.nlm.nih.gov/terms",
            "discovery":{"commit":COMMIT,"path":COMPARATOR_PATH,"sha256":COMPARATOR_SHA,"pairs":len(rows)},
            "classification":fda,
            "population":{"previously_verified":len(PRIOR_VERIFIED),"newly_verified":len(instrument),
                          "scope_unresolved":bin_counts["scope_unresolved"],
                          "previously_excluded":len(PRIOR_EXCLUDED),"now_excluded_as_kits":bin_counts["excluded_filed_as_kit"],
                          "outside_or_excluded_total":len(PRIOR_EXCLUDED)+bin_counts["excluded_filed_as_kit"],
                          "unassessed_for_publication":len(unassessed),"exact_original_pairs_checked":len(queried),
                          "http_originals_checked":2*len(queried),"unavailable":0,"conflicting_exact_pairs":0},
            "selector_receipts":packets,"admitted":instrument}


def runtime_scope(rows, receipt):
    n,=receipt["admitted"]
    s,=(entry for entry in receipt["selector_receipts"] if entry["ordinal"]==n["discovery_ordinal"])
    x=receipt["population"]
    return {"previousExactPairs":[{"primaryDi":identity(rows[i-1])[0],"publicRecordKey":identity(rows[i-1])[1]}
            for i in sorted(PRIOR_VERIFIED)],
            "scope":{"admitted":x["previously_verified"]+x["newly_verified"],"scopeUnresolved":x["scope_unresolved"],
                "excluded":x["outside_or_excluded_total"],"unassessed":x["unassessed_for_publication"],
                "discoveryPairs":receipt["discovery"]["pairs"]},
            "newInstrument":{"primaryDi":n["primary_di"],"publicRecordKey":n["public_record_key"],"issuer":n["issuer"],
                "brand":n["filed_brand"],"model":n["filed_model"],"labeler":n["labeler_as_filed"],
                "publishedOn":n["record_publication"],"versionOn":n["public_version_on"],"version":n["public_version"],
                "publisher":receipt["publisher"],"sourceCode":n["fda_product_code"],"termsUrl":receipt["terms"],
                "retrievedOn":receipt["captured_on"],"diUrl":n["di_original"],"keyUrl":n["record_key_original"],
                "bytes":s["bytes_per_selector"],"sha256":s["sha256_per_selector"],
                "locator":"gudid.device; one identifiers.identifier with deviceIdType=Primary"}}


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--upstream",type=Path,required=True)
    source=cli.add_mutually_exclusive_group(required=True)
    source.add_argument("--originals",type=Path)
    source.add_argument("--current",action="store_true")
    cli.add_argument("--check",type=Path)
    cli.add_argument("--check-runtime",type=Path)
    args=cli.parse_args()
    rows=read_discovery(args.upstream)
    if args.current:
        require(args.check is not None,"current sources must be checked against a recorded receipt")
        class_raw=current(CLASS_URL)
        def read_packet(row,n):
            return {s:current(selector_url(s,v)) for s,v in zip(("di","record_key"),identity(row))}
    else:
        class_raw=(args.originals/"foiclass.zip").read_bytes()
        def read_packet(row,n):
            return {s:(args.originals/f"ordinal-{n:03d}-{s}.json").read_bytes() for s in ("di","record_key")}
    report=build(rows,class_raw,read_packet)
    if args.check:
        require(report==json.loads(args.check.read_text()),"exact public evidence receipt differs")
    if args.check_runtime:
        require(runtime_scope(rows,report)==json.loads(args.check_runtime.read_text()), "runtime projection differs")
    print(json.dumps(report,ensure_ascii=False,indent=2))


if __name__=="__main__":
    main()
