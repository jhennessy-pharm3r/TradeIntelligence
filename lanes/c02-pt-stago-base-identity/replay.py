"""Offline two-way reconciliation of corporate name and Portuguese NIF."""
import argparse
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
import subprocess
from zipfile import ZipFile

import openpyxl

SOURCE_NAME = "STAGO PORTUGAL,UNIPESSOAL,LDA"
PRIMARY = "509952976"
HELD = "506927288"
BASE = "https://www.base.gov.pt/Base4/pt/resultados/"
METADATA = "https://dados.gov.pt/api/1/datasets/contratos-publicos-portal-base-impic-entidades/"
RESOURCE = "https://dados.gov.pt/s/resources/contratos-publicos-portal-base-impic-entidades/20261129-145506-54c080e9/entidades.xlsx"
REGISTRY = "https://publicacoes.mj.pt/Pesquisa.aspx"
NOTICE = BASE + "?ext=.pdf&id=2311812&type=doc_documentos"
GAZETTE = "https://files.diariodarepublica.pt/2s/2006/11/220000000/2561325686.pdf"
PINS = (
    ("metadata.json", METADATA, 6294, "ffb96a7e331a06c8d3d6c685699e2a698f4348e8b386f37a8351ce95020047ce", "2026-12-04T14:56:14Z"),
    ("entities.xlsx", RESOURCE, 14355376, "6f8b00d989336eff6b5b5bca6fd34c08b8d53d0674c2a3ba3eb98f00793ad663", "2026-12-04T14:56:24Z"),
    ("notice_2311812.pdf", NOTICE, 325223, "88b67a80c6321b7dd4f8fba69518f0e7ae5f75a706c801f1c3e4467e790c2335", "2026-12-04T14:56:59Z"),
    ("registry_form.html", REGISTRY, 32646, "b776520eddc6780c19e04f38f1e7396d6f6f8c4d7e901170281633b19b040e96", "2026-12-04T14:57:53Z"),
    ("gazette_2006.pdf", GAZETTE, 1061039, "8e3532eaf2c6a961c0cf6b30270f99dcc126e3664e5365c37e75cc0a737d8dfc", "2026-12-04T14:58:07Z"),
)
HEADER = ("nifEntidade", "desigEntidade", "numContratos", "totAdjudicatario", "totValorContratIni",
          "totAdjudicante", "totAdjudicanteValorContratIni", "descPais", "AliasPais")


def require(ok, text):
    if not ok:
        raise ValueError(text)


def file_source(raw):
    doc = json.loads(raw)
    require(doc["license"] == "other-pd" and doc["organization"]["name"].startswith("IMPIC"), "dataset licence/publisher")
    rows = [r for r in doc["resources"] if r["url"] == RESOURCE and r["format"] == "xlsx"]
    require(len(rows) == 1 and rows[0]["id"] == "fff99122-a6f7-40b1-8787-21a1b4e324eb" and rows[0]["filesize"] == 14355376, "resource identity")
    return {"dataset": doc["title"], "organization": doc["organization"]["name"], "catalogueLicence": doc["license"],
            "resourceId": rows[0]["id"], "resourceModifiedAsShown": rows[0]["last_modified"], "workbook": "Sheet1"}


def normalized_name(text):
    # Not synonyms or fuzzy matching: only case/spacing and comma padding.
    return re.sub(r"\s*,\s*", ",", " ".join(text.split())).upper() if isinstance(text, str) else ""


def valid_nif(value):
    if not isinstance(value, str) or re.fullmatch("[0-9]{9}", value) is None:
        return False
    digit = 11 - sum(int(x) * weight for x, weight in zip(value, range(9, 1, -1))) % 11
    return int(value[-1]) == (digit if digit < 10 else 0)


def reconcile_rows(rows):
    require(next(rows) == HEADER, "exact IMPIC workbook header")
    by_name, by_key, n = {}, {}, 0
    for n, r in enumerate(rows, 1):
        key, name = r[:2]
        name_match = normalized_name(name) == SOURCE_NAME
        key_match = key in (PRIMARY, HELD)
        if not (name_match or key_match):
            continue
        require(type(key) is str and valid_nif(key), "selected NIF check digit")
        require(all(type(r[i]) is int and r[i] >= 0 for i in (2, 3, 5)), "source role totals")
        require((r[7], r[8]) == ("Portugal", "PRT"), "country label scope")
        selected = {"worksheetRow": n + 1, "nif": key, "nameAsPrinted": name.rstrip(), "sourceContractCount": r[2],
                    "sourceAwardeeCount": r[3], "sourceContractingAuthorityCount": r[5]}
        if name_match:
            by_name[n] = selected
        if key_match:
            by_key[n] = selected
    require(by_name == by_key and len(by_name) == 2, "forward/reverse name and exact-key sets differ")
    obs = {row["nif"]: row for row in by_name.values()}
    require(len(obs) == 2 and set(obs) == {PRIMARY, HELD}, "two unique selected NIFs")
    return n, obs


