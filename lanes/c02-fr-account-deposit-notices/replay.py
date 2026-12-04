#!/usr/bin/env python3
"""Replay three DILA deposit notifications; these are not the INPI accounts."""
import argparse
import hashlib
import json
import re
from datetime import date
from pathlib import Path
from urllib.parse import quote, urlencode

HERE = Path(__file__).resolve().parent
BASE = ("https://www.bodacc.fr/api/explore/v2.1/catalog/datasets/"
        "annonces-commerciales/records")
DETAIL = "https://www.bodacc.fr/pages/annonces-commerciales-detail/?q.id=id:"
FIELDS = "id,parution,dateparution,numeroannonce,typeavis,familleavis,registre,depot,url_complete"
HGD, BIO = "808514277", "347897985"
TARGETS = {
    HGD: {"2024-12-31": "C202501266869", "2025-12-31": "C202601157455"},
    BIO: {"2023-12-31": "C20240166237"},
}


def require(ok, detail):
    if not ok:
        raise ValueError(detail)


def endpoint(siren):
    return BASE + "?" + urlencode({
        "select": FIELDS,
        "where": f'registre = "{siren}" and familleavis = "dpc" and dateparution >= date\'2023-01-01\'',
        "limit": 20,
        "order_by": "dateparution desc",
    }, quote_via=quote)


def exact_day(s):
    require(isinstance(s, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", s), "expected civil date")
    return date.fromisoformat(s)


def project(source, siren):
    rows = source.get("results")
    require(source.get("total_count") == 4 and isinstance(rows, list) and len(rows) == 4,
            "unexpected capture denominator")
    ids, kept = set(), {}
    for raw in rows:
        require(set(raw) == set(FIELDS.split(",")), "unexpected fields in restricted response")
        actual = raw["registre"]
        require(isinstance(actual, list) and all(isinstance(s, str) for s in actual) and
                actual.count(siren) == 1 and {s.replace(" ", "") for s in actual} == {siren},
                "different exact registry identity")
        require(raw["familleavis"] == "dpc" and raw["typeavis"] == "annonce",
                "not an initial accounts-deposit notice")
        require(type(raw["parution"]) is str and re.fullmatch(r"\d{8}", raw["parution"]) and
                type(raw["numeroannonce"]) is int and raw["numeroannonce"] > 0, "wrong notice key grain")
        key = "C" + raw["parution"] + str(raw["numeroannonce"])
        require(raw["id"] == key and key not in ids and raw["url_complete"] == DETAIL + key,
                "wrong or duplicate notice key")
        ids.add(key)
        deposit = json.loads(raw["depot"])
        require(set(deposit) == {"dateCloture", "typeDepot"} and
                deposit["typeDepot"] == "Comptes annuels et rapports", "wrong deposit type")
        period = deposit["dateCloture"]
        published = raw["dateparution"]
        require(exact_day(period) < exact_day(published) and published >= "2023-01-01",
                "fiscal close is not before notice publication")
        if period in TARGETS[siren]:
            require(period not in kept and key == TARGETS[siren][period], "wrong exact period notice")
            kept[period] = {"siren": siren, "fiscalCloseAsFiled": period,
                            "noticePublicationDate": published, "noticeId": key,
                            "bulletinNumber": raw["parution"], "noticeNumber": raw["numeroannonce"],
                            "noticeType": "initial annual accounts and reports deposit notice",
                            "officialNoticeUrl": raw["url_complete"]}
    require(set(kept) == set(TARGETS[siren]), "missing exact period notice")
    return [kept[period] for period in sorted(kept)]


def replay(directory):
    names = {f"bodacc-{siren}.json" for siren in TARGETS}
    require({p.name for p in directory.glob("*.json")} == names, "wrong bounded capture file set")
    originals, notices = [], []
    for siren in TARGETS:
        raw = (directory / f"bodacc-{siren}.json").read_bytes()
        require(0 < len(raw) < 20_000, "unexpected capture byte length")
        source = json.loads(raw)
        notices.extend(project(source, siren))
        originals.append({"sirenSelector": siren, "url": endpoint(siren), "bytes": len(raw),
                          "sha256": hashlib.sha256(raw).hexdigest(),
                          "initialNoticesScreened": source["total_count"]})
    return {
        "schemaVersion": 1, "capturedOnUtc": "2026-12-04",
        "publisher": "Direction de l’information légale et administrative (DILA), BODACC",
        "dataset": "https://www.data.gouv.fr/datasets/bodacc",
        "accessTerms": "https://www.data.gouv.fr/dataservices/api-bulletin-officiel-des-annonces-civiles-et-commerciales-bodacc",
        "licence": "https://www.data.gouv.fr/pages/legal/licences/etalab-2-0",
        "sourceGrain": "DILA BODACC C initial annual-accounts deposit notice, not underlying accounts",
        "coverage": {"exactLegalUnits": 2, "initialNoticesScreened": 8, "targetNoticesVerified": 3,
                     "outOfTargetPeriod": 5, "verifiedINPIAccountBodies": 0,
                     "verifiedOwnershipEdges": 0, "runtimeRecordsAdded": 0},
        "originals": originals, "notices": notices,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures", type=Path)
    parser.add_argument("--emit", action="store_true")
    args = parser.parse_args()
    output = json.dumps(replay(args.captures), ensure_ascii=False, indent=2) + "\n"
    if args.emit:
        print(output, end="")
    else:
        require(output == (HERE / "receipt.json").read_text(), "pinned notices changed; review required")
        print("Verified two BODACC captures and three exact annual-deposit notices, zero underlying accounts")
