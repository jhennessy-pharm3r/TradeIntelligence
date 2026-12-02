"""Produce aggregate evidence disposition without emitting candidate identities or technical fields."""
import argparse
from collections import Counter, defaultdict
import csv
from datetime import date
from hashlib import sha256
from io import TextIOWrapper
import json
from pathlib import Path
import re
import subprocess
import unicodedata
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
UPSTREAM = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
RELEASE_REF = "d22564ec10d97ec7a0e204e6c05bbe0f71c3852a"
RELEASE_PATH = "public/data/release.json"
RELEASE = "ac39e06fb10e47ce14a5e444659dcc628f0b8eaf7f5fbfc928a5ae39bda4a644"
SDS_RECEIPT = "3d4c5674352bfe311b209f63bf2980c35c7893cb464a8b14904909c93a610990"
TFDA_PRIOR = "c557036857feb3690fa5f70fc4651db162c45e4f96a078343f404a39ea0ac306"
TFDA = "d15bca2326b94c937af84e4b9cbf4871e63fdde2e47323d1eee94d3c0059e502"
HISTORY = "data/regulated/stago_catalogue_history.json"
MASTER = "data/stago/catalogues/product_master.json"
SDS = "data/stago/sds/index.json"
PINS = {
    HISTORY: "01f73b3283f6dd9df7024a48916a4514c93fac0dc9a7fb80290184e8b072d811",
    MASTER: "3fdbaa23e1a42bd1549b090e989fda6d42895190c3c9a9e081607e719490fb33",
    SDS: "92bbf41c5ae7f61a143d8211902b87692243db8b3c4da44289a9d826788e5117",
}
REF = re.compile(r"[0-9]{5}")
FULL_LICENSE = re.compile(r"\S+[0-9]{6}號")
HARDWARE_LABELS = {"STA SATELLITE CUVETTES", "STA MINI REDUCER", "STA MAXI REDUCER"}
FILED_MANUFACTURER = "DIAGNOSTICA STAGO S.A.S."


def require(valid, reason):
    if not valid:
        raise ValueError(reason)


def pinned_json(blob, expected):
    require(sha256(blob).hexdigest() == expected, "Unexpected JSON bytes")
    return json.loads(blob)


def read_historical_release(root, historical_file=None):
    """Read the fixed historical bytes, never the checkout's working-tree release."""
    if historical_file is None:
        try:
            raw = subprocess.check_output(
                ["git", "-C", str(root), "show", f"{RELEASE_REF}:{RELEASE_PATH}"],
                stderr=subprocess.DEVNULL,
            )
        except (OSError, subprocess.CalledProcessError) as exc:
            raise ValueError("Historical release Git object is unavailable; fetch the pinned commit "
                             "or supply --historical-release with the exact archived bytes") from exc
    else:
        raw = historical_file.read_bytes()
    require(sha256(raw).hexdigest() == RELEASE, "Unexpected historical release SHA-256")
    return json.loads(raw)


def read_upstream(repo, path):
    blob = subprocess.check_output(["git", "-C", str(repo), "show", f"{UPSTREAM}:{path}"])
    return pinned_json(blob, PINS[path])


def catalogue_coverage(raw, rows, source_map):
    """Compare exact REF/byte/page source pointers, never inspect discovery names."""
    indexed = defaultdict(set)
    for claim in rows:
        ref, scope = claim["relatedKey"], claim["catalogueScope"]
        source = source_map[claim["sourceId"]]
        require(claim["originalId"] == ref and REF.fullmatch(ref)
                and source["accessMethod"] == "original-bytes" and source["sha256"]
                and scope["pdfPages"], "Out-of-scope released catalogue pointer")
        indexed[(source["sha256"], ref)].update(scope["pdfPages"])
    known_sources = {h for h, _ in indexed}
    dispositions = Counter()
    exact_ref_strings, candidate_ref_strings = set(), set()
    for item in raw:
        h, ref, page = (item[k] for k in ("source_pdf_sha256", "reference_number", "source_page"))
        require(isinstance(ref, str) and ref and isinstance(h, str)
                and re.fullmatch("[0-9a-f]{64}", h) and type(page) is int and page > 0,
                "Malformed candidate pointer")
        candidate_ref_strings.add(ref)
        if not REF.fullmatch(ref):
            dispositions["outsideReleasedExactRefFormatNoPromotion"] += 1
        elif page in indexed.get((h, ref), ()):
            dispositions["exactFileRefPageInRelease"] += 1
            exact_ref_strings.add(ref)
        elif (h, ref) in indexed:
            dispositions["sameFileAndRefDifferentPageNoPromotion"] += 1
        elif h in known_sources:
            dispositions["sameFileWithoutReleasedRefNoPromotion"] += 1
        else:
            dispositions["noReleasedOriginalFileMatchNoPromotion"] += 1
    return {
        "rows": len(raw), "distinctRefStrings": len(candidate_ref_strings),
        "distinctRefStringsWithExactPointer": len(exact_ref_strings),
        **{k: dispositions[k] for k in ("outsideReleasedExactRefFormatNoPromotion", "exactFileRefPageInRelease", "sameFileAndRefDifferentPageNoPromotion",
            "sameFileWithoutReleasedRefNoPromotion", "noReleasedOriginalFileMatchNoPromotion")},
    }