def pdfpage(raw, index):
    return subprocess.run(["pdftotext", "-layout", "-f", str(index), "-l", str(index), "-enc", "UTF-8", "-", "-"],
                          input=raw, capture_output=True, check=True).stdout.decode()


def admin_notice(page):
    page = " ".join(page.split())
    require(re.search(r"\bAD\s*1158[–/-]2025\b", page, re.I) is not None, "document procedure")
    require(re.search(r"(?is)Stago Portugal\W+Unipessoal\W+Lda.{0,320}?509\s*952\s*976.{0,330}?segund[oa]\s+outorgante", page) is not None, "name/NIF second party block")
    require(not re.search(r"\b506\s*927\s*288\b", page), "different exact NIF absent from party witness")
    require(re.search(r"(?i)deliberação do Conselho de Administração do primeiro outorgante, em reunião de\s+03 de abril de 2025", page) is not None, "first party board meeting date")
    return {"baseDocumentId": "2311812", "page": 1, "procedure": "AD 1158-2025", "nif": PRIMARY,
            "roleAsPrinted": "Segundo Outorgante", "firstPartyBoardMeetingDate": "2025-04-03"}


def control(page):
    matching = [line for line in page.splitlines() if re.search(r"\b506\s*927\s*288\b", line)]
    require(len(matching) == 1 and "CSP-COMERCIO" in matching[0] and "STAGO" not in matching[0].upper(), "different historical legal-name control")
    return {"nif": HELD, "gazetteIssue": "Diário da República II 220/2006",
            "publicationDate": "2006-11-15", "listingNumber": "208/2006", "pdfPage": 26,
            "interpretation": "same number printed against a different historical name, not continuity or its absence"}


def replay(path):
    sources, originals = [], {}
    for f, url, size, sha, when in PINS:
        raw = (path / f).read_bytes()
        require(len(raw) == size and hashlib.sha256(raw).hexdigest() == sha, "publisher original drift: " + f)
        sources.append({"file": f, "url": url, "bytes": size, "sha256": sha, "capturedUtc": when})
        originals[f] = raw
    info = file_source(originals["metadata.json"])
    with ZipFile(BytesIO(originals["entities.xlsx"])) as z:
        require(z.testzip() is None, "XLSX CRC drift")
    wb = openpyxl.load_workbook(BytesIO(originals["entities.xlsx"]), read_only=True, data_only=True)
    try:
        require(wb.sheetnames == ["Sheet1"], "workbook shape")
        examined, exact = reconcile_rows(iter(wb["Sheet1"].values))
    finally:
        wb.close()
    require(examined == 218401 and (exact[PRIMARY]["sourceAwardeeCount"], exact[HELD]["sourceAwardeeCount"]) == (331, 7), "vintage dataset count drift")
    notice = admin_notice(pdfpage(originals["notice_2311812.pdf"], 1))
    older = control(pdfpage(originals["gazette_2006.pdf"], 26))
    require(b"NoBotExtender" in originals["registry_form.html"], "registry observable search control")
    return {
        "schemaVersion": 1, "scope": "One corroborated Stago administrative supplier identity; one conflicting number held.",
        "sources": sources, "entityInventory": info,
        "coverage": {"worksheetRowsScreened": examined, "sameNameRows": 2, "exactKeyRows": 2,
                     "concordantStagoIdentities": 1, "historicalConflictingKeyRowsHeld": 1, "runtimeAdmissions": 0},
        "corroborated": {**exact[PRIMARY], "partyRoleWitness": notice},
        "held": {**exact[HELD], "historicalNameControl": older,
                 "reason": "distinct NIF with different historic legal label, no identifier-history bridge; do not attribute its seven awardee rows to Stago"},
        "accessBoundaries": [
            {"url": REGISTRY, "status": "public form exposes anti-automation control; no submissions or bypass attempted"},
            {"url": BASE + "?ext=.pdf&id=2464946&type=doc_documentos", "status": "original transfer timed out once; not retried"},
        ],
        "sourceBoundaries": [
            "Workbook is an administrative aggregation attributed to Portugal IMPIC / Portal BASE; other-pd catalogue licence applies to this resource, not the tender PDF or register source.",
            "Workbook counts are source-reported aggregates under the two keys, not unique completed contracts, deliveries or shipments. Counts are not added.",
            "PDF used at its exact first-page administrative party locator only; 2025 date is a board meeting date, not signature, implementation or delivery.",
            "No party officials, addresses, filing texts, monetary values, technical product, manufacturer, operating site, legal ownership or transaction proof.",
        ],
    }


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("retained_originals", type=Path)
    print(json.dumps(replay(cli.parse_args().retained_originals), ensure_ascii=False, indent=2))
