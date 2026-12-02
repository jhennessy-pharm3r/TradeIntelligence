"""Replay the exact four public DINUM API responses without retaining raw data."""
import hashlib
import json
import re
import sys
from datetime import date
from pathlib import Path

SIREN = "305151409"
NAME = "DIAGNOSTICA STAGO"
COMPANY_URL = "https://annuaire-entreprises.data.gouv.fr/entreprise/diagnostica-stago-305151409"
API = "https://recherche-entreprises.api.gouv.fr/search?q="
ANN = "https://annuaire-entreprises.data.gouv.fr/etablissement/"
CAPTURES_UTC = ["2026-12-02T02:44:24Z", "2026-12-02T02:44:49Z"]
HASHES = {
    SIREN: "b3dc37d14ee4dcef92d2471c86dc32ecd69c688e2d99d1ffb52d404164803464",
    "30515140900094": "e8062bf2a49c19679c02cc4e7a3e8cea1e7031eabe313ce18076695f23aa299d",
    "30515140900128": "14add624f0d10ebf06f6d3e02cb8984a77bdec58dfde0be627b9a8ba48e8ab76",
    "30515140900144": "e5b5e17b8ce224cba07de05c78ed264e93c48bb01560c701271863a2bee40c08",
}
ESTABLISHMENTS = tuple(key for key in HASHES if key != SIREN)
SAME_AVENUE = "AVENUE LOUIS ROCHE"


def need(ok, context):
    if not ok:
        raise ValueError(context)


def no_duplicate_keys(pairs):
    result = {}
    for key, value in pairs:
        need(key not in result, "JSON object contains a duplicate key")
        result[key] = value
    return result


def checksum(key, length):
    if not re.fullmatch(rf"[0-9]{{{length}}}", key):
        return False
    return sum(sum(map(int, str(int(c) * (1 + i % 2))))
               for i, c in enumerate(reversed(key))) % 10 == 0


