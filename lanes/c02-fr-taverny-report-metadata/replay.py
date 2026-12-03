"""Validate pinned official downloads; emit only reviewed administrative metadata."""

import argparse
from hashlib import sha256
from html import unescape
import json
from pathlib import Path
import re
import runpy
import subprocess

HERE = Path(__file__).resolve().parent
VISIT_DIR = HERE.parent / "fr-taverny-georisques-visit-metadata"
VISITS = runpy.run_path(str(VISIT_DIR / "replay.py"))
DETAIL = VISITS["DETAIL_URL"]
CGU = VISITS["CGU_URL"]
LICENCE = VISITS["LICENCE_URL"]
OPERATOR = VISITS["NAME"]
AIOT = VISITS["IDENTITY"]
SIRET = VISITS["SIRET"]
CONTROL = VISITS["OTHER"]
DETAIL_PIN = (46688, "79e7ec46b205facd36410f808cd3e226d1546cbe89b9e15d094c83d6716612ef")
PRIOR_VISITS_PIN = "549b8ae2330968d7050e930d3ac5697231430228b858bdf5735ea497340ae10d"
CGU_PINS = (
    (57679, "f70fec929d7e3e25b5d4c0070dec8c593ee979723cdc24e24592a45faf91375a"),
    (57679, "82be1677c50c0ff85b1cf8ef57ee308704061d2fd1001a2a062b9dcf9df7a617"),
)
PINS = {
    "2024-03-29": {
        "file": "report-2024.pdf",
        "size": 102295,
        "sha256": "40653f64087f43aea76c96b6e6ed9780eaa9272c9e16364eb5442b6d0d534d10",
        "reference": "ud95-2024-0322",
        "reportDate": "2024-04-22",
        "coverHeader": "Pontoise, le 22 avril 2024",
        "linkLabel": "2024-04-22-Diagnostica_Stago_RAP_INSP_georisques_0340",
        "linkDigest": "87c9fc30ee5037fd1a1983ca48b531520b9b33988d1fedd29c95a9aff8895f0d",
    },
    "2025-03-25": {
        "file": "report-2025.pdf",
        "size": 93789,
        "sha256": "c0f37c88f5b0e78f109b7b121e93907e75f730740aef072e7a02885c9b277aa0",
        "reference": "UD95-2025-270",
        "reportDate": "2025-04-24",
        "coverHeader": "Cergy-Pontoise, le 24/04/2025",
        "linkLabel": "2025-04-29-Diagnostica_Stago_RAP_INSP_GEORISQUE_0270",
        "linkDigest": "857c0e867deb1e42ab7a84cebf4b5dcf1cd1182d0af4df66a7424c88abb5b95f",
    },
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return sha256(data).hexdigest()


def pinned(data, allowed, name):
    require((len(data), digest(data)) in allowed, f"{name}: unapproved size or digest")
    return data


def verify_prior_visits(raw):
    require(digest(raw) == PRIOR_VISITS_PIN, "existing visit witness changed")
    receipt = json.loads(raw)
    prior = receipt["metadata"]
    require(prior["georisquesEstablishmentNumber"] == AIOT and prior["siretAsDisplayed"] == SIRET
            and sorted(item["visitDate"] for item in prior["visitsAsListed"]) == sorted(PINS)
            and receipt["negativeControl"]["separateSiret"] == CONTROL
            and receipt["negativeControl"]["linkedToGeorisquesRecord"] is False,
            "existing visit/control grain changed")


def verify_index(markup):
    actual_visits = VISITS["parse_detail"](markup)
    tables = re.findall(r"<table\b[^>]*>(.*?)</table>", markup, re.S)
    inspection = [
        table for table in tables
        if VISITS["visible"](table.split("</caption>", 1)[0]).strip()
        == f"Installations classées - {OPERATOR} - Inspections"
    ]
    require(len(inspection) == 1, "ambiguous inspection report table")
    bound = set()
    for row in re.findall(r"<tr\b[^>]*>(.*?)</tr>", inspection[0], re.S):
        cols = re.findall(r"<td\b[^>]*>(.*?)</td>", row, re.S)
        if not cols:
            continue
        visit = VISITS["visible"](cols[0])
        require(visit in PINS and visit not in bound, "unapproved or duplicate visit")
        link = re.findall(r'<a\s+href="([^"]+)"[^>]*>(.*?)</a>', cols[1], re.S)
        require(len(link) == 1, "missing or ambiguous official attachment")
        href, body = link[0]
        pin = PINS[visit]
        require(digest(unescape(href).encode()) == pin["linkDigest"]
                and VISITS["visible"](body) == pin["linkLabel"], "attachment linkage drift")
        bound.add(visit)
    require(bound == set(actual_visits) == set(PINS), "attachment cohort drift")


def verify_terms(markup):
    VISITS["check_cgu"](markup)
    text = VISITS["visible"](markup)
    require("appartenant à l’État" in text and "demande d'autorisation auprès de son propriétaire" in text,
            "state ownership/third-party caveat changed")


def verify_cover(text, visit, pin):
    norm = VISITS["norm"]
    cover = norm(text).replace("’", "'")
    date = "/".join(reversed(visit.split("-")))
    require(all(cover.count(marker) == 1 for marker in (
        pin["coverHeader"],
        "Rapport de l'Inspection des installations classées",
        f"Visite d'inspection du {date}",
        f"Références : {pin['reference']}",
    )), "wrong or ambiguous cover date/visit/report reference")
    require(re.search(rf"Code AIOT : {AIOT}(?!\d)", cover)
            and OPERATOR in cover and "95150 Taverny" in cover
            and not re.search(rf"Code AIOT : (?!{AIOT}\b)\d+", cover),
            "wrong or ambiguous printed inspection identity")


def historical_statement(text):
    line = VISITS["norm"](text).replace("’", "'")
    require(re.search(r"L'exploitant indique avoir notifié au Préfet la cessation "
                      r"de l'activité sur le site de Franconville en septembre 2023\.", line) is not None,
            "operator attribution, place or notification month drift")
    return {
        "loc": "2024 report, PDF p4",
        "scope": "operator statement recounted by agency; not regulator-confirmed overall closure",
        "place": "Franconville",
        "monthInReportedAccount": "2023-09",
        "exactNotificationDate": None,
        "claim": "The operator said it had notified the prefect about cessation of an activity at the Franconville site. September 2023 appears in that account; the underlying notice was not reviewed.",
        "exactActivityCessationDate": None,
        "independentFranconvilleFacilityIdentifier": None,
    }


def pdf_page(pdf_bytes, page_number):
    # Read exactly the checked bytes (no path re-open/race) and do not emit the source text.
    return subprocess.run(
        ["pdftotext", "-f", str(page_number), "-l", str(page_number), "-layout", "-", "-"],
        input=pdf_bytes, capture_output=True, check=True,
    ).stdout.decode()


def replay(inputs):
    detail = pinned((inputs / "detail.html").read_bytes(), (DETAIL_PIN,), "detail.html")
    cgu = pinned((inputs / "cgu.html").read_bytes(), CGU_PINS, "cgu.html")
    verify_prior_visits((VISIT_DIR / "receipt.json").read_bytes())
    verify_index(detail.decode())
    verify_terms(cgu.decode())
    reports = []
    statement = None
    for visit, pin in PINS.items():
        pdf = pinned((inputs / pin["file"]).read_bytes(), ((pin["size"], pin["sha256"]),), pin["file"])
        require(pdf.startswith(b"%PDF-"), f"{pin['file']}: unexpected source format")
        verify_cover(pdf_page(pdf, 1), visit, pin)
        if visit == "2024-03-29":
            statement = historical_statement(pdf_page(pdf, 4))
        reports.append({
            "evidenceId": f"fr-aiot-{AIOT}-report-{pin['reference'].lower()}",
            "publisherReferenceAsPrinted": pin["reference"],
            "existingVisitDateLink": visit,
            "reportDateAsPrinted": pin["reportDate"],
            "coverLocator": "PDF p1: issuing-office date, visit heading, reference and Code AIOT",
            "publisherIndexLocator": f"Inspections › {visit} › Rapport column",
            "attachmentLabel": pin["linkLabel"],
            "datePrefixOnAttachmentLabel": pin["linkLabel"][:10],
            "publicPostingDate": None,
            "lastPublisherUpdateDate": None,
            "sourceFile": pin["file"],
            "sourceByteLength": pin["size"],
            "sourceSha256": pin["sha256"],
            "authorFetchesWithIdenticalBytes": 2,
        })
    return {
        "schemaVersion": 1,
        "state": "repository-only candidate; not admitted to canonical data or Pages",
        "jurisdiction": "FR",
        "municipality": "Taverny",
        "operatorLabel": OPERATOR,
        "georisquesEstablishmentCode": AIOT,
        "siret": SIRET,
        "siretLocator": "Official establishment detail header, SIRET field; not printed on the report cover",
        "excludedNeighborSiret": CONTROL,
        "upstreamVisitEvidence": "lanes/fr-taverny-georisques-visit-metadata/receipt.json",
        "upstreamVisitEvidenceSha256": PRIOR_VISITS_PIN,
        "source": {
            "authority": "DRIEAT Île-de-France, Unité départementale du Val-d’Oise",
            "hostingPublisher": "French Ministry for the Ecological Transition, Géorisques",
            "indexUrl": DETAIL,
            "termsUrl": CGU,
            "licence": "Licence Ouverte 2.0, only the narrow state-authored public metadata and attributed paraphrase",
            "licenceUrl": LICENCE,
            "retrievedUtcDate": "2026-12-03",
            "indexLastPublisherUpdateDate": None,
            "indexCaptureFingerprints": [{"byteLength": DETAIL_PIN[0], "sha256": DETAIL_PIN[1]}],
            "termsCaptureFingerprints": [{"byteLength": size, "sha256": sha} for size, sha in CGU_PINS],
            "indexAuthorFetchesWithIdenticalBytes": 2,
            "termsAuthorFetches": 2,
        },
        "records": reports,
        "attributedHistoricalStatement": statement,
        "counts": {
            "indexedReportLinks": len(reports),
            "originalPdfReportsByteVerified": len(reports),
            "newDatedDocumentRecords": len(reports),
            "newVisitEventRows": 0,
            "existingVisitDatesCitedAsJoinKeys": len(reports),
            "neighborSiretExcluded": 1,
            "additionalCanonicalOrPublishedRows": 0,
        },
        "limitations": [
            "No report bodies, technical content, correspondence, or personal information retained.",
            "Publisher label prefix does not establish posting, signing, or update date.",
            "No current activity or closure, compliance, physical-site, FEI, ownership, movement or coverage conclusion.",
            "No additional inspections are inferred and the existing two visits are not counted again.",
        ],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("originals", type=Path, help="Directory containing the named official originals")
    parser.add_argument("--check", type=Path, help="Compare stable scoped output to the recorded receipt")
    args = parser.parse_args()
    result = (json.dumps(replay(args.originals), indent=2, ensure_ascii=False) + "\n").encode()
    if args.check is not None:
        require(result == args.check.read_bytes(), "receipt does not match exact replay")
        print(f"Verified {len(PINS)} original reports; no new visit events.")
    else:
        print(result.decode(), end="")


if __name__ == "__main__":
    main()
