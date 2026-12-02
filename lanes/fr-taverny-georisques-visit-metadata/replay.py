"""Replay only the Taverny Géorisques establishment identifiers and two visit dates."""

import argparse
from hashlib import sha256
from html import unescape
import json
from pathlib import Path
import re
import subprocess

BASE="https://www.georisques.gouv.fr"
DETAIL_URL=BASE+"/risques/installations/donnees/details/0006510732"
CGU_URL=BASE+"/cgu"
LEGAL_URL=BASE+"/mentions-legales"
MUNICIPAL_URL="https://www.ville-taverny.fr/sites/default/files/ARR2024-080_0.pdf"
DISTRICT_URL="https://valparisis.fr/sites/valparisis/files/document/annexe6b-d_2024_143-listes-zae.pdf"
ANN_URL="https://annuaire-entreprises.data.gouv.fr/etablissement/30515140900144"
LICENCE_URL="https://www.data.gouv.fr/pages/legal/licences/etalab-2-0"
NAME="DIAGNOSTICA STAGO"
IDENTITY="0006510732"
SIRET="30515140900078"
OTHER="30515140900144"
VISITS=("2024-03-29","2025-03-25")
SOURCE_PINS={
    "detail.html":(DETAIL_URL,46688,"e480369bd662df30bcb20f9b83ad77c277237d28a54dd3418762dde0839e2a8f",2),
    "cgu.html":(CGU_URL,57679,"1b07573198b7318e72ac24917b748c3ce222243aa5c8939cfe5164b603bb1e13",1),
    "terms.html":(LEGAL_URL,55044,"2b8dc3366526acf8c9e021ae2ca17498ad0a275186e35ccbe90b23aefa38ca79",2),
    "municipal.pdf":(MUNICIPAL_URL,2612866,"0a77a28c0e3f3ac9344761547a4c5b1f9d11c1770e842fd4ba938b8e682f5d2e",2),
    "district.pdf":(DISTRICT_URL,7676575,"402f419140182987f0a60246fc7188111a51737f514a9f1ac8dfea24c1d151cf",2),
}
INDEPENDENT_PINS={
    "detail.html":(DETAIL_URL,46688,"d9f8f87ed7469983fffcec20b296c173a036c472765cf7de28f04a7e62e2b722",1),
    "terms.html":(LEGAL_URL,55044,"8d12b3120777e4b1cc96ecfd147dbb4222eb8e78ecadd3b29560d1ff3087b568",1),
    "municipal.pdf":(*SOURCE_PINS["municipal.pdf"][:3],1),
    "district.pdf":(*SOURCE_PINS["district.pdf"][:3],1),
}
INDEPENDENT_HTML_TIMES={
    "detail.html":("2026-12-02T15:33:10.553Z","2026-12-02T15:33:08Z"),
    "terms.html":("2026-12-02T15:33:12.685Z","2026-12-02T15:19:12Z"),
}
CAPTURE_PINS={"author":SOURCE_PINS,"independent":INDEPENDENT_PINS}
ROOT=Path(__file__).resolve().parents[2]
SIRENE_PATH="lanes/c-b-i-fr-sirene/receipt.json"
SIRENE_SHA="0811c29d9980fb21f21714ed8b5bae73cc421e8943418dea9e497f72fa57a3f3"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def norm(value):
    return " ".join(value.split())


def visible(markup):
    return norm(unescape(re.sub(r"<[^>]*>", " ", markup)))


def exact_bytes(directory, name, capture):
    _, size, fingerprint, _=CAPTURE_PINS[capture][name]
    raw=(directory/name).read_bytes()
    require(len(raw)==size and sha256(raw).hexdigest()==fingerprint, f"{capture} {name}: unapproved size or byte digest")
    return raw


