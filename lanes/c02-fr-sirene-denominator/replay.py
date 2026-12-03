#!/usr/bin/env python3
"""Replay exact DINUM SIRET selectors; only minimal public corporate registry facts."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from datetime import date
from pathlib import Path

PARENT = "305151409"
NAME = "DIAGNOSTICA STAGO"
ALREADY_REVIEWED = frozenset(("00078", "00086", "00094", "00128", "00136", "00144"))
NEW_EXACT_KEYS = frozenset(("00029", "00037", "00045", "00052", "00060", "00102", "00110"))
KEYS = tuple(PARENT + s for s in sorted(ALREADY_REVIEWED | NEW_EXACT_KEYS))
REQUESTS = (PARENT,) + KEYS
API = "https://recherche-entreprises.api.gouv.fr/search?q="
CATALOGUE = "https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret"
LICENCE = "https://www.data.gouv.fr/pages/legal/licences/etalab-2-0"
HERE = Path(__file__).resolve().parent


def require(condition, explanation):
    if not condition:
        raise ValueError(explanation)


def exact_day(value):
    require(isinstance(value, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", value), "expected date-only field")
    return date.fromisoformat(value)


def parent_record(response):
    rows = response.get("results")
    require(response.get("total_results") == 1 and isinstance(rows, list) and len(rows) == 1,
            "expected one exact result")
    root = rows[0]
    require(root.get("siren") == PARENT and root.get("nom_complet") == NAME,
            "unexpected legal-unit key or legal name")
    require(root.get("statut_diffusion") == "O", "legal-unit record not openly diffused")
    return root


def denominator(root):
    total, opened = root.get("nombre_etablissements"), root.get("nombre_etablissements_ouverts")
    require(type(total) is int and type(opened) is int and 0 <= opened <= total, "invalid registry totals")
    return total, opened


def project_establishment(key, root):
    matches = root.get("matching_etablissements")
    require(isinstance(matches, list) and len(matches) == 1, "expected one matching establishment")
    record = matches[0]
    require(record.get("siret") == key, "exact SIRET not found")
    require(record.get("statut_diffusion_etablissement") == "O", "establishment not openly diffused")
    seat = record.get("est_siege")
    require(type(seat) is bool, "registry seat flag not boolean")
    city, code = record.get("libelle_commune"), record.get("commune")
    require(isinstance(city, str) and bool(re.fullmatch(r"[A-Z][A-Z '\-]+", city)) and
            isinstance(code, str) and bool(re.fullmatch(r"\d{5}", code)), "invalid registered municipality")
    created = record.get("date_creation")
    creation = exact_day(created)
    closed = record.get("date_fermeture")
    status = record.get("etat_administratif")
    if status == "F":
        require(exact_day(closed) >= creation, "closure before creation")
        require(not seat, "closed establishment flagged as current seat")
    else:
        require(status == "A" and closed is None, "unexpected registry state/closure combination")
    return {"registrySiret":key, "roleAsReported":"registered-seat" if seat else "secondary",
            "registeredMunicipality":city, "registeredMunicipalityCode":code,
            "creationDateField":created, "administrativeStateField":status, "closureDateField":closed,
            "coverageDisposition":"prior-reviewed-key" if key[-5:] in ALREADY_REVIEWED else "new-exact-key"}


def reconcile(responses):
    require(set(responses) == set(REQUESTS), "capture scope does not equal exact request set")
    root = parent_record(responses[PARENT])
    total, opened = denominator(root)
    seat = root.get("siege", {}).get("siret")
    records = []
    for key in KEYS:
        envelope = parent_record(responses[key])
        require(denominator(envelope) == (total, opened) and envelope.get("siege",{}).get("siret") == seat,
                "denominator or seat context changed across exact requests")
        records.append(project_establishment(key, envelope))
    require(len(records) == total and sum(r["administrativeStateField"] == "A" for r in records) == opened,
            "exact cohort does not reconcile to the reported legal-unit counts")
    require([r["registrySiret"] for r in records if r["roleAsReported"] == "registered-seat"] == [seat],
            "typed seat mismatch")
    return {
        "scope": {"registryNamespace":"FR Sirene", "legalUnitSiren":PARENT, "legalName":NAME,
                  "asReportedTotalEstablishmentRecords":total, "asReportedAdministrativelyOpenRecords":opened,
                  "reconciledAdministrativelyClosedRecords":total-opened,
                  "existingExactKeys":len(ALREADY_REVIEWED), "newExactKeys":len(NEW_EXACT_KEYS),
                  "canonicalFactsAdded":0, "runtimeRowsAdded":0},
        "establishments":records,
    }


def replay(directory):
    expected = {f"{key}.json" for key in REQUESTS}
    require({p.name for p in directory.glob("*.json")} == expected, "capture files do not match exact request set")
    source = []
    responses = {}
    for key in REQUESTS:
        data = (directory / f"{key}.json").read_bytes()
        require(0 < len(data) <= 300_000, "source size bound exceeded")
        source.append({"requestKey":key, "url":API+key, "bytes":len(data),
                       "sha256":hashlib.sha256(data).hexdigest(),
                       "recordLocator":"/results/0" if key == PARENT else "/results/0/matching_etablissements/0"})
        responses[key] = json.loads(data)
    return {"schemaVersion":1, "capturedOnUtc":"2026-12-03", "publisher":"Insee Sirene, served by DINUM",
            "dataset":CATALOGUE, "licence":LICENCE, **reconcile(responses), "originals":source}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures", type=Path)
    parser.add_argument("--compare", type=Path, default=HERE/"receipt.json")
    parser.add_argument("--emit", action="store_true", help="Export a candidate for independent rights and byte review")
    args = parser.parse_args()
    text = json.dumps(replay(args.captures), ensure_ascii=False, indent=2) + "\n"
    if args.emit:
        print(text, end="")
    else:
        require(text == args.compare.read_text(), "official receipt mismatch: new bytes or rows require review")
        print(f"Verified {len(REQUESTS)} pinned original responses and {len(KEYS)} exact administrative rows")


if __name__ == "__main__":
    main()
