"""Replay one public Eurostat Comext statistical capture. No network code."""

import argparse
import csv
from hashlib import sha256
from html import unescape
import io
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET

BASE="https://ec.europa.eu/eurostat/api/comext/dissemination"
SDMX=BASE+"/sdmx/2.1"
STATS=BASE+"/statistics/1.0/data/DS-045409"
GUIDE="https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-getting-started/comext-database"
METHOD="https://ec.europa.eu/eurostat/cache/metadata/en/ext_go_detail_sims.htm"
TERMS="https://ec.europa.eu/eurostat/help/copyright-notice"
DATAFLOW="DS-045409"
TITLE="EU trade since 1988 by HS2-4-6 and CN8"
DATA_VERSION="1.0"
DSD_VERSION="6.7"
UPDATE="2026-11-13T11:00:00+0100"
CSV_UPDATE="13/11/26 11:00:00"
REPORTER="EU27_2020"
PARTNER="EXT_EU27_2020"
NEGATIVE="EU27_2020_EXTRA"
INDICATOR="VALUE_IN_EUROS"
PRODUCTS={"901811":"Electro-cardiographs","901812":"Ultrasonic scanning apparatus"}
YEARS=tuple(str(y) for y in range(2021,2026))
AXES=("freq","reporter","partner","product","flow","indicators","time")
EXPECTED_DIMENSIONS={
    "freq":("CXT_FREQ","1.0"),"reporter":("CXT_FREE_ISO","10.0"),"partner":("CXT_FREE_ISO","10.0"),
    "product":("CXT_NC","11.0"),"flow":("CXT_EU_FLUX","1.0"),"indicators":("CXT_INDICATORS","50.0"),
}
EXPECTED_NESTED_KEYS={"freq":["A"],"reporter":[REPORTER],"partner":[PARTNER],"product":list(PRODUCTS),
                      "flow":["1"],"indicators":[INDICATOR],"time":list(YEARS)}
REPORTER_LABEL="European Union - 27 countries (AT, BE, BG, CY, CZ, DE, DK, EE, ES, FI, FR, GR, HR, HU, IE, IT, LT, LU, LV, MT, NL, PL, PT, RO, SE, SI, SK)"
PARTNER_LABEL="Extra-EU27 (from 2020)"
CSV_COLUMNS=("DATAFLOW","LAST UPDATE","freq","reporter","partner","product","flow","indicators","TIME_PERIOD","OBS_VALUE")


def stats_url(partner):
    return STATS+f"?lang=en&freq=A&reporter={REPORTER}&partner={partner}&product=901811&product=901812&flow=1&indicators={INDICATOR}&sinceTimePeriod=2021&untilTimePeriod=2025"


def code_url(code,version):
    return SDMX+f"/codelist/ESTAT/{code}/{version}"


PINS={
    "exact-equipment.json":(stats_url(PARTNER),2185,"1410e5acef739f35f2c99e6edd429bdedbde850b027f50225583efc473390e8c"),
    "exact-equipment.csv":(SDMX+"/data/DS-045409/A.EU27_2020.EXT_EU27_2020.901811+901812.1.VALUE_IN_EUROS?startPeriod=2021&endPeriod=2025&format=SDMX-CSV",1141,"05ddfedf85f997f8b8cdae94061501d274c785b3c15f35766b93c02f0e69b7f1"),
    "equipment.json":(stats_url(NEGATIVE),2004,"c585e223806f953de4f5b75f85d76e35a69a73517d8769d13e16abc4d0846f30"),
    "structure.xml":(SDMX+"/dataflow/ESTAT/DS-045409?references=children",6909,"1b1526633c4b88b79d0582b83d7991b36d4be294c6fd8d4c9763fa7bc69a1b44"),
    "geo.xml":(code_url("CXT_FREE_ISO","10.0"),90680,"6a50e5f9b58eb37a7212ce7e887a1a0db4468689815d332a0929423b1cb374f3"),
    "flow.xml":(code_url("CXT_EU_FLUX","1.0"),1350,"d2f4a5a783bf69dcc75075d4df46233753215dd18681b4516cd6791cf3df6608"),
    "unit.xml":(code_url("CXT_INDICATORS","50.0"),12273,"9f6424d1e9f5a04d593245571a97102a37054483ed07553c80d2a95323465059"),
    "copyright.html":(TERMS,180055,"f1e406c254cad04f20f41556fa0441660eb25f60f6f23a068465ad87981f3ba1"),
    "methodology.html":(METHOD,325954,"17a6e0e2f4b8c03dbd3dd8d2acee7d7b4da2bd81e3b90de32faa3e3901636a29"),
}


def require(value,message):
    if not value:
        raise ValueError(message)


def read_pinned(directory,name):
    _,size,fingerprint=PINS[name]
    raw=(directory/name).read_bytes()
    require((len(raw),sha256(raw).hexdigest())==(size,fingerprint),f"{name}: unapproved bytes")
    return raw


def node_type(node):
    return str(node.tag).rsplit("}",1)[-1]