def parse_detail(html):
    keys={"Numéro d'établissement :":IDENTITY,"SIRET :":SIRET}
    terms=re.findall(r"<dt\b[^>]*>(.*?)</dt>\s*<dd\b[^>]*>(.*?)</dd>",html,re.S)
    for expected_key, expected_value in keys.items():
        values=[visible(v) for k,v in terms if visible(k).replace("’","'")==expected_key]
        require(values==[expected_value],f"missing, ambiguous or changed exact {expected_key}")
    headings=[visible(re.sub(r"<sup\b[^>]*>.*?</sup>", "", h, flags=re.S))
              for h in re.findall(r"<h2\b[^>]*>(.*?)</h2>",html,re.S)]
    require(headings.count(NAME)==1 and re.search(r"\bTAVERNY\b",visible(html),re.I), "unexpected establishment name/municipality")
    relevant=[]
    for table in re.findall(r"<table\b[^>]*>(.*?)</table>",html,re.S):
        caption=re.findall(r"<caption\b[^>]*>(.*?)</caption>",table,re.S)
        if list(map(visible,caption))==[f"Installations classées - {NAME} - Inspections"]:
            relevant.append(table)
    require(len(relevant)==1,"missing or ambiguous inspection table")
    table=relevant[0]
    headings=[visible(x) for x in re.findall(r"<th\b[^>]*>(.*?)</th>",table,re.S)]
    require(headings==["Date inspection","Rapport"],"wrong inspection table columns")
    visits=[]
    for row in re.findall(r"<tr\b[^>]*>(.*?)</tr>",table,re.S):
        columns=re.findall(r"<td\b[^>]*>(.*?)</td>",row,re.S)
        if not columns:
            continue
        require(len(columns)==2 and "<a " in columns[1],"wrong inspection row shape")
        visits.append(visible(columns[0]))
        # Never extract a link target, document title, issuance date or body.
    require(sorted(visits)==list(VISITS),"wrong, missing or duplicate visit date")
    return visits


def check_cgu(cgu):
    source=visible(cgu)
    require("Propriété intellectuelle" in source and
            "les données publiques délivrées par le Service le sont sous Licence Ouverte V 2.0" in source and
            "mentionner la paternité et la date de dernière mise à jour" in source, "public data reuse term changed")

def check_legal_notice(legal):
    require("Géorisques applique cette licence" in visible(legal), "legal attribution reference changed")


def municipal_text_page(path):
    image=subprocess.run(
        ["pdftoppm","-f","2","-l","2","-singlefile","-r","200","-png",str(path)],
        check=True,capture_output=True,
    ).stdout
    return subprocess.run(["tesseract","stdin","stdout","-l","eng","--psm","6"],
                          input=image,capture_output=True,check=True).stdout.decode()


def parse_municipal(text):
    lines=[norm(line) for line in text.upper().splitlines()]
    siret=[m.group(1).replace(" ","") for line in lines
           for m in re.finditer(r"\bSIRET\b[^0-9]*([0-9]{3} [0-9]{3} [0-9]{3} [0-9]{5})(?![0-9])",line)]
    require(siret==[SIRET] and any(NAME in line for line in lines) and
            any("TAVERNY" in line and "CONSTANTIN PECQUEUR" in line for line in lines),
            "scanned municipal page 2 did not confirm exact administrative name and SIRET")
    return True


def district_text_page(path):
    return subprocess.run(["pdftotext","-f","89","-l","89","-layout",str(path),"-"],
                          check=True,capture_output=True).stdout.decode()


def parse_district(text):
    lines=[l.upper().strip() for l in text.splitlines()]
    headers=[l for l in lines if norm(l).startswith("SIRET RAISON SOCIALE ")]
    require(len(headers)==1 and "LIBELLÉ DE VOIE" in headers[0], "wrong district table header")
    exact={key:[re.split(r" {2,}", l) for l in lines if l.startswith(key+" ")] for key in [SIRET,OTHER]}
    require(all(len(rows)==1 and len(rows[0])>=3 and rows[0][:2]==[key,NAME] and rows[0][2]
                for key,rows in exact.items()),"wrong, missing or repeated district key or street")
    require(exact[SIRET][0][2]!=exact[OTHER][0][2],"distinct district street labels no longer agree")
    return True


def sirene_negative(path):
    raw=path.read_bytes()
    require(sha256(raw).hexdigest()==SIRENE_SHA,"pinned Sirene scope changed")
    rows=json.loads(raw)["establishments"]
    control=[r for r in rows if r["siret"]==OTHER]
    require(len(control)==1 and control[0]["registryMunicipalityLabel"].casefold()=="taverny"
            and not any(r["siret"]==SIRET for r in rows), "same-name negative scope changed")
    return True


def capture_provenance(capture):
    rows=[]
    for name,(url,size,digest,count) in CAPTURE_PINS[capture].items():
        row={"file":name,"originalUrl":url,"bytes":size,"sha256":digest,"matchingOrdinaryCaptures":count}
        if capture=="independent" and name in INDEPENDENT_HTML_TIMES:
            completed,http_date=INDEPENDENT_HTML_TIMES[name]
            row.update({"captureCompletedAtUtc":completed,"httpResponseDateUtc":http_date})
        rows.append(row)
    return rows


