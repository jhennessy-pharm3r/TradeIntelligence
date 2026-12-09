"""Bounded follow-up on distinct previously captured English BioCytex kit inserts.

Reuse the reviewed exact-byte/page validator. No semantic or runtime admission.
Duplicate publisher URL pointers remain in the pinned request, not extra fetches.
"""
import argparse
import importlib.util
import json
import pathlib
import re
import urllib.parse

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("exact_page_witnesses", HERE / "capture-biocytex-exact-page-witnesses.py")
w = importlib.util.module_from_spec(spec)
spec.loader.exec_module(w)
REQUEST = w.m.ROOT / "docs/audits/biocytex-kit-page-witness-request-2026-12-07.json"
LEDGER_PIN = "4fec45be6b5db493e05c6ee9b88949689a8a33c3"
PRIOR_PIN = "2c369979a93fc5f5f0787273217cadbc15d92253"
# These fixed vocabulary labels are research leads, not chemical identities,
# biological origin, product ingredients, concentrations or legal determinations.
w.TERMS = {**w.TERMS,
    "rat": r"\b(?:rat|rats)\b",
    "rabbit": r"\brabbits?\b",
    "goat": r"\bgoats?\b",
    "sheep": r"\b(?:sheep|ovine)\b",
    "porcine": r"\b(?:porcine|swine|pigs?)\b",
    "animal": r"\banimals?\b",
    "serum": r"\bserum\b",
    "plasma": r"\bplasma\b",
    "barbital": r"\b(?:barbital|barbitone|veronal)\b",
    "thimerosal": r"\b(?:thiomersal|thimerosal)\b",
    "formaldehyde": r"\bformaldehyde\b",
    "gelatin": r"\bgelatin(?:e)?\b",
    "biotin": r"\bbiotin\b",
    "polystyrene": r"\bpolystyrene\b",
    "trehalose": r"\btrehalose\b",
    "sucrose": r"\bsucrose\b",
    "glycerol": r"\b(?:glycerol|glycerin|glycerine)\b",
}

def select(ledger, prior):
    if len(ledger["rows"]) != 119 or len({r["originalFingerprint"] for r in ledger["rows"]}) != 117:
        raise ValueError("original inventory changed")
    if prior["summary"]["exactOriginalPageWitnesses"] != 6 or prior["summary"]["runtimeAdmissions"] != 0:
        raise ValueError("prior exact witnesses changed")
    excluded = {r["expectedSha256"] for r in prior["rows"] if r["status"] == "held_exact_original_page_witnesses"}
    groups = {}
    for row in ledger["rows"]:
        if row["originalFingerprint"] in excluded:
            continue
        decoded = urllib.parse.unquote(row["url"])
        if not (re.search(r"/kits/EN[_ ]package[ #_]+insert", decoded, re.I) or
                "CPB0158 - Notice CP010 (ENG)" in decoded):
            continue
        if not w.m.allowed(row["url"]) or not row["refs"] or not re.fullmatch(r"[0-9a-f]{64}", row["originalFingerprint"]):
            raise ValueError("invalid source pointer")
        groups.setdefault(row["originalFingerprint"], []).append(row)
    if len(groups) != 15 or sum(len(g) for g in groups.values()) != 16:
        raise ValueError("kit insert denominator changed")
    documents = []
    aliases = []
    for digest, rows in groups.items():
        first = rows[0]
        if any(r["refs"] != first["refs"] or r["originalPages"] != first["originalPages"] for r in rows):
            raise ValueError("same original has conflicting REF/page metadata")
        documents.append({"url": first["url"], "refs": first["refs"], "expectedSha256": digest,
                          "expectedPages": first["originalPages"], "previousContextReview": "review" in first})
        aliases.append({"expectedSha256": digest, "representativeUrl": first["url"],
                        "priorMatchingUrls": [r["url"] for r in rows]})
    if len({ref for d in documents for ref in d["refs"]}) != 12:
        raise ValueError("reference denominator changed")
    return documents, aliases

def request():
    q = json.loads(REQUEST.read_text(encoding="utf-8"))
    w.require_keys(q, {"schemaVersion", "reviewLedger", "priorReceipt", "budgetSeconds", "documents", "priorUrlGroups"}, "kit request")
    if q["schemaVersion"] != 1 or q["reviewLedger"]["gitBlob"] != LEDGER_PIN or q["priorReceipt"]["gitBlob"] != PRIOR_PIN:
        raise ValueError("unexpected source pins")
    if type(q["budgetSeconds"]) is not int or not 30 <= q["budgetSeconds"] <= 210:
        raise ValueError("capture budget")
    ledger = w.m.load_pin(q["reviewLedger"])
    prior = w.m.load_pin(q["priorReceipt"])
    documents, aliases = select(ledger, prior)
    if q["documents"] != documents or q["priorUrlGroups"] != aliases:
        raise ValueError("request differs from pinned selection")
    return q

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--output", type=pathlib.Path)
    group.add_argument("--validate-receipt", type=pathlib.Path)
    args = parser.parse_args()
    q = request()
    result = w.run(q, args.output) if args.output else w.validate(json.loads(args.validate_receipt.read_text(encoding="utf-8")), q)
    print(json.dumps(result))
