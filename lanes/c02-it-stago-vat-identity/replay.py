"""Replay Italy authority originals at corporate administrative grain only."""
import argparse
from datetime import datetime
import hashlib
import json
from pathlib import Path
import re
import subprocess

CODE = "11467381007"
LEGAL = "STAGO ITALIA S.R.L. - UNIPERSONALE"
INVITED = "STAGO ITALIA S.R.L."
CIG = "7452209D66"
ISPRA = "https://www.isprambiente.gov.it/it/amministrazione-trasparente/bandi-di-gara-e-contratti/bandi/" + CIG
VIES = "https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number"
VIES_SPEC = "https://ec.europa.eu/assets/taxud/vow-information/swagger_publicVAT.yaml"
PINS = (
    ("ispra_contractor_invite.pdf", ISPRA + "/ELENCO%20OPERATORI%20INVITATI%20ALLA%20PROCEDURA.pdf/%40%40download/file/ELENCO%20OPERATORI%20INVITATI%20ALLA%20PROCEDURA.pdf", 522574, "4d9bf71f11f62dd40934402287378fbb49c61c65f0ebad7cd5fb6cd47aa70148", "2026-12-04T15:09:13Z"),
    ("italy_press_edition_2021.pdf", "https://www.informazioneeditoria.gov.it/media/3719/decreto-investimenti-pubblicitari_-elenco-ammessi-2021_07_04_2022-signed.pdf", 2264078, "32d7f0fa4510635c3d010b0974987c7c06ec7c595efd43fd2b19fb03e88fb491", "2026-12-04T15:09:11Z"),
    ("italy_press_edition_2022.pdf", "https://www.informazioneeditoria.gov.it/media/4131/provvedimento-investimenti-pubblicitari_-elenco-ammessi-2022-signed.pdf", 1409903, "c16a6060af4b5356750f9e9a44557d913038ae772bc2aeae77106b5720a73bc6", "2026-12-04T15:09:11Z"),
    ("vies_api.yaml", VIES_SPEC, 5233, "f8e15e184c009da31bcceb01be494aaf79cbb6b8f770c1ec680695eadd8848d5", "2026-12-04T15:09:15Z"),
    ("vies_exact.json", VIES, 611, "1330f44d7595820dd9e4cafb935baac475cf8da6ef9229934128ccd22886b531", "2026-12-04T15:09:21Z"),
)
# Original document locators, order/administrative roles are source-specific.
WITNESSES = (
    ("ispra_contractor_invite.pdf", 67, (59, 26), INVITED, 2, "ISPRA invited operator", None),
    ("italy_press_edition_2021.pdf", 468, (439, 18), LEGAL, 1, "Presidency administrative admitted-beneficiary list", 2021),
    ("italy_press_edition_2022.pdf", 327, (303, 48), LEGAL, 1, "Presidency administrative admitted-beneficiary list", 2022),
)


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def vat_checksum(value):
    if not isinstance(value, str) or re.fullmatch(r"[0-9]{11}", value) is None:
        return False
    subtotal = sum(int(c) if i % 2 == 0 else (int(c) * 2) % 10 + (int(c) * 2) // 10
                   for i, c in enumerate(value[:10]))
    return int(value[-1]) == (10 - subtotal % 10) % 10


def official_vat(payload):
    require(payload.get("countryCode") == "IT" and payload.get("vatNumber") == CODE and vat_checksum(CODE), "wrong typed VAT")
    require(payload.get("valid") is True, "VIES did not report positive validity")
    require(payload.get("name") == LEGAL, "different reported corporate name")
    registered = payload.get("requestDate")
    require(isinstance(registered, str) and registered.endswith("Z"), "VIES UTC date")
    when = datetime.fromisoformat(registered)
    require((when.year, when.month, when.day) == (2026, 12, 4), "unexpected validity observation day")
    return {"country": "IT", "namespace": "IT-VAT", "number": CODE, "legalNameAsReturned": LEGAL,
            "validAsReturned": True, "requestDateUtc": registered}


def pdf_text(raw):
    return subprocess.run(["pdftotext", "-layout", "-enc", "UTF-8", "-", "-"], input=raw, capture_output=True, check=True).stdout.decode()


