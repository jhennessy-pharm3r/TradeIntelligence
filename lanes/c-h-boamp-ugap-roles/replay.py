"""Offline, administrative-only projection of BOAMP notice 25-141260."""
import argparse
from hashlib import sha256
from html.parser import HTMLParser
import io
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urlencode
from xml.etree import ElementTree as ET

HERE = Path(__file__).resolve().parent
API = "https://boamp-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/boamp/records"
REG = "https://recherche-entreprises.api.gouv.fr/search"
NOTICE = "25-141260"
NOTICE_ID = "f7067aa6-96eb-46ab-b48a-8875925d2509"
BUYER = "Union des Groupements d'Achats Publics"
COMPOSITE = "Titulaire : DIAGNOSTICA STAGO - Co-traitance : STAGO BIOCARE"
ROLE_NAMES = ("DIAGNOSTICA STAGO", "STAGO BIOCARE")
REGISTRIES = {
    "registry-ugap": ("776056467", "776056467", BUYER.upper()),
    "registry-holder": ("305151409", "305151409", ROLE_NAMES[0]),
    "registry-biocare": (ROLE_NAMES[1], "841025711", ROLE_NAMES[1]),
}
FILES = {
    "award.pdf": "https://www.boamp.fr/telechargements/FILES/PDF/2025/12/25-141260.pdf",
    "award.json": API+"?"+urlencode({"where":f'idweb="{NOTICE}"',"limit":2}),
    "award.xml": "https://echanges.dila.gouv.fr/OPENDATA/BOAMP/FluxHistorique/Boamp_v240/2025/12/24/25-141260.xml",
    **{key+".json":REG+"?"+urlencode({"q":settings[0],"per_page":5,"minimal":"true"}) for key,settings in REGISTRIES.items()},
    "stago-brands.html":"https://www.stago.com/stago-group/stago-group-brands-presentation/",
    "stago-key.html":"https://www.stago.com/fr/chiffres-cles/",
}
BOAMP_TERMS = "https://www.data.gouv.fr/dataservices/api-bulletin-officiel-des-annonces-des-marches-publics-boamp"
BOAMP_DATASET = "https://www.data.gouv.fr/datasets/boamp"
REGISTRY_TERMS = "https://www.data.gouv.fr/dataservices/api-recherche-dentreprises"
CAPTURE_DATE = "2026-12-02"


def require(condition, note):
    if not condition:
        raise ValueError(note)


def one(rows, predicate, context):
    found = [r for r in rows if predicate(r)]
    require(len(found) == 1, "Missing or ambiguous exact " + context)
    return found[0]


def text(value):
    return value.get("#text",value) if isinstance(value,dict) else value


def ref(node, *fields):
    for field in fields:
        node = node[field]
    return text(node)


def xml_fields(raw):
    require(b"<jo:ann" in raw[:1024] and b"<!DOCTYPE" not in raw.split(b"<jo:ann",1)[0].upper(), "Unexpected XML document type")
    namespaces = {value:key for _,(key,value) in ET.iterparse(io.BytesIO(raw),events=("start-ns",))}
    def name(qname):
        if qname.startswith("{"):
            uri,local = qname[1:].split("}",1)
            return namespaces[uri]+":"+local
        return qname
    def convert(node):
        d = {"@"+name(k):v for k,v in node.attrib.items()}
        value = (node.text or "").strip()
        if value and not len(node):
            if not d:
                return value
            d["#text"] = value
        seen = set()
        for child in node:
            k,v = name(child.tag),convert(child)
            if k not in d:
                d[k] = v
            elif k in seen:
                d[k].append(v)
            else:
                d[k] = [d[k],v]
                seen.add(k)
        return d
    root = ET.fromstring(raw)
    return convert(root.find("./DONNEES/EFORMS/ContractAwardNotice")), convert(root.find("./GESTION"))


