"""Verify two exact public SIRET registry labels, not physical site or operation."""
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess

LANES = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("fr_exact_sirene_helpers", LANES / "c-b-i-fr-sirene" / "replay.py")
prior = importlib.util.module_from_spec(spec)
spec.loader.exec_module(prior)
need = prior.need

UPSTREAM = {"commit": "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf", "path": "data/stago/facility_registry.json",
            "sha256": "1683bf718570305bf22a6d6c8e56eeb71cc433b3db613312a723ee9227cde997"}
PRIOR_RECEIPT = LANES / "c-b-i-fr-sirene" / "receipt.json"
PRIOR_SHA = "0811c29d9980fb21f21714ed8b5bae73cc421e8943418dea9e497f72fa57a3f3"
DISCOVERY = ("STAGO-015", "STAGO-017")
SEAT = "30515140900136"
SECONDARY = "30515140900086"
SCOPES = {
    SEAT: (True, "ASNIERES-SUR-SEINE", "2014-04-14", 4154, "614a4dd0749c13b67040859a0c636f42c5672425612bef14744d3cdc556223af"),
    SECONDARY: (False, "SAINT-OUEN-L'AUMONE", "2003-12-01", 4180, "51466388742d2d54aeb8c6433d69034fd319bf0a63c4b7bf3594676d4dfa1659"),
}


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def decode(raw):
    return json.loads(raw, object_pairs_hook=prior.no_duplicate_keys)


def frozen_discovery(raw):
    need(digest(raw) == UPSTREAM["sha256"], "frozen facility discovery snapshot changed")
    all_rows = decode(raw)["facilities"]
    need(len(all_rows) == 41, "unexpected frozen discovery count")
    for key in DISCOVERY:
        records = [r for r in all_rows if r["id"] == key]
        need(len(records) == 1 and records[0]["country"] == "FR" and
             records[0]["evidence_class"] == "official_site", "not the two exact non-seed discovery leads")
    # The inventory's label, address, site/role assertions and seed information are not projected.


def project(key, payload):
    need(key in SCOPES and prior.checksum(key, 14), "unknown or malformed exact SIRET")
    expected_seat, expected_city, expected_date, *_ = SCOPES[key]
    need(type(payload["total_results"]) is int and payload["total_results"] == 1 and
         payload["total_pages"] == 1 and payload["page"] == 1 and len(payload["results"]) == 1,
         "expected one exact nested establishment response")
    unit = payload["results"][0]
    need(unit["siren"] == prior.SIREN and unit["nom_raison_sociale"] == prior.NAME and unit["statut_diffusion"] == "O",
         "wrong public legal unit in source")
    matches = unit["matching_etablissements"]
    need(isinstance(matches, list) and len(matches) == 1 and matches[0]["siret"] == key and key.startswith(unit["siren"]),
         "matching establishment must be the exact key, not the outer seat or neighboring row")
    row = matches[0]
    need(row["est_siege"] is expected_seat and unit["siege"]["siret"] == SEAT and
         (key == unit["siege"]["siret"]) == expected_seat and row["statut_diffusion_etablissement"] == "O",
         "public seat/secondary marker or key changed")
    need(row["libelle_commune"] == expected_city and prior.day(row["date_creation"]) == expected_date,
         "registered municipality or establishment creation date changed")
    return {"siret": key, "nic": key[9:], "siren": unit["siren"], "legalNameAsFiled": unit["nom_raison_sociale"],
            "registryType": "registered_seat" if expected_seat else "secondary_establishment",
            "registryMunicipalityAsFiled": row["libelle_commune"],
            "registryCreationDate": row["date_creation"]}


def build(legacy, originals):
    frozen_discovery(legacy)
    raw = PRIOR_RECEIPT.read_bytes()
    need(digest(raw) == PRIOR_SHA, "prior #92 source receipt changed")
    previous_keys = [r["siret"] for r in decode(raw)["establishments"]]
    need(len(previous_keys) == 3 and not set(previous_keys) & set(SCOPES), "duplicate #92 establishment evidence")
    rows = []
    for key, (*_, size, sha) in SCOPES.items():
        raw = (originals / (key + ".json")).read_bytes()
        need(len(raw) == size and digest(raw) == sha, "unreviewed official original bytes for exact SIRET " + key)
        rows.append({"observation": project(key, decode(raw)),
                     "source": {"url": prior.API + key, "bytes": size, "sha256": sha,
                                "locator": "results[0].matching_etablissements[0] for exact SIRET and parent results[0].siren"}})
    return {
        "schema": "fr-sirene-seat-secondary-administrative-snapshot-v1",
        "publisher": "French Direction interministérielle du numérique, Recherche d’entreprises API; Insee Sirene register facts",
        "jurisdiction": "FR", "capturedOnUtc": "2026-12-02",
        "coverage": {"selected": 2, "originalResponsesPerSet": 2, "matchingSets": 2,
                     "accepted": 2, "unresolved": 0, "publishedToApp": 0},
        "discoveryContextOnly": {**UPSTREAM, "nonSeedLeadIds": list(DISCOVERY), "notAnIdentityJoin": True},
        "priorScopeExclusion": {"receiptSha256": PRIOR_SHA, "earlierSirets": previous_keys},
        "records": rows,
        "references": {
            "officialApi": "https://recherche-entreprises.api.gouv.fr/docs/",
            "registerSource": "https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret",
            "licence": "https://www.etalab.gouv.fr/licence-ouverte-open-licence/",
        },
        "limits": [
            "Registered seat/secondary flags and municipality labels are administrative facts at capture, not physical site or operation verification.",
            "Registry establishment creation is not a legal-unit incorporation date, a relocation, opening, closure or operation date.",
            "No street address, personal or raw source fields, coordinates, activity or current status, ownership, FEI crosswalk or trade claim.",
            "The exact legacy business leads are discovery context only, with no confirmed correspondence to either SIRET.",
        ],
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--upstream-checkout", type=Path, required=True)
    p.add_argument("--originals", type=Path, required=True)
    args = p.parse_args()
    try:
        data = subprocess.check_output(["git", "-C", str(args.upstream_checkout), "show",
                                        UPSTREAM["commit"] + ":" + UPSTREAM["path"]],
                                       env={**os.environ, "GIT_NO_LAZY_FETCH": "1"})
        print(json.dumps(build(data, args.originals), ensure_ascii=False, indent=2))
    except (OSError, TypeError, ValueError, KeyError, IndexError, subprocess.CalledProcessError) as e:
        p.exit(1, f"Replay refused: {e}\n")


if __name__ == "__main__":
    main()