def sds_disposition(raw, historical):
    """The requested originals are not acquired; use only historical nontechnical access data."""
    records = raw["records"]
    refs = {r["catalogue_reference"] for r in records}
    require(len(refs) == historical["upstream"]["uniqueRefStrings"]
            and len(records) == historical["upstream"]["pointerRows"]
            and all(r["specific_SDS_url"] is None or r["specific_SDS_url"] == "" for r in records),
            "Unexpected upstream SDS pointer cohort")
    attempts = historical["lookup"]["probes"]
    targeted = {p["ref"] for p in attempts}
    return {
        "pointerRows": len(records), "distinctRefStrings": len(refs), "indexOriginalsHistoricallyVerified": len(historical["indexes"]),
        "frozenIndexDirectIndividualDocumentUrls": 0, "historicalLookupAttempts": len(attempts),
        "historicalLookup503": sum(p["http"] == 503 for p in attempts),
        "historicallyProbedExactStringsAcrossAllSelectors": len(targeted),
        "frozenIndexStringsExactlyProbed": len(refs & targeted),
        "controlStringsOutsideIndexExactlyProbed": len(targeted-refs),
        "notIndividuallyProbedByThatCheck": len(refs-targeted),
        "newProbes": 0, "verifiedIndividualOriginals": historical["lookup"]["individualOriginalsVerified"],
    }


def normalized_hardware_label(value):
    return " ".join(re.sub(r"[^A-Z0-9]+", " ", unicodedata.normalize("NFKC", value).upper()).split()).removeprefix("STAGO ")


def tfda_disposition(f, prior):
    with f.open("rb") as b:
        h = sha256()
        for chunk in iter(lambda: b.read(1 << 19), b""):
            h.update(chunk)
        require(h.hexdigest() == TFDA, "Unexpected Taiwan FDA archive SHA-256")
    with ZipFile(f) as z:
        require(z.namelist() == ["68_2.csv"] and z.getinfo("68_2.csv").date_time[:3] == (2026, 11, 30),
                "Unexpected Taiwan FDA member")
        with TextIOWrapper(z.open("68_2.csv"), encoding="utf-8-sig", newline="") as raw:
            reader = csv.reader(raw, strict=True)
            header = next(reader)
            require(len(set(header)) == len(header), "Invalid Taiwan FDA header")
            cols = [header.index(k) for k in ("許可證字號", "製造商名稱", "發證日期", "英文品名")]
            prior_ids = {item["licenceIdAsFiled"]: item for item in prior["records"]}
            all_rows = 0
            scoped = Counter()
            prior_physical = defaultdict(list)
            issue_days = defaultdict(set)
            hardware_rows = 0
            hardware_keys = set()
            for all_rows, row in enumerate(reader, 1):
                require(len(row) == len(header), "Malformed Taiwan FDA row")
                if row[cols[1]] != FILED_MANUFACTURER:
                    continue
                key, raw_date = row[cols[0]], row[cols[2]]
                require(FULL_LICENSE.fullmatch(key) and re.fullmatch(r"\d{4}/\d{2}/\d{2}", raw_date),
                        "Missing exact permit identity or published issue date")
                issue_days[key].add(date.fromisoformat(raw_date.replace("/", "-")))
                scoped[key] += 1
                if key in prior_ids:
                    require(row[cols[3]].rstrip("\r\n") == prior_ids[key]["englishLabelAsFiled"]
                            and raw_date == prior_ids[key]["issueDateAsFiled"], "Previously qualified instrument changed")
                    prior_physical[key].append((all_rows+1, reader.line_num))
                elif normalized_hardware_label(row[cols[3]]) in HARDWARE_LABELS:
                    # This is a closed name check; no REF/edition/material claim may follow even on a hit.
                    hardware_rows += 1
                    hardware_keys.add(key)
            require(set(prior_physical) == set(prior_ids), "Missing previously qualified exact keys")
            for key, locators in prior_physical.items():
                require(locators == [(x["logicalRecordIncludingHeader"], x["physicalLineAtEnd"])
                                     for x in prior_ids[key]["locators"]], "Previously qualified row locators changed")
            return {
                "allLogicalRowsIncludingOnlyData": all_rows,
                "exactReportedManufacturerRows": scoped.total(),
                "exactReportedManufacturerFullLicenseIds": len(scoped),
                "priorQualifiedInstrumentRows": sum(scoped[k] for k in prior_ids),
                "priorQualifiedInstrumentFullLicenseIds": len(prior_ids),
                "otherRowsUnassessedForAdmission": scoped.total()-sum(scoped[k] for k in prior_ids),
                "otherFullLicenseIdsUnassessedForAdmission": len(set(scoped)-set(prior_ids)),
                "fullLicenseIdsWithConflictingPrintedIssueDates": sum(len(days) != 1 for days in issue_days.values()),
                "closedHardwareLabelRowsOutsidePriorInstruments": hardware_rows,
                "closedHardwareLabelFullLicenseIdsOutsidePriorInstruments": len(hardware_keys),
                "newRecordsAdmitted": 0,
            }