def scan(text, page_count, expected_locator, expected_name, expected_cells):
    pages = text.split("\f")
    if pages[-1] == "":
        pages.pop()
    require(len(pages) == page_count, "PDF page count")
    name_hits, code_hits = {}, {}
    name_pattern = re.compile(r"\bSTAGO[ -]+ITALIA\b", re.I)
    number_pattern = re.compile(r"(?<!\w)" + CODE + r"(?!\w)")
    full_name_pattern = re.compile(r"\bSTAGO ITALIA S\.R\.L\.(?:\s*(?:-\s*)?UNIPERSONALE)?", re.I)
    for page_idx, page in enumerate(pages, 1):
        for row_idx, row in enumerate(page.splitlines(), 1):
            locator = (page_idx, row_idx)
            if name_pattern.search(row):
                name_hits[locator] = row
            if number_pattern.search(row):
                code_hits[locator] = row
    require(name_hits.keys() == code_hits.keys() == {expected_locator}, "bidirectional full-document same-row check")
    line = name_hits[expected_locator]
    names, numbers = full_name_pattern.findall(line), number_pattern.findall(line)
    require(names == [expected_name] and len(numbers) == expected_cells, "exact as-filed label or identifier column shape")
    return {"page": expected_locator[0], "pdftotextLayoutLine": expected_locator[1], "displayedName": names[0],
            "id": CODE, "identifierCellsInSameRow": len(numbers), "exactNameRows": len(name_hits), "exactIdRows": len(code_hits)}


def replay(directory):
    originals, pins = {}, []
    for path, url, size, sha, date in PINS:
        raw = (directory / path).read_bytes()
        require(len(raw) == size and hashlib.sha256(raw).hexdigest() == sha, "changed source: " + path)
        originals[path] = raw
        pins.append({"localFilename": path, "url": url, "bytes": size, "sha256": sha, "capturedUtc": date})
    spec = originals["vies_api.yaml"].decode()
    require("/check-vat-number:" in spec and "countryCode:" in spec and "vatNumber:" in spec, "documented VIES selector")
    facts = []
    for file, page_count, locator, name, cells, role, period in WITNESSES:
        text = pdf_text(originals[file])
        pages = text.split("\f")
        cover = " ".join(pages[0].split())
        if period:
            require(re.search(r"\banno\s+" + str(period) + r"\b", cover, re.I) is not None and
                    "Elenco dei soggetti ammessi" in cover, "published program year and list kind")
            headers = " ".join(pages[locator[0] - 1].splitlines()[:4]).casefold()
            require("codice fiscale" in headers and "denominazione" in headers, "Presidency typed fiscal column")
            namespaces = ["IT-CODICE-FISCALE"]
        else:
            require(re.search(r"Ragione sociale\s+Partita iva\s+Codice Fiscale", cover, re.I) is not None,
                    "ISPRA ordered VAT and fiscal column headers")
            namespaces = ["IT-VAT", "IT-CODICE-FISCALE"]
        fact = scan(text, page_count, locator, name, cells)
        fact["typedIdentifierCells"] = [{"namespace": n, "number": CODE} for n in namespaces]
        dates = {"programYear": period} if period else {"listedRecordDate": None, "cig": CIG}
        facts.append({"source": file, **fact, "asFiledRole": role, **dates})
    return {
        "schemaVersion": 1, "scope": "Stago Italia administrative tax-identifier cross-check; no device admissions",
        "sources": pins, "identity": official_vat(json.loads(originals["vies_exact.json"])), "selectedWitnesses": facts,
        "reconciliation": {"exactEntities": 1, "distinctHistoricalPublisherDocuments": 3, "historicalPublisherAuthorities": 2,
                           "sameRowNameToExactTypedIdentifierBothDirections": 3, "invitedOperatorRows": 1,
                           "admittedListRowsAcrossSeparateProgramYears": 2, "runtimeAdmissions": 0},
        "coverageBoundaries": [
            {"url": ISPRA, "result": "procedure page timed out once; not retried. No exact date of the invited list asserted"},
            {"system": "European Commission VIES", "query": {"countryCode": "IT", "vatNumber": CODE},
             "result": "point-in-time VAT validity and returned legal name only, not official incorporation/current company status"},
        ],
        "rights": "Credit ISPRA, Presidency of the Council of Ministers and European Commission/Italian VAT authority. Limited as-published corporate facts and locators only. No licence inferred for whole originals; none redistributed.",
        "limitations": [
            "Invitation does not establish bid, contract, award, performance or order. Inclusion on a Presidency list does not prove disbursement.",
            "Program years, VIES observation timestamp, and the undated invitation list are not interchangeable dates.",
            "No ownership, physical premises, manufacture, regulatory authorization, products, trade, payment, address or personal details projected.",
        ],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("retained_originals", type=Path)
    print(json.dumps(replay(parser.parse_args().retained_originals), ensure_ascii=False, indent=2))
