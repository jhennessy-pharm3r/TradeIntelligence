#!/usr/bin/env python3
"""Replay one Dutch buyer-filed organisation exhibit and bounded exact LEI searches."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
import re
from urllib.parse import urlencode
from xml.etree import ElementTree as ET

HERE = Path(__file__).resolve().parent
CANDIDATES = {"STAGO-014":"Synapse","STAGO-020":"Thrombinoscope B.V.",
              "STAGO-021":"Synapse Research Institute","STAGO-038":"Stago BNL B.V."}
CONTROL = "ASML HOLDING N.V."
TED_NOTICE = "516330-2026"
TED_URL = f"https://ted.europa.eu/en/notice/{TED_NOTICE}/xml"
KVK_DOCUMENTATION = "https://developers.kvk.nl/nl/documentation/open-dataset-basis-bedrijfsgegevens-api"
NS = {
    "cbc":"urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2",
    "cac":"urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2",
    "ext":"urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2",
    "efext":"http://data.europa.eu/p27/eforms-ubl-extensions/1",
    "efac":"http://data.europa.eu/p27/eforms-ubl-extension-aggregate-components/1",
    "efbc":"http://data.europa.eu/p27/eforms-ubl-extension-basic-components/1",
}


def need(ok,message):
    if not ok:
        raise ValueError(message)


def one(node,xpath):
    found = node.findall(xpath,NS)
    need(len(found)==1,"missing or duplicate XML locator "+xpath)
    return found[0]


def value(node,xpath):
    element = one(node,xpath)
    need(isinstance(element.text,str) and element.text.strip(),"missing XML text")
    return element.text.strip()


def parse_ted(raw):
    need(len(raw)<200000,"oversized TED XML")
    need(not re.search(rb"<!DOCTYPE|<!ENTITY",raw,re.I),"unexpected XML declarations")
    r=ET.fromstring(raw)
    need(r.tag=="{urn:oasis:names:specification:ubl:schema:xsd:ContractAwardNotice-2}ContractAwardNotice",
         "wrong TED XML schema")
    need(value(r,"cbc:CustomizationID")=="eforms-sdk-1.13" and value(r,"cbc:NoticeTypeCode")=="veat",
         "not the expected ex-ante notice type/version")
    ext=one(r,"ext:UBLExtensions/ext:UBLExtension/ext:ExtensionContent/efext:EformsExtension")
    pub=one(ext,"efac:Publication")
    need(value(pub,"efbc:NoticePublicationID")=="00"+TED_NOTICE,"wrong published notice number")
    orgs=one(ext,"efac:Organizations").findall("efac:Organization/efac:Company",NS)
    keyed={}
    for company in orgs:
        id_node=one(company,"cac:PartyIdentification/cbc:ID")
        orgid=(id_node.text or "").strip()
        need(id_node.get("schemeName")=="organization" and orgid not in keyed,"duplicate or noncompany organisation key")
        keyed[orgid]=company
    need(set(keyed)=={"ORG-0001","ORG-0002"},"expected the two exact company organisations")
    buyer=keyed["ORG-0001"]
    tenderer=keyed["ORG-0002"]
    name="cac:PartyName/cbc:Name"
    reg="cac:PartyLegalEntity/cbc:CompanyID"
    need(value(buyer,name)=="Leids Universitair Medisch Centrum (LUMC)" and value(buyer,reg)!="28057968",
         "buyer/control has changed")
    need(value(tenderer,name)==CANDIDATES["STAGO-038"],"wrong exact tenderer name")
    id_field=one(tenderer,reg)
    need(id_field.text=="28057968" and not id_field.attrib,"registration field or authority changed")
    need(value(tenderer,"cac:PostalAddress/cac:Country/cbc:IdentificationCode")=="NLD","wrong identity country field")
    need(value(ext,"efac:NoticeResult/efac:TenderingParty/efac:Tenderer/cbc:ID")=="ORG-0002",
         "wrong filed tenderer reference")
    return {"publicationNumber":TED_NOTICE,"noticeTypeAsFiled":"veat","noticeIssueDateAsFiled":value(r,"cbc:IssueDate"),
            "publicationDateAsFiled":value(pub,"efbc:PublicationDate"),"buyerAsFiled":value(buyer,name),
            "organisationLocator":"efac:Organizations / efac:Organization / efac:Company (ORG-0002)",
            "roleLocator":"efac:NoticeResult/efac:TenderingParty/efac:Tenderer/cbc:ID = ORG-0002",
            "registrationField":"BT-501 / cac:PartyLegalEntity/cbc:CompanyID","nameAsFiled":value(tenderer,name),
            "registrationIdentifierAsFiled":id_field.text,"identifierAuthorityAsFiled":None,"countryCodeAsFiled":"NLD",
            "scope":"Buyer-filed organisation identifier in a voluntary ex-ante transparency notice; no verified award or register join."}


def gleif_url(name):
    return "https://api.gleif.org/api/v1/lei-records?"+urlencode({
        "filter[entity.legalName]":name,"filter[entity.jurisdiction]":"NL","page[size]":10})


def parse_gleif(key,raw):
    need(len(raw)<250000,"oversized exact GLEIF response")
    payload=json.loads(raw)
    data=payload["data"]
    meta=payload["meta"]
    page=meta["pagination"]
    need(page["currentPage"]==page["lastPage"]==1 and page["perPage"]==10 and
         isinstance(data,list) and page["total"]==len(data),"pagination changed; cannot conclude bounded result")
    cutoff=meta["goldenCopy"]["publishDate"]
    need(re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z",cutoff),"missing publisher vintage")
    if key=="control":
        need(len(data)==1,"positive LEI query control missing or ambiguous")
        ent=data[0]["attributes"]["entity"]
        need(ent["legalName"]["name"].casefold()==CONTROL.casefold() and ent["jurisdiction"]=="NL" and
             ent["registeredAt"]["id"]=="RA000463","positive LEI query control changed")
    else:
        need(key in CANDIDATES and not data,"new nonempty GLEIF outcome needs independent review")
    return {"total":len(data),"goldenCopyPublishedAt":cutoff}


def pin(raw,url):
    return {"url":url,"bytes":len(raw),"sha256":sha256(raw).hexdigest()}


def replay(set_root):
    keys={**CANDIDATES,"control":CONTROL}
    g_dir=set_root/"gleif"
    t_dir=set_root/"ted"
    need({p.name for p in g_dir.glob("*.json")}=={f"{key}.json" for key in keys},"wrong exact GLEIF files")
    need({p.name for p in t_dir.glob("*.xml")}=={TED_NOTICE+".xml"},"wrong exact TED files")
    raw=(t_dir/(TED_NOTICE+".xml")).read_bytes()
    origins=[]
    for key,name in keys.items():
        res=(g_dir/f"{key}.json").read_bytes()
        origins.append({"key":key,"literalNameSelector":name,**parse_gleif(key,res),**pin(res,gleif_url(name))})
    return {"schemaVersion":1,"retrievedOnUtc":"2026-12-04",
            "frozenDiscovery":{"repository":"jhennessy-pharm3r/ImportDemo",
                "commit":"d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf","path":"data/stago/facility_registry.json",
                "sha256":"1683bf718570305bf22a6d6c8e56eeb71cc433b3db613312a723ee9227cde997","use":"discovery selectors only"},
            "ledgerDenominator":{"discoveryRows":4,"filedOrganisationWitnesses":1,"verifiedPrimaryRegistryJoins":0,
                                 "rowsWithoutFiledIdentityWitness":["STAGO-014","STAGO-020","STAGO-021"]},
            "tedAsFiled":{"discoveryKey":"STAGO-038","publisher":"Publications Office of the European Union (TED)",
                          "reuseTerms":"https://ted.europa.eu/en/legal-notice",
                          "schemaReference":"https://docs.ted.europa.eu/eforms/latest/schema/all-in-one.html",
                          **parse_ted(raw),"original":pin(raw,TED_URL)},
            "gleif":{"rights":"CC0 1.0","terms":"https://www.gleif.org/en/meta/lei-data-terms-of-use/","requests":origins},
            "kvkOpenDataset":{"documentation":KVK_DOCUMENTATION,
                "attemptedOnUtc":"2026-12-04T00:22:56Z","httpStatus":429,
                "disposition":"No original registry record; no retries or alternate route. No trade-register name or legal status verified."}}


if __name__=="__main__":
    p=ArgumentParser(description=__doc__)
    p.add_argument("root",type=Path)
    p.add_argument("--emit",action="store_true")
    args=p.parse_args()
    output=json.dumps(replay(args.root),ensure_ascii=False,indent=2)+"\n"
    if args.emit:
        print(output,end="")
    else:
        need(output==(HERE/"receipt.json").read_text(),"exact source bytes or outcome changed; rereview required")
        print("Verified one official TED notice and five bounded GLEIF originals")