def children_named(node,key):
    return [child for child in node if node_type(child)==key]


def exactly_one(items,error):
    require(len(items)==1,error)
    return items[0]


def en_label(node):
    return exactly_one([n.text for n in children_named(node,"Name")
                        if n.get("{http://www.w3.org/XML/1998/namespace}lang")=="en"],"missing or duplicate English source label")


def check_structure(xml):
    root=ET.fromstring(xml)
    flow=exactly_one([n for n in root.iter() if node_type(n)=="Dataflow"],"wrong dataflow count")
    dsd=exactly_one([n for n in root.iter() if node_type(n)=="DataStructure"],"wrong data structure count")
    require(flow.get("agencyID")==dsd.get("agencyID")=="ESTAT" and flow.get("id")==dsd.get("id")==DATAFLOW
            and flow.get("version")==DATA_VERSION and dsd.get("version")==DSD_VERSION and en_label(flow)==TITLE,
            "wrong dataflow or structure version")
    dims=[n for n in dsd.iter() if node_type(n) in ("Dimension","TimeDimension")]
    require([(n.get("id"),n.get("position")) for n in dims]==
            list(zip((*AXES[:-1],"TIME_PERIOD"),map(str,range(1,8)),strict=True)),"wrong SDMX dimensions or order")
    for dim in dims[:-1]:
        refs=[(n.get("id"),n.get("version")) for n in dim.iter()
              if node_type(n)=="Ref" and n.get("class")=="Codelist" and n.get("agencyID")=="ESTAT"]
        require(refs==[EXPECTED_DIMENSIONS[dim.get("id")]],"wrong declared codelist")


def check_codelist(xml,code,version,labels):
    cl=exactly_one([n for n in ET.fromstring(xml).iter() if node_type(n)=="Codelist"],"wrong codelist count")
    require((cl.get("agencyID"),cl.get("id"),cl.get("version"))==("ESTAT",code,version),"wrong codelist provenance")
    for key,label in labels.items():
        matches=[en_label(n) for n in children_named(cl,"Code") if n.get("id")==key]
        require(matches==[label],"wrong or duplicate codelist member")


def json_axes(doc,negative=False):
    require(doc.get("class")=="dataset" and doc.get("version")=="2.0" and doc.get("source")=="ESTAT"
            and doc.get("label")==TITLE and doc.get("updated")==UPDATE,"unexpected JSON-stat identity/update")
    ext=doc.get("extension",{})
    require((ext.get("id"),ext.get("agencyId"),ext.get("version"))==(DATAFLOW,"ESTAT",DATA_VERSION)
            and ext.get("datastructure")=={"id":DATAFLOW,"agencyId":"ESTAT","version":DSD_VERSION},
            "unexpected JSON-stat dataflow/structure versions")
    require([n.get("date") for n in ext.get("annotation",[]) if n.get("type")=="UPDATE_DATA"]==[UPDATE],"ambiguous JSON data update date")
    keys={**EXPECTED_NESTED_KEYS,"partner":[] if negative else [PARTNER]}
    require(doc.get("id")==list(AXES) and doc.get("size")==[len(keys[k]) for k in AXES]
            and set(doc.get("dimension",{}))==set(AXES),"wrong JSON-stat cube dimensions")
    for k in AXES:
        cat=doc["dimension"][k]["category"]
        require(cat["index"]==dict(zip(keys[k],range(len(keys[k])),strict=True))
                and set(cat["label"])==set(keys[k]),"unexpected category order/axes")
    exact_labels={"freq":{"A":"Annual"},"reporter":{REPORTER:REPORTER_LABEL},
                  "partner":{} if negative else {PARTNER:PARTNER_LABEL},"product":PRODUCTS,
                  "flow":{"1":"IMPORT"},"indicators":{INDICATOR:INDICATOR},"time":dict(zip(YEARS,YEARS,strict=True))}
    require(all(doc["dimension"][k]["category"]["label"]==v for k,v in exact_labels.items()),"unexpected cube category label")


def from_json(doc):
    json_axes(doc)
    values=doc.get("value")
    require(isinstance(values,dict) and set(values)=={str(i) for i in range(10)}
            and not doc.get("status"),"incomplete or flagged JSON cells; never fill absent data with zero")
    rows={}
    for i,product in enumerate(PRODUCTS):
        for j,year in enumerate(YEARS):
            amount=values[str(i*len(YEARS)+j)]
            require(type(amount) is int and amount>=0,"wrong published EUR value")
            rows[(product,year)]=amount
    return rows


