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


def verify_document_fingerprints(originals):
    """Verify bibliography fingerprints only; never open or extract page text."""
    for expected in DOCUMENTS:
        path = originals / expected["file"]
        raw = path.read_bytes()
        require(raw.startswith(b"%PDF-") and len(raw) == expected["bytes"]
                and sha256(raw).hexdigest() == expected["sha256"],
                f"{path.name}: original fingerprint not verified")
    return len(DOCUMENTS)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--upstream", required=True)
    cli.add_argument("--catalogues", type=Path, help="Optional: verify already-retained original byte fingerprints")
    cli.add_argument("--write", action="store_true", help="Refresh the tracked index aggregate only after input review")
    args = cli.parse_args()
    index = index_replay(args.upstream)
    path = HERE.parents[1] / "src" / "sds-index-pointer-breakdown.json"
    if args.write:
        path.write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8")
    else:
        require(json.loads(path.read_text(encoding="utf-8")) == index, f"tracked receipt changed: {path.name}")
    result = {"indexPointerRows": index["pointerRows"], "indexDistinctStrings": index["distinctExactStrings"]}
    if args.catalogues:
        result["existingOriginalCatalogueFingerprints"] = verify_document_fingerprints(args.catalogues)
    print(json.dumps(result))


if __name__ == "__main__":
    main()