def award_fields(doc, index):
    require(ref(doc,"cbc:ID")==NOTICE_ID and doc["cbc:VersionID"]=="01" and
            doc["cbc:IssueDate"]=="2025-12-22+01:00" and
            index["REFERENCE"]["IDWEB"]==NOTICE and index["INDEXATION"]["DATE_PUBLICATION"]=="2025-12-24",
            "Notice ID/version or issue/publication date changed")
    extensions = ref(doc,"ext:UBLExtensions","ext:UBLExtension","ext:ExtensionContent","efext:EformsExtension")
    result = extensions["efac:NoticeResult"]
    chain = ("efac:LotResult","efac:LotTender","efac:SettledContract","efac:TenderingParty")
    require(all(len(result[key])==12 for key in chain),"DILA result cohort size changed")
    lot = one(result[chain[0]],lambda a:ref(a,"efac:TenderLot","cbc:ID")=="LOT-0053","lot result")
    require((ref(lot,"cbc:ID"),ref(lot,"efac:LotTender","cbc:ID"),ref(lot,"efac:SettledContract","cbc:ID"))==
            ("RES-0012","TEN-0012","CON-0012"),"Changed lot/tender/contract join")
    tender = one(result[chain[1]],lambda a:ref(a,"cbc:ID")=="TEN-0012","tender")
    require((ref(tender,"efac:TenderLot","cbc:ID"),ref(tender,"efac:TenderingParty","cbc:ID"))==
            ("LOT-0053","TPA-0012"),"Changed tender/role join")
    party = one(result[chain[3]],lambda a:ref(a,"cbc:ID")=="TPA-0012","tendering party")
    require(ref(party,"efac:Tenderer","cbc:ID")=="ORG-0017","Changed composite organization join")
    contract = one(result[chain[2]],lambda a:ref(a,"efac:ContractReference","cbc:ID")=="417384","contract")
    adjacent = one(result[chain[2]],lambda a:ref(a,"efac:ContractReference","cbc:ID")=="417383","neighbor control")
    require((ref(contract,"cbc:ID"),ref(contract,"efac:LotTender","cbc:ID"),contract["cbc:IssueDate"])==
            ("CON-0012","TEN-0012","2025-10-27+01:00"),"Changed exact contract/date")
    require((ref(adjacent,"cbc:ID"),ref(adjacent,"efac:LotTender","cbc:ID"),adjacent["cbc:IssueDate"])==
            ("CON-0011","TEN-0011","2025-11-14+01:00"),"Changed adjacent date control")
    require(ref(doc,"cac:ContractingParty","cac:Party","cac:PartyIdentification","cbc:ID")=="ORG-0002","Changed buyer join")
    organizations = extensions["efac:Organizations"]["efac:Organization"]
    def participant(org_id, displayed_name, number):
        found = one(organizations,lambda a:ref(a,"efac:Company","cac:PartyIdentification","cbc:ID")==org_id,"organization")
        company=found["efac:Company"]
        require(ref(company,"cac:PartyName","cbc:Name")==displayed_name and
                ref(company,"cac:PartyLegalEntity","cbc:CompanyID")==number,"Changed recorded name/identifier")
        return number
    buyer_id=participant("ORG-0002",BUYER,"84051")
    composite_id=participant("ORG-0017",COMPOSITE,"1532037-1-53-1")
    return {
        "notice":NOTICE, "eforms_notice_id":NOTICE_ID, "version":"01",
        "notice_issue_date":"2025-12-22", "dila_publication_index_date":"2025-12-24",
        "lot":"LOT-0053", "result":"RES-0012", "tender":"TEN-0012", "contract_code":"CON-0012",
        "contract_reference":"417384", "agreement_signature_date":"2025-10-27",
        "buyer":{"name_as_published":BUYER,"role":"buyer","organization_ref":"ORG-0002","notice_registration_field":buyer_id},
        "composite":{"role_field_as_published":COMPOSITE,"organization_ref":"ORG-0017",
                     "notice_registration_field":composite_id,"tendering_party_ref":"TPA-0012"},
        "attributed_roles":[{"organization_name":ROLE_NAMES[0],"role":"contract holder"},
                             {"organization_name":ROLE_NAMES[1],"role":"co-contractor"}],
        "negative_control":{"excluded_contract":"417383","displayed_signature_date":"2025-11-14","physical_pdf_reference_page":28,"physical_pdf_date_page":29},
    }


def contract_blocks(pages):
    joined="\f".join(pages)
    matches=list(re.finditer(r"Identifiant du marché\s*:\s*(\d{6})\b",joined))
    require(len({m[1] for m in matches})==len(matches),"Ambiguous physical PDF contract identifiers")
    return {m[1]:joined[m.end():matches[i+1].start() if i+1<len(matches) else len(joined)]
            for i,m in enumerate(matches)}


def pdf_check(path):
    data = subprocess.check_output(["pdftotext","-layout",str(path),"-"],text=True).split("\f")
    require(len(data)==39 and not data[-1].strip(),"Unexpected PDF physical page count")
    pages = {i:data[i-1] for i in (1,2,28,29,30,37,38)}
    blocks=contract_blocks([pages[i] for i in (28,29,30)])
    prior=re.findall(r"Date de conclusion du marché\s*:\s*(\S+)",blocks["417383"])
    exact=re.findall(r"Date de conclusion du marché\s*:\s*(\S+)",blocks["417384"])
    require(prior==["14/11/2025"] and exact==["27/10/2025"],"Physical PDF signature dates failed to align")
    require("417383" in pages[28] and "417384" in pages[29] and "27/10/2025" in pages[30]
            and "TEN-0012" in pages[29] and "LOT-0053" in pages[29],"Changed physical PDF audit locations")
    require(BUYER in pages[1] and BUYER in pages[30] and "84051" in pages[30],"Changed separate buyer")
    require(COMPOSITE in pages[29] and COMPOSITE in pages[37] and
            all(s in pages[37] for s in ("ORG-0017","1532037-1-53-1","22/12/2025")),
            "Changed composite organization or send date")
    require(re.search(r"date de signature de l.acte d.engagement"," ".join(pages[2].split()),re.I),"Missing publisher definition of signature date")
    return {"buyer_identity_pages":[1,30],"contract_role_reference_page":29,
            "agreement_signature_page":30,"organization_and_notice_send_page":37,"signature_date_definition_page":2}


