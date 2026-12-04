"""Replay four exact later official Barcelona corporate notices."""
import argparse
import hashlib
import json
import os
import re
import subprocess
from html import unescape
from pathlib import Path
HERE = Path(__file__).resolve().parent
COMPANY, SHEET = "DIAGNOSTICA STAGO SL.", "H B 414823"
ATTRIBUTION = "Basado en datos de la Agencia Estatal Boletín Oficial del Estado"
RIGHTS = {"file":"rights.html","url":"https://www.boe.es/informacion/aviso_legal/index.php?lang=es",
          "bytes":36293,"sha256":"744fcb66dc62e4d438e4b406d3e2efd829f74b855f8a685d1f6bf90e31429989"}
DATA = (
    ("notice2023.pdf","2023-10-27","206",25,"48860","457984","45","19.10.23","2023-10-19",
     "Viernes 27 de octubre de 2023",559715,"0574d5fb53b610b34964413cbe70614f728953a956c35a61264d89e0d39dec5d"),
    ("older.pdf","2024-12-09","236",26,"55800","529673","49","29.11.24","2024-11-29",
     "Lunes 9 de diciembre de 2024",433583,"ac0fd9012e31e31ea3c569e780ca2d2ab8c20f8d867b817d10f3fc4b12f77276"),
    ("notice2025.pdf","2025-08-12","152",13,"38164","365918","51","5.08.25","2025-08-05",
     "Martes 12 de agosto de 2025",671120,"1a6e55c28502323115c73e23e4d3f633beb34c4f386353f5eee07b99654002af"),
    ("newer.pdf","2026-10-01","190",17,"46058","437301","52","23.09.26","2026-09-23",
     "Jueves 1 de octubre de 2026",483959,"181b9749d24aa53588f442abd6221f7d22f9d53f358459de47c757698e6d9547"),
)
FIELDS=("file","publishedOn","issue","pdfPage","printedPage","noticeNumber","registerEntryNumber",
        "printedEntryDate","recordedOn","printedGazetteDate","bytes","sha256")
SPECS=tuple(dict(zip(FIELDS, x, strict=True)) for x in DATA)

def require(condition, desc):
    if not condition:
        raise ValueError(desc)

def squash(s):
    return " ".join(s.split())

def verified(path, spec):
    source=path.read_bytes()
    require(len(source)==spec["bytes"] and hashlib.sha256(source).hexdigest()==spec["sha256"],"original bytes changed")
    return source

def cve(spec):
    return f'BORME-A-{spec["publishedOn"][:4]}-{spec["issue"]}-08'

def record(page,spec):
    header=f'Núm. {spec["issue"]} {spec["printedGazetteDate"]} Pág. {spec["printedPage"]}'
    require(header in squash(page) and f"cve: {cve(spec)}" in page,"wrong publication or page")
    parts=list(re.finditer(r"(?m)^ *([0-9]+) - ([^\n]+)$",page))
    exact=[i for i,p in enumerate(parts) if p[1]==spec["noticeNumber"]]
    require(len(exact)==1,"missing or duplicate notice")
    i=exact[0]
    require(parts[i][2].strip()==COMPANY,"wrong exact corporate name")
    body=squash(page[parts[i].end():parts[i+1].start() if i+1<len(parts) else len(page)])
    require(body.startswith("Nombramientos."),"appointment label absent from exact notice")
    match=(rf'\b{re.escape(SHEET)}, I/A {spec["registerEntryNumber"]} '
           rf'\(\s*{re.escape(spec["printedEntryDate"])}\s*\)\.')
    require(len(re.findall(match,body))==1,"wrong corporate sheet, entry or recorded date")
    clean={k:v for k,v in spec.items() if k not in {"printedGazetteDate","printedEntryDate"}}
    return {**clean,"cve":cve(spec),"eventClassAsFiled":"Nombramientos",
            "url":f'https://www.boe.es/borme/dias/{spec["publishedOn"].replace("-", "/")}/pdfs/{cve(spec)}.pdf'}

def extract(path,spec):
    verified(path,spec)
    env={**os.environ,"LC_ALL":"C"}
    signed=subprocess.check_output(["pdfsig","-nocert",str(path)],env=env,stderr=subprocess.DEVNULL,text=True)
    require(signed.count("Total document signed")==1 and
            signed.count("Signature Validation: Signature is Valid.")==1,"invalid whole-PDF embedded signature")
    p=str(spec["pdfPage"])
    page=subprocess.check_output(["pdftotext","-layout","-enc","UTF-8","-f",p,"-l",p,str(path),"-"],env=env,text=True)
    return record(page,spec)

def replay(directory):
    require({p.name for p in directory.iterdir()}=={s["file"] for s in SPECS}|{RIGHTS["file"]},"wrong capture set")
    rights=verified(directory/RIGHTS["file"],RIGHTS)
    text=squash(unescape(re.sub(r"<[^>]+>"," ",rights.decode("utf-8"))))
    for marker in (ATTRIBUTION,"para fines comerciales y no comerciales",
                   "La modificación, adaptación, extracción, reordenación y combinación de la información",
                   "Debe mencionarse la fecha de la última actualización",
                   "Cuando los documentos contengan datos de carácter personal, su reutilización"):
        require(marker in text,"missing expected reuse term")
    events=[extract(directory/s["file"],s) for s in SPECS]
    require(len({(x["cve"],x["noticeNumber"],x["registerEntryNumber"]) for x in events})==4,"duplicate notice")
    return {"schema":"c02-es-borme-scoped-administrative-events-v1","capturedOnUtc":"2026-12-04",
            "publisher":"Agencia Estatal Boletín Oficial del Estado","mandatoryAttribution":ATTRIBUTION,
            "publisherHomepage":"https://www.boe.es","rights":RIGHTS,
            "knownIdentity":{"nameAsFiled":COMPANY,"registry":"Registro Mercantil de Barcelona",
                             "sheetAsFiled":SHEET,"precedingEvidence":"lanes/b-c-j-es-borme/receipt.json",
                             "discoveryLeadOnly":"STAGO-036"},
            "coverage":{"selectedNotices":4,"exactNotices":len(events),"distinctKnownSheets":1,
                        "priorOfficeEpisodeNoticesNotCounted":2,"unresolvedSelectedNotices":0},
            "events":events,"limits":"Four selected corporate notice types, not an exhaustive register search. No new company, people, location, office move, operations, ownership, trade or proof of legal effective date."}

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("directory",type=Path)
    parser.add_argument("--emit",action="store_true")
    args=parser.parse_args()
    text=json.dumps(replay(args.directory),ensure_ascii=False,indent=2)+"\n"
    if args.emit:
        print(text,end="")
    else:
        require(text==(HERE/"receipt.json").read_text(),"reviewed projection changed")
        print("Verified exact scoped four Barcelona BORME notices")