def build(upstream, tfda_first, tfda_second, root=ROOT, *, historical_file=None):
    release = read_historical_release(root, historical_file)
    src = {s["id"]: s for s in release["sources"]}
    catalogue = [c for c in release["claims"] if c.get("catalogueScope")]
    inserts = [c for c in release["claims"] if c.get("insertScope")]
    require(all(src[c["sourceId"]]["accessMethod"] == "official-index"
                and src[c["sourceId"]]["sha256"] is None for c in inserts),
            "Unexpected previously adjudicated hardware evidence class")
    history, master, sds = (read_upstream(upstream, path) for path in (HISTORY, MASTER, SDS))
    old = pinned_json((root/"lanes/e-sds-coverage/receipt.json").read_bytes(), SDS_RECEIPT)
    prior = pinned_json((root/"lanes/d-j-tfda-instruments/runtime.json").read_bytes(), TFDA_PRIOR)
    a, b = (tfda_disposition(p, prior) for p in (tfda_first, tfda_second))
    require(a == b, "Independent originals do not reproduce the same administrative accounting")
    return {
        "schema": "product-material-evidence-disposition-1", "newCanonicalAdmissions": 0,
        "upstreamCommit": UPSTREAM, "upstreamFileFingerprints": PINS,
        "releaseSha256": RELEASE, "tfdaArchiveSha256": TFDA,
        "priorSdsReceiptSha256": SDS_RECEIPT, "priorTfdaProjectionSha256": TFDA_PRIOR,
        "catalogue": {
            "releasedExactCatalogueObservations": len(catalogue),
            "releasedCatalogueRefStrings": len({c["relatedKey"] for c in catalogue}),
            "datedDiscoveryRows": catalogue_coverage(history["records"], catalogue, src),
            "usMasterRows": catalogue_coverage(master["products"], catalogue, src),
        },
        "sds": sds_disposition(sds, old),
        "tfdaAdministrativeDisposition": a,
        "ordinaryHardware": {"previouslyAdmittedExactIndexedObservations": len(inserts),
                             "previouslyAdmittedIndexedSources": len({c["sourceId"] for c in inserts}),
                             "newOriginalDocumentsAdmitted": 0, "newMaterialObservationsAdmitted": 0},
    }


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--upstream", required=True, type=Path)
    p.add_argument("--tfda-first", required=True, type=Path)
    p.add_argument("--tfda-second", required=True, type=Path)
    p.add_argument("--historical-release", type=Path,
                   help="Exact archived release JSON; defaults to the pinned historical Git object")
    args = p.parse_args()
    result = build(args.upstream, args.tfda_first, args.tfda_second, historical_file=args.historical_release)
    require(result == json.loads((HERE/"receipt.json").read_text()), "Replay differs from tracked receipt")
    print("Exact catalogue, SDS, Taiwan and hardware scopes match; no row-level output")