def replay(directory, previous_scope, capture="author"):
    require(capture in CAPTURE_PINS,"unsupported capture profile")
    require(capture!="independent" or not (directory/"cgu.html").exists(),
            "independent capture does not admit CGU bytes")
    originals={name:exact_bytes(directory,name,capture) for name in CAPTURE_PINS[capture]}
    visits=parse_detail(originals["detail.html"].decode())
    check_legal_notice(originals["terms.html"].decode())
    if capture=="author":
        check_cgu(originals["cgu.html"].decode())
    parse_municipal(municipal_text_page(directory/"municipal.pdf"))
    parse_district(district_text_page(directory/"district.pdf"))
    sirene_negative(previous_scope)
    point={
        "firmAsDisplayed":NAME,"municipality":"Taverny","jurisdiction":"FR",
        "georisquesEstablishmentNumber":IDENTITY,"siretAsDisplayed":SIRET,
        "establishmentLocator":"Numéro d'établissement; SIRET",
        "visitLocator":"Inspections table, Date inspection column",
        "visitsAsListed":[{"visitDate":v,"dateKind":"inspection visit as displayed"} for v in visits],
        "reportIssueDate":None,"reportPublicationDate":None,"publisherRecordUpdateDate":None,
    }
    return {
        "schema":"tradeintelligence.fr-taverny-georisques-visit-metadata.v2",
        "retrievedOnUtc":"2026-12-02",
        "metadata":point,
        "captureSets":{
            "author":{"verifiedBytes":capture_provenance("author"),"cgu":"Verified original bytes"},
            "independent":{"verifiedBytes":capture_provenance("independent"),"cgu":"Not captured; no independent original asserted"},
            "agreement":"Scoped identifiers, inspection date column, legal notice attribution and both PDF checks agree. Detail HTML and legal notice bytes differ across capture sets; the two corroboration PDF bytes agree.",
        },
        "rights":{
            "publisher":"Ministry for the Ecological Transition (France), Géorisques",
            "publicFacts":"Licence Ouverte / Open Licence 2.0", "licenceUrl":LICENCE_URL,
            "termsLocator":"Géorisques CGU, Propriété intellectuelle",
            "conditions":"Attribution and source links; publisher record update date is not displayed. Retrieval date is not a substitute. No report text, imagery or document redistribution.",
            "localAuthorityPdfs":"Link-only corroborating audit references; separate reuse rights not asserted.",
        },
        "corroboration":[
            {"publisher":"Ville de Taverny","locator":"ARR2024-080_0.pdf, PDF page 2, scanned SIRET block",
             "result":"Same firm and exact SIRET, no visit dates taken from municipal document."},
            {"publisher":"Val Parisis","locator":"annexe6b-d_2024_143-listes-zae.pdf, PDF page 89, Siret column",
             "result":"Two distinct exact SIRETs under the same displayed firm; no co-location or activity inference."},
        ],
        "negativeControl":{
            "separateSiret":OTHER,"linkedToGeorisquesRecord":False,
            "registeredMunicipalityAsFiled":"Taverny","directDirectoryUrl":ANN_URL,
            "directDirectoryHttpStatus":403,"directoryOriginalAccepted":False,
            "existingSireneReceipt":SIRENE_PATH,"existingSireneReceiptSha256":SIRENE_SHA,
        },
        "counts":{"acceptedEstablishmentIdentifiers":1,"acceptedVisitDates":2,"distinctNotJoinedControl":1,"inspectionReportsRetrieved":0},
        "limits":["Dated administrative observations only, not permit, status, operations, compliance or hazard evidence.",
                  "No physical-site, coordinate, product, trade, ownership, partner or FEI association.",
                  "Displayed coverage is not an inspection history completeness claim."],
    }


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("originals",type=Path)
    p.add_argument("--previous-scope",type=Path,default=ROOT/SIRENE_PATH)
    p.add_argument("--capture",choices=list(CAPTURE_PINS),default="author")
    p.add_argument("--check",type=Path)
    args=p.parse_args()
    packed=(json.dumps(replay(args.originals,args.previous_scope,args.capture),ensure_ascii=False,indent=2)+"\n").encode()
    if args.check:
        require(args.check.read_bytes()==packed,"checked receipt differs from originals")
        note="; CGU is not independently byte-replayed" if args.capture=="independent" else "; full pinned originals including CGU"
        print(f"{args.capture}: exact keyed dates and distinct-key control match approved receipt{note}")
    else:
        print(packed.decode(),end="")


if __name__=="__main__":
    main()
