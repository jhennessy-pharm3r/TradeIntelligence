"""Reconcile a frozen index inventory and attest only broad physical accessory materials."""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

HERE = Path(__file__).resolve().parent
INDEX_COMMIT = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
INDEX_PATH = "data/stago/sds/index.json"
INDEX_SHA = "92bbf41c5ae7f61a143d8211902b87692243db8b3c4da44289a9d826788e5117"
SOURCES = {"stago_2025": (("2025-12-16", (49, 14))),
           "biocytex_2023": (("2023-04-27", (44, 11)))}
# Five passive physical accessories, selected before searching; stable local
# observations, not a claim of cross-edition device, regulator or market identity.
ACCESSORIES = {"00741": ("sample container", "plastic", (7, 12, 15)),
               "00760": ("micro reducer", "plastic", (7, 12)),
               "00797": ("mini reducer", "plastic", (7, 12, 15)),
               "00801": ("maxi reducer", "plastic", (7, 12, 15)),
               "00802": ("microcup", "glass", (7, 12, 15))}
DOCUMENTS = (
    {"id": "stago-corporate-catalogue-2024-05", "file": "stago-corporate-2024.pdf",
     "title": "Catalogue", "editionMonth": "2024-05", "hostScope": "Corporate website",
     "url": "https://www.stago.com/sites/default/files/2024-06/Stago-catalogue-2024-English-version.pdf",
     "rightsNoticeUrl": "https://www.stago.com/additional-topics/disclaimer/",
     "sha256": "e498639526bd79ea5fd3285b030ea8353657f8764cccc21af951102f96756953",
     "bytes": 5473321},
    {"id": "stago-swiss-host-catalogue-2022-07", "file": "stago-swiss-host-2022.pdf",
     "title": "Catalogue", "editionMonth": "2022-07", "hostScope": "Swiss website",
     "url": "https://webch.stago.com/sites/stago_ch/files/2022-12/Stago-Katalog-English-2022.pdf",
     "rightsNoticeUrl": "https://webch.stago.com/fr/rubriques-complementaires/mentions-legales/",
     "sha256": "9a103e45b37912340b8ecdb8a9b4d1eb54ff6bb6818ab53dc96f64265eaf0965",
     "bytes": 5502508},
)


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def summarize_index(rows, source_lists):
    """No product/title, row identifiers, values, or lookup arguments leave this function."""
    fingerprints = {entry["source"]["id"]: entry for entry in source_lists}
    require(len(fingerprints) == len(source_lists) == 2 and fingerprints.keys() == SOURCES.keys(),
            "unexpected SDS index sources")
    refs_by_source = {key: set() for key in SOURCES}
    page_counts = Counter()
    suffixed_counts = Counter()
    suffixed_refs = set()
    for row in rows:
        key = row.get("document_source_id")
        page = row.get("source_pdf_page")
        ref = row.get("catalogue_reference")
        require(key in SOURCES and type(page) is int and page in (1, 2)
                and isinstance(ref, str) and re.fullmatch(r"[0-9]{5}(?:US)?", ref),
                "bad index pointer identity")
        doc = fingerprints[key]
        require(row["source_pdf_url"] == doc["source"]["url"]
                and row["source_pdf_sha256"] == doc["pdf_sha256"]
                and row["source_list_revision_date"] == SOURCES[key][0]
                and row["evidence_type"] == "manufacturer_hazardous_kit_SDS_inventory",
                "inconsistent source lineage")
        require(row["specific_SDS_url"] is None and row["SDS_downloaded"] is False,
                "individual access changed; review separately")
        require(row["CAS"] is None and row["substance_composition_extracted"] is False
                and row["regulated_material_presence_verified"] is False, "unexpected evidence scope")
        require(ref not in refs_by_source[key], "duplicate pointer in original index")
        refs_by_source[key].add(ref)
        page_counts[key, page] += 1
        if ref.endswith("US"):
            suffixed_refs.add(ref)
            suffixed_counts[key] += 1
    a, b = refs_by_source.values()
    require((len(rows), len(a | b), len(a & b), len(a - b), len(b - a), len(suffixed_refs))
            == (118, 73, 45, 18, 10, 5), "pinned inventory did not reconcile")
    sources = []
    for key, (revision, expected) in SOURCES.items():
        counts = [page_counts[key, n] for n in (1, 2)]
        require(tuple(counts) == expected, "index page allocation changed")
        sources.append({
            "id": key, "indexDate": revision, "pointerRows": sum(counts),
            "pages": [{"page": i, "pointerRows": v} for i, v in enumerate(counts, 1)],
            "suffixUsRows": suffixed_counts[key], "sourceType": "manufacturer-index-pointer",
            "marketStatus": "not-established",
        })
    require(sum(suffixed_counts.values()) == 8, "unexpected suffix distribution")
    return {
        "upstream": {"commit": INDEX_COMMIT, "path": INDEX_PATH, "sha256": INDEX_SHA},
        "pointerRows": 118, "distinctExactStrings": 73, "sameStringInBoth": 45,
        "stagoOnlyStrings": 18, "biocytexOnlyStrings": 10,
        "suffixUsRows": 8, "suffixUsDistinctStrings": 5,
        "directIndividualUrls": 0, "individualOriginalsInInventory": 0, "indexes": sources,
    }


