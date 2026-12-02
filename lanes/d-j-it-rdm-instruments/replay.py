"""Replay the complete bounded type-1 Italy RDM instrument cohort."""
import argparse
import csv
from datetime import date
import hashlib
import io
import json
from pathlib import Path
import re
from zipfile import ZipFile

HERE=Path(__file__).resolve().parent
PIN="fd550af1d0743f3fc1e0d53bd2a13bb53a1393f77088fea124aaf3801ccd1d02"
DICT_PIN="49831d399548b34900f9d56daa6d376cd2965e43d8d0caaa74fbaf6f2c101a40"
MEMBER="DISPO_RDM_1_20261130.csv"
DATASET="https://www.dati.salute.gov.it/it/dataset/dispositivi-medici/"
ZIP="https://www.dati.salute.gov.it/sites/default/files/opendata/DISPO_RDM_1_20261130_csv.zip"
DICTIONARY="https://www.dati.salute.gov.it/dati/documenti/ID_1_16_Dataset_Dispositivi_medici_v2.0.pdf"
LICENCE="https://www.dati.gov.it/iodl/2.0/"
MARK="DIAGNOSTICA STAGO SAS"
CLASSES={"W0202020102","W0202029099"}
ACCESSORY="W0202020180"
NAMES={
  "1836853":"STA COMPACT MAX",
  "1836909":"STA R MAX",
  "2172798":"ST GENESIA",
  "2175008":"ST SATELLITE",
  "2175010":"START MAX",
  "2294393":"ST GENESIA",
  "2506197":"STA SATELLITE MAX",
  "2506205":"START MAX (115/230V)",
  "2829263":"STHEMO301",
  "2829266":"STHEMO201",
}
FIELDS=("tipologia_dm","progressivo_dm_ass","data_prima_pubblicazione","fabbricante_assemblatore",
        "denominazione_commerciale","classificazione_cnd")


def require(ok,message):
    if not ok:
        raise ValueError(message)


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream,"sha256").hexdigest()


def projection(reader):
    header=next(reader)
    # Official member has a final empty header cell, none on data rows.
    require(header[-1:]==[""],"Unexpected Italian CSV header terminator")
    fields=header[:-1]
    require(len(set(fields))==len(fields) and set(FIELDS)<=set(fields),"Unexpected Italian CSV header")
    cols=[fields.index(k) for k in FIELDS]
    rows, scope, seen=[],dict(logicalDataRows=0,exactManufacturerRows=0,ordinaryInstrumentSourceRows=0,
        automaticInstrumentRows=0,otherInstrumentRows=0,separateHardwareAccessoryRowsExcluded=0),set()
    for n,r in enumerate(reader,1):
        require(len(r)==len(fields),"Malformed Italian CSV data row")
        kind,key,reported,party,name,cnd=(r[i] for i in cols)
        if party!=MARK:
            continue
        scope["exactManufacturerRows"]+=1
        if kind=="1" and cnd==ACCESSORY:
            scope["separateHardwareAccessoryRowsExcluded"]+=1
        if kind!="1" or cnd not in CLASSES:
            continue
        require(key not in seen and re.fullmatch("[1-9][0-9]*",key),"Duplicate or invalid type × RDM key")
        require(NAMES.get(key)==name,"Unexpected or changed instrument row needs eligibility review")
        matched=re.fullmatch(r"([0-9]{4}-[0-9]{2}-[0-9]{2}) 00:00:00",reported)
        require(matched is not None,"Unexpected source report date or time precision")
        day=date.fromisoformat(matched.group(1)).isoformat()
        seen.add(key)
        scope["ordinaryInstrumentSourceRows"]+=1
        scope["automaticInstrumentRows" if cnd=="W0202020102" else "otherInstrumentRows"]+=1
        rows.append(dict(registerKey=kind+"/"+key,identifierAsFiled=key,typeAsFiled=kind,
                         labelAsFiled=name,partyAsFiled=party,reportedDateAsFiled=reported,reportedDate=day,
                         locator=f"{MEMBER}, logical record {n+1} (header included); physical line {reader.line_num} at record end"))
    require(seen==set(NAMES),"Missing reviewed exact instrument keys")
    scope["logicalDataRows"]=n
    scope["unselectedFileRows"]=n-len(rows)
    scope["otherExactManufacturerRowsUnselected"]=scope["exactManufacturerRows"]-len(rows)
    return scope,rows


def replay(path,dictionary):
    require(digest(path)==PIN,"Changed Italy CSV ZIP fingerprint")
    require(digest(dictionary)==DICT_PIN,"Changed Italy field dictionary fingerprint")
    with ZipFile(path) as z:
        require(z.namelist()==[MEMBER],"Unexpected Italy archive inventory")
        m=z.getinfo(MEMBER)
        require(m.date_time[:3]==(2026,11,30),"Unexpected archive packaging day")
        with io.TextIOWrapper(z.open(m),encoding="utf-8-sig",newline="") as stream:
            scope,rows=projection(csv.reader(stream,delimiter=";",strict=True))
    receipt=dict(zipBytes=path.stat().st_size,memberBytes=m.file_size,memberCRC32=f"{m.CRC:08x}",
                 memberPackagingTimestampUnzoned=list(m.date_time),dictionaryBytes=dictionary.stat().st_size,scope=scope)
    runtime=dict(jurisdiction="IT",title="Italy Ministry of Health instrument register records",
                 publisher="Italian Ministry of Health (Ministero della Salute)",datasetTitle="Dispositivi medici",
                 datasetUrl=DATASET,sourceReportDate="2026-11-30",retrievedOn="2026-12-02",
                 identifierLabel="Device type × RDM register ID",partyLabel="Manufacturer as reported",
                 dateLabel="Initial notification completed",dateNote="First publication in the data dictionary; not a licence issue or approval date.",
                 scopeNote="Italy is the evidence jurisdiction. Device type and RDM number together identify each record. Matching names do not link records or variants in another registry.",
                 limit="The register fields do not establish current authorization, market availability, catalogue REF or UDI, a physical site, affiliation, customer, or shipment.",
                 licenceLabel="Italian Open Data Licence v2.0",licenceUrl=LICENCE,
                 attribution="Source: Italian Ministry of Health, Dispositivi medici, 30 November 2026 export. Factual fields selected and report dates shown at day precision.",
                 sources=[dict(label="Original register CSV ZIP",url=ZIP,sha256=PIN,locator=MEMBER),
                          dict(label="Original data dictionary",url=DICTIONARY+"#page=2",sha256=DICT_PIN,locator="Version 2.0, page 2 of 3")],
                 records=rows)
    return receipt,runtime


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive",type=Path)
    p.add_argument("dictionary",type=Path)
    args=p.parse_args()
    receipt,runtime=replay(args.archive,args.dictionary)
    for name,actual in [("receipt",receipt),("runtime",runtime)]:
        require(actual==json.loads((HERE/(name+".json")).read_text()),f"Italy {name} replay differs")
    print(json.dumps(receipt,indent=2))