def from_csv(text):
    records=csv.DictReader(io.StringIO(text,newline=""))
    require(tuple(records.fieldnames or [])==CSV_COLUMNS,"wrong SDMX-CSV columns")
    rows={}
    for r in records:
        require(tuple(r[k] for k in CSV_COLUMNS[:5])==
                ("ESTAT:DS-045409(1.0)",CSV_UPDATE,"A",REPORTER,PARTNER)
                and r["flow"]=="1" and r["indicators"]==INDICATOR
                and r["product"] in PRODUCTS and r["TIME_PERIOD"] in YEARS and None not in r,
                "unexpected SDMX-CSV scope")
        key=(r["product"],r["TIME_PERIOD"])
        require(key not in rows and re.fullmatch(r"0|[1-9]\d*",r["OBS_VALUE"] or ""), "duplicate, absent or invalid SDMX-CSV value")
        rows[key]=int(r["OBS_VALUE"])
    require(len(rows)==10,"incomplete CSV cells; never fill absent data with zero")
    return rows


def check_unavailable(doc):
    json_axes(doc,negative=True)
    require(doc.get("value")=={} and not doc.get("status")
            and doc["extension"].get("positions-with-no-data",{}).get("partner")==[],
            "empty partner query is not to be silently treated as available or zero")


def visible(text):
    return " ".join(unescape(re.sub(r"<[^>]*>"," ",text)).split())


def replay(directory):
    files={name:read_pinned(directory,name) for name in PINS}
    check_structure(files["structure.xml"])
    check_codelist(files["geo.xml"],"CXT_FREE_ISO","10.0",{REPORTER:REPORTER_LABEL,PARTNER:PARTNER_LABEL,
                   NEGATIVE:"Extra-EU27 (= 'WORLD' - 'EU27_2020_INTRA')"})
    check_codelist(files["flow.xml"],"CXT_EU_FLUX","1.0",{"1":"IMPORT"})
    check_codelist(files["unit.xml"],"CXT_INDICATORS","50.0",{INDICATOR:INDICATOR})
    terms=visible(files["copyright.html"].decode())
    require("Reuse of statistical data" in terms and "provided the source is acknowledged" in terms,"source reuse wording changed")
    method=visible(files["methodology.html"].decode())
    require("CIF (Cost Insurance Freight) valuation for imports" in method and "in current prices" in method,"source method wording changed")
    j=from_json(json.loads(files["exact-equipment.json"]))
    c=from_csv(files["exact-equipment.csv"].decode())
    require(j==c,"JSON-stat and SDMX-CSV disagree")
    check_unavailable(json.loads(files["equipment.json"]))
    return {
        "schema":"tradeintelligence.eurostat-comext-equipment-context.v1",
        "capturedOnUtc":"2026-12-02",
        "dataset":{"publisher":"Eurostat","dataflow":DATAFLOW,"label":TITLE,"version":DATA_VERSION,
                   "structureVersion":DSD_VERSION,"dataUpdatedAsPrinted":UPDATE,"csvUpdateAsPrinted":CSV_UPDATE,
                   "officialApiGuideUrl":GUIDE},
        "scope":{"frequency":"Annual","reporterCode":REPORTER,"reporterLabel":REPORTER_LABEL,
                 "partnerCode":PARTNER,"partnerLabel":PARTNER_LABEL,"flowCode":"1","flowLabel":"Imports",
                 "classification":"HS 6-digit subheadings as published in the Comext product dimension",
                 "valueIndicator":INDICATOR,"valueUnit":"EUR, current prices",
                 "valuation":"Eurostat goods import statistical value at the reporting border (CIF basis)",
                 "years":[int(year) for year in YEARS]},
        "provenance":[{"file":name,"originalUrl":url,"bytes":size,"sha256":digest}
                      for name,(url,size,digest) in PINS.items()],
        "reuse":{"publisher":"Eurostat","termsUrl":TERMS,"terms":"Published statistical data with source attribution.",
                 "methodologyUrl":METHOD,"rawMaterialRedistributed":False},
        "observations":[{"productCode":p,"productLabel":PRODUCTS[p],"statisticalYear":int(y),"valueEuros":j[(p,y)]}
                         for p,y in ((p,y) for p in PRODUCTS for y in YEARS)],
        "control":{"excludedPartnerCode":NEGATIVE,"reportedHttpStatus":200,"availablePartnerAxisSize":0,
                   "returnedValues":0,"materializedZeroValues":0,"scope":"No observations returned for that exact query; do not equate to zero or substitute this code."},
        "counts":{"includedProducts":2,"includedYears":5,"matchedObservations":10,"missingSelectedObservations":0},
        "limits":["Two equipment subheadings only, not a total for medical devices or all instruments.",
                  "One revised dataset snapshot, not separate earliest issues for each year or a current estimate.",
                  "No comparison to the U.S. FT900 category or adjustment of currency, prices or geography.",
                  "No company, SKU, HTS classification or duty, origin-country, physical shipment, routing or relationship inference."],
    }


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("originals",type=Path)
    p.add_argument("--check",type=Path)
    args=p.parse_args()
    result=(json.dumps(replay(args.originals),ensure_ascii=False,indent=2)+"\n").encode()
    if args.check:
        require(args.check.read_bytes()==result,"checked receipt differs from original replay")
        print("Eurostat Comext: 10 exact dual-format cells and separately unavailable partner control")
    else:
        print(result.decode(),end="")


if __name__=="__main__":
    main()