def index_replay(upstream):
    raw = subprocess.check_output(["git", "-C", upstream, "show", INDEX_COMMIT + ":" + INDEX_PATH])
    require(sha256(raw).hexdigest() == INDEX_SHA, "changed upstream inventory bytes")
    index = json.loads(raw)
    return summarize_index(index["records"], index["source_lists"])


def classify(ref, lines, location):
    """Text-only cue test, scoped to an allowlisted line and never returning source content."""
    matches = [i for i, line in enumerate(lines) if re.match(r"\s*" + ref + r"\s+", line)]
    if not matches:
        return None
    require(len(matches) == 1, f"{location}/{ref}: ambiguous REF row")
    i = matches[0]
    before = lines[:i]
    anchor = [j for j, line in enumerate(before) if line.strip() == "Disposables"]
    require(len(anchor) == 1, f"{location}/{ref}: missing exact Disposables section")
    after = lines[anchor[0] + 1:i]
    require(i - anchor[0] < 80 and not any("Spare parts" in t or "To order" in t for t in after),
            f"{location}/{ref}: REF escaped the Disposables block")
    # The cups' cells wrap onto the next line; for all other REF values only use
    # the exact REF row. Patterns deliberately stop at broad nontechnical classes.
    cell = lines[i + 1].strip() if ref == "00741" else lines[i].split(ref, 1)[1].strip()
    if ref == "00802":
        cue = re.match(r"Microtubes\s+in\s+\w+\s+glass\b", cell, flags=re.I)
        return "glass" if cue else None
    cue = re.match(r"Plastic\s+(?:cups|chimneys)\b", cell, flags=re.I)
    return "plastic" if cue else None


def catalogue_replay(originals):
    documents, records = [], []
    for expected in DOCUMENTS:
        path = originals / expected["file"]
        raw = path.read_bytes()
        require(raw.startswith(b"%PDF-") and len(raw) == expected["bytes"]
                and sha256(raw).hexdigest() == expected["sha256"],
                f"{path.name}: original fingerprint not verified")
        info = subprocess.check_output(["pdfinfo", str(path)], text=True)
        require(re.search(r"(?m)^Pages:\s+76\s*$", info), f"{path.name}: unexpected page count")
        def text(*args):
            return subprocess.check_output(["pdftotext", "-layout", *args, str(path), "-"],
                                           text=True, stderr=subprocess.DEVNULL)
        colophon = text("-f", "76", "-l", "76")
        year, month = expected["editionMonth"].split("-")
        require(re.search(r"All rights reserved.*" + month + "/" + year + r"\s+-\s+Ref\. 27902\b",
                          colophon), f"{path.name}: edition and rights statement changed")
        # Scan REF-row starts for all pages, not just preselected positive pages.
        # Discard page text immediately; no content is persisted or returned.
        pages = text().split("\f")
        require(len(pages) == 77 and not pages[-1].strip(), "PDF page boundary mismatch")
        for ref, (role, material, expected_pages) in ACCESSORIES.items():
            matched = []
            for i, page in enumerate(pages[:-1], 1):
                result = classify(ref, page.splitlines(), f"{path.name}:p{i}")
                if result:
                    require(result == material, f"{path.name}/{ref}: changed material")
                    matched.append(i)
            require(tuple(matched) == expected_pages, f"{path.name}/{ref}: changed exact REF/locator coverage")
            records.append({"id": f"material-observation:{expected['id']}:{ref}",
                            "sourceDocumentId": expected["id"], "ref": ref,
                            "grain": "exact-printed-ref-per-edition",
                            "role": role, "material": material, "pdfPages": matched,
                            "section": "Disposables", "market": None})
        safe_document = {key: value for key, value in expected.items() if key != "file"}
        documents.append({**safe_document, "publisher": "Diagnostica Stago", "language": "English",
                          "pageCount": 76, "editionLocator": "PDF page 76",
                          "accessStatus": "original-bytes-verified",
                          "reuseStatus": "all-rights-reserved-no-source-reproduction",
                          "market": None})
    return {"schemaVersion": 1, "observedOn": "2026-12-02", "documents": documents,
            "records": records, "selectedEditionRefPairs": 10, "verifiedEditionRefPairs": len(records),
            "uniqueExactRefs": len(ACCESSORIES),
            "verifiedPageOccurrences": sum(len(r["pdfPages"]) for r in records),
            "unresolvedEditionRefPairs": 10 - len(records), "rejectedEditionRefPairs": 0,
            "runtimeAdmission": "pending-independent-rights-and-evidence-review"}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--upstream", required=True)
    cli.add_argument("--catalogues", type=Path, required=True)
    cli.add_argument("--write", action="store_true", help="Refresh tracked JSON only after reviewing exact inputs")
    args = cli.parse_args()
    products, index = catalogue_replay(args.catalogues), index_replay(args.upstream)
    for path, receipt in ((HERE / "material-observations.json", products),
                          (HERE.parents[1] / "src" / "sds-index-pointer-breakdown.json", index)):
        if args.write:
            path.write_text(json.dumps(receipt, indent=2) + "\n", encoding="utf-8")
        else:
            require(json.loads(path.read_text(encoding="utf-8")) == receipt, f"tracked receipt changed: {path.name}")
    print(json.dumps({"indexPointerRows": index["pointerRows"], "indexDistinctStrings": index["distinctExactStrings"],
                      "catalogueOriginals": len(products["documents"]),
                      "verifiedMaterialEditionRefPairs": products["verifiedEditionRefPairs"],
                      "verifiedPageOccurrences": products["verifiedPageOccurrences"]}))


if __name__ == "__main__":
    main()
