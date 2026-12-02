"""Replay one exact REF/name row from a manufacturer catalogue, with immutable comparison inputs."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

REF = "87509"
NAME = "Instrument Transfer Module"
EDITION_KEY = "ca-2025"
SOURCE_URL = "https://webca.stago.com/sites/stago_ca/files/2025-04/SCL%20Product%20Catalog_0.pdf"
PDF_SHA = "6770aa7451821724fe112bfdfff9f8e706adcfc826ff89fb82999a8744b36341"
PDF_BYTES = 14283619
PDF_PAGES = 55
ROW_PAGE = 8
COMPARATOR_COMMIT = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
COMPARATOR_PATH = "data/regulated/stago_catalogue_history.json"
COMPARATOR_SHA = "01f73b3283f6dd9df7024a48916a4514c93fac0dc9a7fb80290184e8b072d811"
ADMITTED_COMMIT = "d618bf755530950490c2c85b0cf395c765d1228a"
ADMITTED_PATH = "public/data/release.json"
ADMITTED_SHA = "ac39e06fb10e47ce14a5e444659dcc628f0b8eaf7f5fbfc928a5ae39bda4a644"


def check(condition, reason):
    if not condition:
        raise ValueError(reason)


def checked_json(data: bytes, sha256: str):
    check(hashlib.sha256(data).hexdigest() == sha256, "Comparison input bytes changed")
    return json.loads(data)


def verify_comparison(history: dict, admitted: dict) -> tuple[int, list[str]]:
    editions = [x for x in history["editions"] if x["edition_id"] == EDITION_KEY]
    check(len(editions) == 1, "Missing or duplicated comparator edition")
    e = editions[0]
    check((e["source_url"], e["source_pdf_sha256"], e["source_bytes"], e["source_pages"]) ==
          (SOURCE_URL, PDF_SHA, PDF_BYTES, 29), "Comparator provenance changed")
    check(history["candidate_count"] == len(history["records"]) == 564, "Comparator denominator changed")
    selections = [r for r in history["records"] if r["edition_id"] == EDITION_KEY and r["reference_number"] == REF]
    check(len(selections) == 1, "Missing or duplicated comparator pair")
    r = selections[0]
    check((r["source_url"], r["source_pdf_sha256"], r["source_page"], r["product_name"], r["source_year"],
           r["source_text_pair_match"], r["within_edition_name_conflict"]) ==
          (SOURCE_URL, PDF_SHA, ROW_PAGE, NAME, 2025, True, False), "Comparator pair changed")
    catalogues = [r for r in admitted["claims"] if r.get("catalogueScope")]
    check(len(catalogues) == 57 and len({r["originalId"] for r in catalogues}) == 30, "Unexpected admitted cohort")
    sources = {s["id"]: s for s in admitted["sources"]}
    pairs = [r for r in catalogues if r["originalId"] == REF]
    check(sorted(r["sourceId"] for r in pairs) == ["doc-de-na", "doc-de-us-hosted-2024"]
          and not any(s["url"] == SOURCE_URL or s["sha256"] == PDF_SHA for s in sources.values()),
          "Candidate would duplicate an admitted catalogue source or change the prior cohort")
    check(all(r["jurisdiction"] is None for r in pairs), "Unexpected jurisdiction in admitted cohort")
    return e["source_pages"], sorted(r["id"] for r in pairs)


def verify_row(text: str) -> None:
    lines = text.replace("\x07", " ").splitlines()
    headings = [i for i, line in enumerate(lines) if line.strip() == "To order"]
    pat = re.compile(r"^\s*87509\s+Instrument\s+Transfer\s+Module\s*$")
    row = [i for i, line in enumerate(lines) if re.match(r"^\s*87509(?:\s|$)", line)]
    check(len(headings) == len(row) == 1 and 0 < row[0] - headings[0] <= 12 and pat.fullmatch(lines[row[0]]),
          "Expected one exact selected REF/designation line under the reviewed order header")


def verify_pdf(pdf: Path):
    b = pdf.read_bytes()
    check(len(b) == PDF_BYTES and b.startswith(b"%PDF-") and hashlib.sha256(b).hexdigest() == PDF_SHA,
          "Manufacturer original does not match reviewed bytes")
    info = subprocess.check_output(["pdfinfo", "-rawdates", str(pdf)], encoding="utf-8")
    check(re.search(r"(?m)^Pages:\s+55\s*$", info) and
          re.search(r"(?m)^CreationDate:\s+D:20250214122906-05'00'\s*$", info),
          "Expected manufacturer PDF page count and embedded creation time")
    def extract(page):
        return subprocess.check_output(["pdftotext", "-f", str(page), "-l", str(page), "-layout", str(pdf), "-"],
                                       encoding="utf-8")
    check(re.search(r"(?m)^\s*Catalog\s+1\s*$", extract(1)), "Expected title Catalog on PDF cover")
    verify_row(extract(ROW_PAGE))


def replay(pdf: Path, upstream_data: bytes, admitted_data: bytes) -> dict:
    reported_count, prior_ids = verify_comparison(checked_json(upstream_data, COMPARATOR_SHA),
                                                  checked_json(admitted_data, ADMITTED_SHA))
    verify_pdf(pdf)
    return {
        "schema": "stago-ca-hosted-catalogue-label-2025-v1",
        "capturedOnUtc": "2026-12-02",
        "publisher": "Stago",
        "source": {
            "url": SOURCE_URL, "sha256": PDF_SHA, "bytes": PDF_BYTES,
            "physicalPages": PDF_PAGES, "bibliographicTitleOnCover": "Catalog",
            "labelledHostScope": "Stago Canada-hosted copy", "language": "English",
            "editionKeyFromComparator": EDITION_KEY, "embeddedCreationDate": "2025-02-14",
            "printedEditionDateVerified": None,
        },
        "row": {"referenceAsPrinted": REF, "designationAsPrinted": NAME,
                "physicalPdfPage": ROW_PAGE, "sourceLocation": "To order table, exact REF/name line"},
        "comparison": {
            "upstream": {"commit": COMPARATOR_COMMIT, "path": COMPARATOR_PATH, "sha256": COMPARATOR_SHA,
                         "allEditionCandidates": 564, "comparatorEditionPageCount": reported_count},
            "admitted": {"commit": ADMITTED_COMMIT, "path": ADMITTED_PATH, "sha256": ADMITTED_SHA,
                         "allCatalogueEditionObservations": 57, "allDistinctRefsInScope": 30, "priorClaimsForRef": prior_ids},
            "selectedNewEditionPairsVerified": 1,
        },
        "limits": [
            "The comparator reports 29 pages for the same PDF hash. The two checked originals each contain 55 physical pages. The reason for the comparator discrepancy was not established; only physical page 8 was checked for the selected item.",
            "Year key is from the frozen comparator and consistent with embedded file metadata. Host, metadata and path do not establish a printed edition date, geographic sales rights or availability.",
            "Exact REF/name is an administrative observation within this source, not model equivalence, current product status, device authorization, facility or trade information.",
        ],
    }


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--pdf", type=Path, required=True)
    p.add_argument("--upstream", required=True)
    p.add_argument("--admitted", type=Path, required=True)
    args = p.parse_args()
    raw = subprocess.check_output(["git", "-C", args.upstream, "show", COMPARATOR_COMMIT + ":" + COMPARATOR_PATH])
    print(json.dumps(replay(args.pdf, raw, args.admitted.read_bytes()), ensure_ascii=False, indent=2))