def day(raw):
    need(isinstance(raw, str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", raw),
         "Expected an ISO calendar date")
    need(date.fromisoformat(raw) <= date(2026, 12, 2), "Creation date after capture")
    return raw


def naf(rev2, naf25):
    for code in (rev2, naf25):
        need(isinstance(code, str) and re.fullmatch(r"[0-9]{2}\.[0-9]{2}[A-Z]", code),
             "Expected an exact NAF code")
    return {"naf2008": rev2, "naf2025": naf25}


def project(key, doc):
    need(key in HASHES and checksum(key, 9 if key == SIREN else 14),
         "Unpinned or malformed query identity")
    need(type(doc["total_results"]) is int and doc["total_results"] == 1
         and doc["total_pages"] == 1 and doc["page"] == 1 and len(doc["results"]) == 1,
         "Expected one exact legal-unit result")
    unit = doc["results"][0]
    need(unit["siren"] == SIREN and unit["nom_raison_sociale"] == NAME
         and unit["statut_diffusion"] == "O", "Wrong legal unit, name or diffusion scope")
    identity = {
        "siren": unit["siren"],
        "legalName": unit["nom_raison_sociale"],
        "legalFormCode": unit["nature_juridique"],
        "activityCode": naf(unit["activite_principale"], unit["activite_principale_naf25"]),
    }
    need(identity["legalFormCode"] == "5710", "Unexpected legal-form code")
    rows = unit["matching_etablissements"]
    if key == SIREN:
        need(rows == [], "Legal-unit query must not yield establishment rows")
        return identity, None, None
    need(isinstance(rows, list) and len(rows) == 1, "Expected one matching establishment row")
    row = rows[0]
    need(row["siret"] == key and key.startswith(unit["siren"]),
         "Wrong exact SIRET within result")
    need(row["est_siege"] is False and row["statut_diffusion_etablissement"] == "O",
         "Not a publicly diffused secondary establishment")
    need(row["libelle_commune"] in {"GENNEVILLIERS", "TAVERNY"} and
         isinstance(row["adresse"], str) and row["adresse"].endswith(" " + row["libelle_commune"]),
         "Unexpected municipality or registered label")
    return identity, {
        "siret": row["siret"],
        "nic": row["siret"][9:],
        "siren": unit["siren"],
        "registryType": "secondary_establishment",
        "registryMunicipalityLabel": row["libelle_commune"],
        "registryCreationDate": day(row["date_creation"]),
        "activityCode": naf(row["activite_principale"], row["activite_principale_naf25"]),
    }, row["adresse"]  # Only for the same-avenue check; never exported.


def combine(docs):
    need(set(docs) == set(HASHES), "Incomplete or out-of-scope key cohort")
    legal_unit, _, _ = project(SIREN, docs[SIREN])
    rows = []
    registered_labels = {}
    for key in ESTABLISHMENTS:
        identity, row, registered_label = project(key, docs[key])
        need(legal_unit == identity, "Inconsistent legal-unit facts across exact-key responses")
        rows.append(row)
        registered_labels[key] = registered_label
    need(len({r["siret"] for r in rows}) == 3, "Duplicate registered establishment")
    comparison = ESTABLISHMENTS[:2]
    need([r["registryMunicipalityLabel"] for r in rows] ==
         ["GENNEVILLIERS", "GENNEVILLIERS", "TAVERNY"], "Cohort municipality mismatch")
    need(all(SAME_AVENUE in registered_labels[key] for key in comparison)
         and registered_labels[comparison[0]] != registered_labels[comparison[1]]
         and SAME_AVENUE not in registered_labels[ESTABLISHMENTS[2]],
         "Shared avenue not demonstrated by distinct source labels")
    return {
        "schema": "fr-sirene-establishment-scope-v1",
        "scope": {"siren": SIREN, "siretCount": len(rows), "legalUnitCount": 1},
        "legalUnit": legal_unit,
        "establishments": rows,
        "registryLabelComparison": {
            "comparedSirets": list(comparison),
            "registryMunicipalityLabel": "GENNEVILLIERS",
            "sharedStreetNameAsReported": SAME_AVENUE,
            "identicalFullRegisteredLabel": False,
        },
        "classificationVintages": [
            {"field": "naf2008", "vintage": "NAF rév. 2 (2008)",
             "scope": "Classification edition applicable at capture"},
            {"field": "naf2025", "vintage": "NAF 2025", "editionAppliesFrom": "2027-01-01",
             "scope": "Advance code displayed at capture; not a dated establishment activity"},
        ],
        "provenance": {
            "publisher": "Direction interministérielle du numérique (DINUM)",
            "registryProducer": "Institut national de la statistique et des études économiques (Insee)",
            "source": "API Recherche d’entreprises",
            "apiDocumentation": "https://recherche-entreprises.api.gouv.fr/docs/",
            "sireneDataLicence": "Licence Ouverte / Open Licence 2.0 (underlying Sirene dataset)",
            "sireneDataset": "https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret",
            "siretDefinition": "https://www.insee.fr/fr/metadonnees/definition/c1841",
            "nafEditionReference": "https://www.insee.fr/fr/information/8181066",
            "downloadStartedUtc": CAPTURES_UTC,
            "captures": [
                {
                    "queryKey": key,
                    "url": API + key,
                    "sourceLocator": "results[siren=" + SIREN + "]" + (
                        "" if key == SIREN else ".matching_etablissements[siret=" + key + "]"),
                    "sha256": digest,
                    "indexedAuditPage": COMPANY_URL if key == SIREN else ANN + key,
                }
                for key, digest in HASHES.items()
            ],
        },
        "limits": [
            "Three selected register entries, not an inventory or count of resolved physical sites.",
            "Registration creation does not establish first operations. No legal-unit founding date is admitted.",
            "Classification and registry labels are reported facts, not verified operational processes or present status.",
            "Shared municipality or avenue does not resolve sites, building footprints, positions or FDA FEI identities.",
            "The SIREN is the register's common legal unit, not an ownership, trading or facility crosswalk.",
            "Annuaire pages are indexed audit locators; hashes cover original DINUM API bytes only.",
        ],
    }


def read_cache(directory):
    documents = {}
    for key, digest in HASHES.items():
        raw = (directory / (key + ".json")).read_bytes()
        need(hashlib.sha256(raw).hexdigest() == digest, f"Unexpected source bytes for {key}")
        documents[key] = json.loads(raw.decode("utf-8"), object_pairs_hook=no_duplicate_keys)
    return documents


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python -B replay.py RAW_DIRECTORY")
    try:
        projection = combine(read_cache(Path(sys.argv[1])))
    except (OSError, ValueError, KeyError, TypeError) as e:
        raise SystemExit(f"Replay refused: {e}") from None
    print(json.dumps(projection, ensure_ascii=False, indent=2))
