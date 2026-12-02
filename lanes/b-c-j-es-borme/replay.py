"""Replay one historical Barcelona BORME office correction from pinned originals."""
import argparse
from hashlib import sha256
from html import unescape
import json
import os
from pathlib import Path
import re
import subprocess

STEM = "https://www.boe.es/borme/dias/"
PUBLISHER = "Agencia Estatal Boletín Oficial del Estado"
RIGHTS_URL = "https://www.boe.es/informacion/aviso_legal/index.php?lang=es"
ATTRIBUTION = "Basado en datos de la Agencia Estatal Boletín Oficial del Estado"
ROSTER = {"commit": "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf",
          "path": "data/stago/facility_registry.json",
          "sha256": "1683bf718570305bf22a6d6c8e56eeb71cc433b3db613312a723ee9227cde997"}
NAME = "DIAGNOSTICA STAGO SL."
SHEET = "H B 414823"
SPECS = (
    {"cve": "BORME-A-2011-216-08", "issueNumber": "216", "physicalPage": 12, "printedPage": "64296",
     "publicationHeader": "Martes 15 de noviembre de 2011", "publishedOn": "2011-11-15", "noticeNumber": "451417",
     "entryNumber": "10", "entryDatePrinted": "31.10.11", "recordedOn": "2011-10-31",
     "bytes": 348143, "sha256": "8a2792043816cb07bca1710138d769fee5f9a25322b049c1b6ad4038e0eca9c0"},
    {"cve": "BORME-A-2012-3-08", "issueNumber": "3", "physicalPage": 2, "printedPage": "542",
     "publicationHeader": "Miércoles 4 de enero de 2012", "publishedOn": "2012-01-04", "noticeNumber": "4990",
     "entryNumber": "12", "entryDatePrinted": "22.12.11", "recordedOn": "2011-12-22",
     "bytes": 330440, "sha256": "0e7a4cb6badcd6f1f5e804cfdeea0893c1a6de376637814e1f7ec2e212fa3ad1"},
)
RIGHTS_PIN = (36293, "744fcb66dc62e4d438e4b406d3e2efd829f74b855f8a685d1f6bf90e31429989")
ADDRESS = "EDIFICIO TORRE INBISA DE LA PLAZA EUROPA, 9-11, L'HOSPITALET DE LLOBREGAT"


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(raw):
    return sha256(raw).hexdigest()


def verify_pin(raw, length, sha, label):
    require(len(raw) == length and digest(raw) == sha, "original pin changed: " + label)


def verify_roster(raw):
    require(digest(raw) == ROSTER["sha256"], "frozen roster pin changed")
    rows = json.loads(raw)["facilities"]
    found = [(i, r["country"], r["evidence_class"]) for i, r in enumerate(rows, 1) if r["id"] == "STAGO-036"]
    require(len(rows) == 41 and found == [(36, "ES", "official_site")], "not the exact non-seed roster lead")


def squash(s):
    return " ".join(s.split())


def verify_rights(raw):
    verify_pin(raw, *RIGHTS_PIN, "AEBOE reuse terms")
    text = squash(unescape(re.sub(r"<[^>]+>", " ", raw.decode("utf-8"))))
    for fragment in (
        "se aplican con carácter general a los documentos alojados",
        "algunos documentos pueden estar sujetos a condiciones especiales de uso",
        "para fines comerciales y no comerciales",
        "La modificación, adaptación, extracción, reordenación y combinación de la información",
        ATTRIBUTION,
        "Debe mencionarse la fecha de la última actualización",
        "Toda modificación o adaptación llevada a cabo sobre los documentos deberá identificarse como tal",
        "Cuando los documentos contengan datos de carácter personal, su reutilización",
    ):
        require(fragment in text, "expected AEBOE reuse scope and attribution not found")


def exact_notice(page, spec):
    header = f'Núm. {spec["issueNumber"]} {spec["publicationHeader"]} Pág. {spec["printedPage"]}'
    require(header in squash(page) and f'cve: {spec["cve"]}' in page, "wrong publication/page locator")
    # A notice starts on its own numbered line. Never let identifiers from neighboring notices satisfy the guard.
    starts = list(re.finditer(r"(?m)^ *([0-9]+) - ([^\n]+)$", page))
    positions = [i for i, m in enumerate(starts) if m[1] == spec["noticeNumber"]]
    require(len(positions) == 1, "missing or duplicate exact notice")
    i = positions[0]
    require(starts[i][2].strip() == NAME, "wrong filed legal name")
    end = starts[i + 1].start() if i + 1 < len(starts) else len(page)
    row = squash(re.sub(r"cve: BORME-A-\d{4}-\d+-\d+", "", page[starts[i].end():end]))
    entry = rf'\b{re.escape(SHEET)}, I/A {spec["entryNumber"]} \({re.escape(spec["entryDatePrinted"])}\)\.'
    require(re.search(entry, row), "registry sheet, entry or filed date does not match")
    return row


