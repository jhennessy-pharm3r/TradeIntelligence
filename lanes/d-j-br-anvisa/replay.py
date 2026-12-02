"""Replay three exact equipment registration-source rows from Anvisa open data."""
import argparse
from collections import Counter
import csv
from datetime import datetime
import hashlib
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
RECEIPT = json.loads((HERE / "receipt.json").read_bytes())
TABLE = "TA_PRODUTO_SAUDE_SITE.csv"
SOURCE_URLS = {
    TABLE: "https://dados.anvisa.gov.br/dados/TA_PRODUTO_SAUDE_SITE.csv",
    "dictionary.pdf": "https://dados.anvisa.gov.br/dados/"
                      "Documenta%C3%A7%C3%A3o_e_Dicion%C3%A1rio_de_Dados_Produto_para_Sa%C3%BAde_V1.0.pdf",
}
HEADER = (
    "NUMERO_REGISTRO_CADASTRO", "NUMERO_PROCESSO", "NOME_TECNICO", "CLASSE_RISCO", "NOME_COMERCIAL",
    "CNPJ_DETENTOR_REGISTRO_CADASTRO", "DETENTOR_REGISTRO_CADASTRO", "NOME_FABRICANTE", "NOME_PAIS_FABRIC",
    "DT_PUB_REGISTRO_CADASTRO", "VALIDADE_REGISTRO_CADASTRO", "DT_ATUALIZACAO_DADO",
)
STAGO_BR = "STAGO BRASIL COMERCIO, IMPORTAÇÃO E EXPORTAÇÃO DE PRODUTOS DIAGNOSTICOS LTDA"
VR = "VR MEDICAL IMPORTADORA E DISTRIBUIDORA DE PRODUTOS MÉDICOS LTDA"
MANUFACTURER = "DIAGNOSTICA STAGO S.A.S"
MFR_COUNTRY = "FRANÇA"
TECH = "Instrumento para hemostasia"
SCOPE = {
    "80102511327": ("FAMÍLIA STA COMPACT MAX", VR),
    "81457600063": ("STA R MAX", STAGO_BR),
    "81457600070": ("FAMILIA STA COMPACT MAX®", STAGO_BR),
}
CONTROLS = ("STA R MAX 3", "STA COMPACT MAX 3")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def verify(path, pin):
    with path.open("rb") as f:
        actual = hashlib.file_digest(f, "sha256").hexdigest()
    require(path.stat().st_size == pin["bytes"] and actual == pin["sha256"], f"Changed source bytes: {path.name}")


def parse_line(line):
    row = next(csv.reader([line], delimiter=";", strict=True))
    require(len(row) == len(HEADER), "column_count")
    return row


def strict_date(value, pattern):
    d = datetime.strptime(value, pattern)
    require(d.strftime(pattern) == value and d.date().isoformat() <= RECEIPT["retrievedOn"],
            "Unexpected captured date")
    return d


def approved_row(row, physical_line):
    reg = row["NUMERO_REGISTRO_CADASTRO"]
    expected = SCOPE.get(reg)
    require(expected == (row["NOME_COMERCIAL"], row["DETENTOR_REGISTRO_CADASTRO"]),
            "Registration number or exact commercial-label/holder tuple differs")
    require(row["NOME_TECNICO"] == TECH and row["NOME_FABRICANTE"] == MANUFACTURER and
            row["NOME_PAIS_FABRIC"] == MFR_COUNTRY, "Technical class or legal-manufacturer role/country differs")
    require(re.fullmatch(r"[0-9]{14}", row["CNPJ_DETENTOR_REGISTRO_CADASTRO"]) is not None,
            "Expected source corporate holder key")
    publication = strict_date(row["DT_PUB_REGISTRO_CADASTRO"], "%d/%m/%Y")
    updated = strict_date(row["DT_ATUALIZACAO_DADO"], "%m/%d/%Y %H:%M:%S")
    require(publication <= updated, "Registration publication field after source refresh")
    return {
        "registrationNumberAsShown": reg, "physicalLineIncludingHeader": physical_line,
        "commercialLabelAsShown": row["NOME_COMERCIAL"], "technicalLabelAsShown": row["NOME_TECNICO"],
        "registrationHolderAsShown": row["DETENTOR_REGISTRO_CADASTRO"],
        "legalManufacturerAsShown": row["NOME_FABRICANTE"], "legalManufacturerCountryAsShown": row["NOME_PAIS_FABRIC"],
        "registrationPublicationDateAsShown": row["DT_PUB_REGISTRO_CADASTRO"],
        "registrationPublicationDate": publication.date().isoformat(),
    }


