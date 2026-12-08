"""Project factual missing equipment rows from the exact Anvisa holder cohort."""
import csv
import datetime
import hashlib
import json
import sys
from collections import Counter
from pathlib import Path

CSV_SHA = "4e943f2e210bfdba9b49ba143898fc93219b6cfdbae3dd733e46862b319290ed"
DICT_SHA = "89d44b62029f14efc2b30e3bf5fc28c3a25a83695a701ecb861975ef6fa62afc"
HOLDER = "STAGO BRASIL COMERCIO, IMPORTAÇÃO E EXPORTAÇÃO DE PRODUTOS DIAGNOSTICOS LTDA"
TECHNICAL = "Instrumento para hemostasia"
PREVIOUS = {"81457600063","81457600070","81457600004","81457600005","81457600006","81457600059"}
NEW = {"81457600003","81457600058","81457600074","81457600075","81457600076"}
FIELDS = [
    "NUMERO_REGISTRO_CADASTRO", "NUMERO_PROCESSO", "NOME_TECNICO", "CLASSE_RISCO",
    "NOME_COMERCIAL", "CNPJ_DETENTOR_REGISTRO_CADASTRO", "DETENTOR_REGISTRO_CADASTRO",
    "NOME_FABRICANTE", "NOME_PAIS_FABRIC", "DT_PUB_REGISTRO_CADASTRO",
    "VALIDADE_REGISTRO_CADASTRO", "DT_ATUALIZACAO_DADO",
]

def require(condition, message):
    if not condition:
        raise ValueError(message)

def replay(csv_bytes, dictionary_bytes):
    require(hashlib.sha256(csv_bytes).hexdigest() == CSV_SHA, "CSV snapshot changed")
    require(hashlib.sha256(dictionary_bytes).hexdigest() == DICT_SHA, "Field dictionary changed")
    lines = csv_bytes.decode("latin-1").splitlines()
    parse = lambda line: next(csv.reader([line], delimiter=";", strict=True))
    require(parse(lines[0]) == FIELDS, "Column contract changed")
    parsed, frequencies, quarantine, instrument_rows = 0, Counter(), [], {}
    for ordinal, line in enumerate(lines[1:], 2):
        try:
            values = parse(line)
            if len(values) != len(FIELDS):
                raise csv.Error("wrong width")
        except csv.Error:
            require(not any(r in line for r in PREVIOUS | NEW) and HOLDER not in line,
                    "Malformed line might intersect reviewed scope")
            quarantine.append(ordinal)
            continue
        parsed += 1
        record, _, technical, _, label, _, holder, maker, country, printed, _, refresh = values
        require(refresh == "12/07/2026 19:00:01", "Mixed snapshot refresh")
        if holder != HOLDER:
            continue
        frequencies[record] += 1
        if technical != TECHNICAL:
            continue
        require(record not in instrument_rows, "Multiple equipment rows for exact identity")
        instrument_rows[record] = dict(
            registrationNumberAsShown=record, physicalLineIncludingHeader=ordinal,
            commercialLabelAsShown=label, technicalLabelAsShown=technical,
            registrationHolderAsShown=holder, legalManufacturerAsShown=maker,
            legalManufacturerCountryAsShown=country, registrationPublicationDateAsShown=printed,
            registrationPublicationDate=datetime.datetime.strptime(printed, "%d/%m/%Y").date().isoformat(),
        )
    require(set(instrument_rows) == PREVIOUS | NEW, "Unexpected reviewed equipment cohort")
    require((parsed,quarantine,sum(frequencies.values()),len(frequencies)) ==
            (117212,[49820],83,73), "Unexpected source denominators")
    return {
        "sourcePins":{
            "TA_PRODUTO_SAUDE_SITE.csv":{
                "url":"https://dados.anvisa.gov.br/dados/TA_PRODUTO_SAUDE_SITE.csv",
                "bytes":len(csv_bytes), "sha256":CSV_SHA,
            },
            "dictionary.pdf":{
                "url":"https://dados.anvisa.gov.br/dados/Documenta%C3%A7%C3%A3o_e_Dicion%C3%A1rio_de_Dados_Produto_para_Sa%C3%BAde_V1.0.pdf",
                "bytes":len(dictionary_bytes), "sha256":DICT_SHA,
            },
        },
        "retrievedOnUtc":"2026-12-08",
        "csvHttpLastModifiedUtc":"2026-12-08T15:38:27Z",
        "refresh":{"asShown":"12/07/2026 19:00:01","isoLocalWithoutZone":"2026-12-07T19:00:01","timeZone":None},
        "scope":{
            "parsedRows":parsed, "quarantinedLines":quarantine, "exactHolderRows":sum(frequencies.values()),
            "distinctExactHolderRegistrationNumbers":len(frequencies),
            "repeatedExactHolderRegistrationNumbers":sum(n>1 for n in frequencies.values()),
            "equipmentRecords":len(instrument_rows), "previouslyShownEquipmentRecords":len(PREVIOUS),
            "selectedNewEquipmentRecords":len(NEW),"canonicalClaimsAdded":0,
        },
        "equipmentIdentityWitness": [
            {"registrationNumberAsShown":x,"physicalLineIncludingHeader":v["physicalLineIncludingHeader"]}
            for x,v in instrument_rows.items()
        ],
        "registrationRows":[v for x,v in instrument_rows.items() if x in NEW],
    }

if __name__ == "__main__":
    csv_path, dictionary_path = map(Path, sys.argv[1:])
    print(json.dumps(replay(csv_path.read_bytes(), dictionary_path.read_bytes()), ensure_ascii=False, indent=2))