class PublicText(HTMLParser):
    def __init__(self, raw):
        super().__init__()
        self.parts=[]
        self.feed(raw.decode("utf-8"))
    def handle_data(self, value):
        self.parts.append(value)
    def compact(self):
        return " ".join(" ".join(self.parts).split())


def project(directory, pins):
    rows={}
    for key, url in FILES.items():
        stem, ext=key.rsplit(".",1)
        a=directory/(stem+"-a."+ext)
        raw=a.read_bytes()
        require(pins[key]["sha256"]==sha256(raw).hexdigest() and pins[key]["bytes"]==len(raw),"Original bytes changed: "+key)
        require(pins[key]["url"]==url,"Source locator changed")
        if ext!="xml":
            require((directory/(stem+"-b."+ext)).read_bytes()==raw,"Repeat capture differs: "+key)
        rows[key]=raw
    api=json.loads(rows["award.json"])
    require(api["total_count"]==len(api["results"])==1,"Exact DILA selector changed")
    source=api["results"][0]
    require((source["idweb"],source["id"],source["dateparution"],source["nomacheteur"])==
            (NOTICE,"25_141260","2025-12-24",BUYER),"DILA top-level projection changed")
    fields=award_fields(json.loads(source["donnees"])["EFORMS"]["ContractAwardNotice"],json.loads(source["gestion"]))
    require(fields==award_fields(*xml_fields(rows["award.xml"])),"DILA original XML and structured API disagree")
    registry=[]
    for key,(_,identifier,name) in REGISTRIES.items():
        r=json.loads(rows[key+".json"])
        require(r["total_results"]==len(r["results"])==1,"Registry selector became ambiguous")
        entry=r["results"][0]
        require((entry["siren"],entry["nom_raison_sociale"])==(identifier,name),"Changed independent legal-name control")
        row={"source":key+".json","siren":identifier,"registry_legal_name":name}
        if key=="registry-biocare":
            require(entry["date_creation"]=="2018-06-29","Changed separately reported legal creation date")
            row["reported_legal_creation_date"]=entry["date_creation"]
        registry.append(row)
    require("Stago BioCare is the subsidiary of the Stago Group" in PublicText(rows["stago-brands.html"]).compact(),
            "Missing first-party group self-description")
    require(re.search(r"2018\s*:\s*Création de Stago Biocare\.",PublicText(rows["stago-key.html"]).compact(),re.I),
            "Missing separately reported creation year")
    return {
        "schema":"tradeintelligence.boamp-ugap-administrative-roles.v1",
        "scope":"Source-only notice observations about legal organizations and participation roles.",
        "retrieved_utc":CAPTURE_DATE,
        "publishers":{"notice":"Direction de l’information légale et administrative (DILA) / BOAMP",
                      "registry":"Direction interministérielle du numérique / API Recherche d’Entreprises",
                      "first_party":"Stago Group"},
        "rights":{"dila":"Licence Ouverte 2.0; administrative factual extraction only",
                  "dila_api_terms":BOAMP_TERMS,"dila_bulk_terms":BOAMP_DATASET,
                  "registry_terms":REGISTRY_TERMS,"first_party":"Link-only factual corporate self-report"},
        "counts":{"dila_notice_rows":1,"notice_settled_contracts_screened":12,"admitted_contract_role_chains":1,
                  "other_contract_chains_excluded":11,"registry_name_controls":3,"first_party_reports":2,
                  "successful_original_captures":15,"unavailable_archive_xml_repeats":1},
        "award":fields,"pdf_audit_locator":pdf_check(directory/"award-a.pdf"),
        "separate_registry_identity_context":registry,
        "separate_first_party_context":[
            {"source":"stago-brands.html","report":"Stago describes BioCare as a group subsidiary","observation":"undated company self-report observed at capture"},
            {"source":"stago-key.html","report":"Stago reports that BioCare was created in 2018","reported_year":2018,"date_grain":"year"},
        ],
        "limits":[
            "The notice labels one composite tendering organization. Its published number and internal identifiers are not independent national legal identifiers.",
            "Separate enterprise directory entries corroborate legal names only; no SIREN is inserted into the notice composite or represented as an independent award recipient.",
            "First-party statements and registry creation are separate from signature; they do not establish ownership or affiliation as of the agreement date.",
            "No order, delivery, shipment, product linkage, operating site, current status, or verified external partnership follows."
        ],
        "sources":pins,
    }


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--originals",type=Path,required=True)
    p.add_argument("--write",action="store_true",help="Generate the bounded review receipt")
    args=p.parse_args()
    source=json.loads((HERE/"source-pins.json").read_text())
    receipt=(json.dumps(project(args.originals,source),ensure_ascii=False,indent=2)+"\n").encode()
    output=HERE/"receipt.json"
    if args.write:
        output.write_bytes(receipt)
    else:
        require(output.read_bytes()==receipt,"Projected receipt differs from checked content")
    print(f"{len(receipt)} bytes SHA-256 {sha256(receipt).hexdigest()}")
