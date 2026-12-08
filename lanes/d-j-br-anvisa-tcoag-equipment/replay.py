"""Verify four independent equipment records in a pinned Anvisa source snapshot."""
import csv
from datetime import datetime
import hashlib
import json
from pathlib import Path
import sys

SOURCE = "https://dados.anvisa.gov.br/dados/TA_PRODUTO_SAUDE_SITE.csv"
DICTIONARY = ("https://dados.anvisa.gov.br/dados/"
              "Documenta%C3%A7%C3%A3o_e_Dicion%C3%A1rio_de_Dados_Produto_para_Sa%C3%BAde_V1.0.pdf")
PIN = (27913532, "a5ad6d1662c8d3b98272fc73b410ba71c9568b3feb55b9125d254d274a641ff6")
DICT_PIN = (596704, "89d44b62029f14efc2b30e3bf5fc28c3a25a83695a701ecb861975ef6fa62afc")
HOLDER = "STAGO BRASIL COMERCIO, IMPORTAÇÃO E EXPORTAÇÃO DE PRODUTOS DIAGNOSTICOS LTDA"
HEADER = (
    "NUMERO_REGISTRO_CADASTRO", "NUMERO_PROCESSO", "NOME_TECNICO", "CLASSE_RISCO", "NOME_COMERCIAL",
    "CNPJ_DETENTOR_REGISTRO_CADASTRO", "DETENTOR_REGISTRO_CADASTRO", "NOME_FABRICANTE", "NOME_PAIS_FABRIC",
    "DT_PUB_REGISTRO_CADASTRO", "VALIDADE_REGISTRO_CADASTRO", "DT_ATUALIZACAO_DADO",
)
SCOPE = {
    "81457600004": ("DESTINY PLUS", "TCOAG IRELAND LIMITED", "23/09/2019", 67451),
    "81457600005": ("KC4 DELTA", "TCOAG IRELAND LIMITED", "23/09/2019", 67452),
    "81457600006": ("KC1 Delta", "TCOAG IRELAND LIMITED", "30/09/2019", 67453),
    "81457600059": ("INSTRUMENTO DE HEMOSTASIA - DT 100", "TCOAG IRELAND LTD", "15/01/2024", 114096),
}

def require(condition, message):
    if not condition:
        raise ValueError(message)


def pin(path, expected):
    with path.open("rb") as original:
        actual = (path.stat().st_size, hashlib.file_digest(original, "sha256").hexdigest())
    require(actual == expected, f"Changed original bytes: {path.name}")


def approve(row, line):
    reg = row["NUMERO_REGISTRO_CADASTRO"]
    require(SCOPE.get(reg) == (row["NOME_COMERCIAL"], row["NOME_FABRICANTE"], row["DT_PUB_REGISTRO_CADASTRO"], line),
            "Unexpected exact registration, manufacturer, date or physical locator")
    require(row["DETENTOR_REGISTRO_CADASTRO"] == HOLDER and row["NOME_PAIS_FABRIC"] == "IRLANDA"
            and row["NOME_TECNICO"] == "Instrumento para hemostasia", "Exact role/country/technical label mismatch")
    return dict(registrationNumberAsShown=reg,physicalLineIncludingHeader=line,
                commercialLabelAsShown=row["NOME_COMERCIAL"],technicalLabelAsShown=row["NOME_TECNICO"],
                registrationHolderAsShown=HOLDER,legalManufacturerAsShown=row["NOME_FABRICANTE"],
                legalManufacturerCountryAsShown=row["NOME_PAIS_FABRIC"],registrationPublicationDateAsShown=row["DT_PUB_REGISTRO_CADASTRO"],
                registrationPublicationDate=datetime.strptime(row["DT_PUB_REGISTRO_CADASTRO"],"%d/%m/%Y").date().isoformat())


def replay(csvpath, dictionary):
    pin(csvpath,PIN)
    pin(dictionary,DICT_PIN)
    matched={};bad=[];parsed=0;refresh=set()
    with csvpath.open(encoding="latin-1",newline="") as source:
        header=tuple(next(csv.reader([source.readline()],delimiter=";",strict=True)))
        require(header==HEADER,"Changed Anvisa header")
        for idx,physical_line in enumerate(source,2):
            try:
                result=next(csv.reader([physical_line],delimiter=";",strict=True))
                if len(result)!=len(HEADER):
                    raise csv.Error("column_count")
            except csv.Error:
                require(not any(k in physical_line for k in SCOPE),"Target in quarantined line")
                bad.append(idx)
                continue
            parsed+=1
            row=dict(zip(HEADER,result))
            refresh.add(row["DT_ATUALIZACAO_DADO"])
            reg=row["NUMERO_REGISTRO_CADASTRO"]
            if reg in SCOPE:
                require(reg not in matched,"Target registration repeats")
                matched[reg]=approve(row,idx)
    require(set(matched)==set(SCOPE) and parsed==116954 and bad==[49563],"Misaligned exact source scope")
    require(refresh=={"12/06/2026 19:00:01"},"Refresh field disagrees")
    return dict(publisher="Agência Nacional de Vigilância Sanitária (Anvisa) — Produtos para Saúde Registrados no Brasil",
                sourcePins={"TA_PRODUTO_SAUDE_SITE.csv":dict(url=SOURCE,bytes=PIN[0],sha256=PIN[1]),
                            "dictionary.pdf":dict(url=DICTIONARY,bytes=DICT_PIN[0],sha256=DICT_PIN[1])},
                retrievedOnUtc="2026-12-08",csvHttpLastModifiedUtc="2026-12-07T18:02:18Z",
                refresh=dict(asShown=next(iter(refresh)),isoLocalWithoutZone="2026-12-06T19:00:01",timeZone=None),
                scope=dict(physicalDataLines=parsed+len(bad),parsedRows=parsed,quarantinedLines=bad,selectedRegistrationRows=len(matched),
                           currentAuthorizationAssessed=False,canonicalClaimsAdded=0),
                registrationRows=list(matched.values()))
if __name__=="__main__":
    if len(sys.argv)!=3:
        sys.exit("Usage: python replay.py /path/to/source.csv /path/to/dictionary.pdf")
    print(json.dumps(replay(Path(sys.argv[1]),Path(sys.argv[2])),ensure_ascii=False,indent=2))