def summarize(lines):
    stream = enumerate(lines, start=1)
    header_index, header = next(stream)
    require(header_index == 1 and tuple(parse_line(header)) == HEADER, "Changed Anvisa column contract")
    total = parsed = 0
    candidates = []
    malformed = []
    regs, update_fields, scoped, duplicate_keys = Counter(), Counter(), Counter(), Counter()
    controls = Counter({name: 0 for name in CONTROLS})
    commercial_labels = {scope[0] for scope in SCOPE.values()}
    for physical_line, value in stream:
        total += 1
        try:
            row = dict(zip(HEADER, parse_line(value), strict=True))
        except (csv.Error, ValueError) as exc:
            # Never repair a malformed source line or let it consume following
            # physical lines. A raw registration- or label-scope hit is fatal.
            require(not any(s.casefold() in value.casefold()
                            for s in (*SCOPE, *commercial_labels, *CONTROLS)),
                    "Malformed physical line intersects the reviewed scope")
            reason = "csv_quote" if isinstance(exc, csv.Error) else "column_count"
            malformed.append({"physicalLineIncludingHeader": physical_line, "reason": reason,
                              "sha256": hashlib.sha256(value.encode("iso-8859-1")).hexdigest()})
            continue

        parsed += 1
        reg = row["NUMERO_REGISTRO_CADASTRO"]
        product = row["NOME_COMERCIAL"]
        require(bool(reg), "Missing source registration field")
        regs[reg] += 1
        update_fields[row["DT_ATUALIZACAO_DADO"]] += 1
        for control in CONTROLS:
            if product.casefold() == control.casefold():
                controls[control] += 1
        if reg in SCOPE or product in commercial_labels:
            candidates.append(approved_row(row, physical_line))
            scoped[reg] += 1
            duplicate_keys[tuple(row.values())] += 1
    require(scoped == Counter({reg: 1 for reg in SCOPE}),
            "Observed registration-to-row cardinality changed; requires new source review")
    require(len(update_fields) == 1, "Reviewed file should have one common data-refresh field")
    refresh = next(iter(update_fields))
    stamp = strict_date(refresh, "%m/%d/%Y %H:%M:%S")
    return {
        "fileCoverage": {
            "physicalDataLines": total,
            "structurallyParsedRows": parsed,
            "nonblankDistinctRegistrationNumbersInParsedRows": len(regs),
            "repeatedRegistrationNumbersInParsedRows": sum(n > 1 for n in regs.values()),
            "rowsForRepeatedRegistrationNumbers": sum(n for n in regs.values() if n > 1),
            "excludedParsedRowsOutsideScope": parsed-len(candidates),
            "quarantinedPhysicalLines": malformed,
        },
        "snapshotRefreshField": {"asShown": refresh, "isoLocalWithoutZone": stamp.isoformat(timespec="seconds"),
                                 "timeZone": None},
        "boundedScope": {"exactSourceRows": len(candidates), "distinctRegistrationNumbers": len(scoped),
                         "scopedRepeatedRegistrationNumbers": sum(n > 1 for n in scoped.values()),
                         "exactFullRowDuplicates": sum(n-1 for n in duplicate_keys.values()),
                         "distinctHolderLabels": len({r["registrationHolderAsShown"] for r in candidates}),
                         "distinctLegalManufacturerLabels": len({r["legalManufacturerAsShown"] for r in candidates})},
        "commercialLabelControls": [{"literal": name, "exactCaseInsensitiveRowsInParsedCommercialField": controls[name]}
                                    for name in CONTROLS],
        "registrationSourceRows": candidates,
    }


def check_dictionary(path):
    fields = subprocess.check_output(
        ["pdftotext", "-f", "5", "-l", "6", "-layout", str(path), "-"], text=True, encoding="utf-8",
    )
    line = " ".join(fields.split())
    for fragment in ("NOME_FABRICANTE Nome do fabricante legal do produto.",
                     "NOME_PAIS_FABRIC País do fabricante legal do produto.",
                     "Razão social do detentor do registro do produto.",
                     "Data de publicação do registro.", "DT_ATUALIZACAO_DADO Data de atualização do dado."):
        require(fragment in line, "Required Anvisa field distinction not supported by pinned dictionary")


def replay(originals):
    require({s: d["url"] for s, d in RECEIPT["sources"].items()} == SOURCE_URLS, "Unexpected public source URL scope")
    for name, pin in RECEIPT["sources"].items():
        verify(originals / name, pin)
    check_dictionary(originals / "dictionary.pdf")
    with (originals / TABLE).open(encoding="iso-8859-1", newline="") as file:
        return summarize(file)


def fetch(path):
    for name, url in SOURCE_URLS.items():
        subprocess.run(["curl", "-fsSL", "--proto", "=https", "--proto-redir", "=https", "--retry", "1", "--retry-delay", "2", "--max-time", "150",
                        "--max-filesize", str(RECEIPT["sources"][name]["bytes"]), "-o", str(path/name), url],
                       check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--originals", type=Path, help="Replay saved exact originals offline")
    args = parser.parse_args()
    with TemporaryDirectory() as temp:
        path = args.originals or Path(temp)
        if not args.originals:
            fetch(path)
        output = replay(path)
    require(output == RECEIPT["projection"], "Changed Anvisa projection")
    print("Verified two Anvisa originals; 3 exact equipment registration rows, 2 separate holders, 1 quarantined input line.")


if __name__ == "__main__":
    main()