def project(earlier_page, correction_page):
    earlier, correction = (exact_notice(page, spec)
                           for page, spec in zip((earlier_page, correction_page), SPECS, strict=True))
    require("Cambio de domicilio social." in earlier, "first notice is not the registered office entry")
    anchors = (
        'RECTIFICACION INSCRIPCION 10 EN CUANTO AL DOMICILIO SOCIAL',
        f'SIENDO EL CORRECTO "{ADDRESS}"',
        'PUBLICADO EN EL BORME 216 DE 15/11/2011, REF. 451417.',
    )
    require(all(s in correction for s in anchors), "corrected address or explicit backward reference missing")
    return {"jurisdiction": "ES", "registry": "Registro Mercantil de Barcelona", "registrySheetAsFiled": SHEET,
            "legalNameAsFiled": NAME, "historicalRegisteredOfficeAsCorrected": ADDRESS,
            "correctionOf": {"noticeNumber": "451417", "entryNumber": "10"}}


def extract(path, spec):
    verify_pin(path.read_bytes(), spec["bytes"], spec["sha256"], spec["cve"])
    env = {**os.environ, "LC_ALL": "C"}
    sig = subprocess.check_output(["pdfsig", "-nocert", str(path)], text=True, env=env)
    require(sig.count("Signature Validation: Signature is Valid.") == 1 and
            sig.count("Total document signed") == 1, "expected one valid whole-document embedded signature")
    p = str(spec["physicalPage"])
    return subprocess.check_output(["pdftotext", "-layout", "-enc", "UTF-8", "-f", p, "-l", p,
                                    str(path), "-"], env=env).decode("utf-8")


def build(roster, originals):
    verify_roster(roster)
    verify_rights((originals / "rights").read_bytes())
    obs = project(*(extract(originals / name, spec)
                    for name, spec in zip(("earlier", "correction"), SPECS, strict=True)))
    notices = []
    for role, filename, spec in zip(("original_office_entry", "correction_of_office_entry"),
                                    ("earlier", "correction"), SPECS, strict=True):
        fields = {k: v for k, v in spec.items() if k not in {"publicationHeader", "entryDatePrinted"}}
        notices.append({**fields, "archiveFile": filename, "documentRole": role,
                        "url": STEM + spec["publishedOn"].replace("-", "/") + "/pdfs/" + spec["cve"] + ".pdf"})
    return {
        "schema": "es-borme-registered-office-correction-receipt-v1",
        "capturedOnUtc": "2026-12-02", "publisher": PUBLISHER,
        "coverage": {"selectedRosterLeads": 1, "matchedNoticePairs": 1, "officialPdfOriginals": 2,
                     "comparableCaptureSets": 2, "unresolvedSelectedMatches": 0, "appRecords": 0},
        "discoveryContextOnly": {**ROSTER, "rosterSize": 41, "rosterOrdinal": 36, "rosterId": "STAGO-036",
                                 "notAnIdentityJoin": True},
        "historicalObservation": obs, "gazetteNotices": notices,
        "reuse": {"url": RIGHTS_URL, "archiveFile": "rights", "bytes": RIGHTS_PIN[0], "sha256": RIGHTS_PIN[1],
                  "locators": ["Condiciones de reutilización: Primera.1, Tercera.1 and Tercera.3.2",
                               "Cuarta.1–9 and Quinta", "Sobre el diario oficial BORME (electronic edition since 2009)"],
                  "attribution": ATTRIBUTION, "publisherHomepage": "https://www.boe.es",
                  "adaptation": "Minimal fields extracted and dates normalized; not an official republication."},
        "limits": [
            "One historical correction, not two office moves; recorded and publication dates retain their own grain.",
            "The corporate registered-office descriptor is as corrected; not a registered-office effective date, "
            "physical establishment, current address, geocode or evidence of office use.",
            "Discovery roster variant, floor and postcode are not independently joined or admitted.",
            "No ownership, legal/current status, roles, activity, regulatory, trade or personal fields; no raw original.",
            "Signature check validates the embedded document signature and coverage, not present certificate validity.",
        ],
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--originals", type=Path, required=True)
    ap.add_argument("--upstream-checkout", type=Path, required=True)
    args = ap.parse_args()
    try:
        raw = subprocess.check_output(["git", "-C", str(args.upstream_checkout), "show",
                                       ROSTER["commit"] + ":" + ROSTER["path"]],
                                      env={**os.environ, "GIT_NO_LAZY_FETCH": "1"})
        print(json.dumps(build(raw, args.originals), indent=2, ensure_ascii=False))
    except (OSError, TypeError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        ap.exit(1, "Replay refused: " + str(error) + "\n")


if __name__ == "__main__":
    main()
