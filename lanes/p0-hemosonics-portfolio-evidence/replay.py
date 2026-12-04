"""Replay exact historical FDA receipts into a bounded public portfolio disposition."""
import argparse
from collections import Counter
from datetime import date
from hashlib import sha256
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
PINS = {
    "portfolio": ("docs/audits/stago-full-group-portfolio-2026-12-04.json",
                  "71034374e2dd152264de07b9ef5add06b4ca8d2865f5a23758ced684d1d24e6d"),
    "listings": ("lanes/c04-hemosonics-fda-listing-application-role/receipt.json",
                 "74ceadfa50c499c5676f58b36ccda78ba678b6dd37a1087b94e8d27126ea30a6"),
    "denovo": ("lanes/d-i-fda-den180017/receipt.json",
               "55d4e941c6a03da691fbbf4ad4f8c7889e7ecb231df8b445b3681db4bb75c4b4"),
    "device510k": ("lanes/d-i-fda-other-510k/receipt.json",
                   "dfd2a9479e59d85bc81f2f83e17aa98cd9c1cd54329b91a0031b703250b32567"),
}
FDA = "U.S. Food and Drug Administration"
FEI = "3014240198"
CODE = "QFR"
CATALOGUE_HANDOFF = ("docs/lanes/p0-stago-group-brand-catalogue-capture.md",
                     "f180621194f8cba4be3d159965320118e0a395b3b1ba4cda299bd1e5a8f71a8e")
EXPECTED = {
    "DEN180017": ("registration-index-0337", 337, 24),
    "K201513": ("registration-index-0336", 336, 25),
    "K213917": ("registration-index-0335", 335, 26),
}


def require(predicate, error):
    if not predicate:
        raise ValueError(error)


def read_inputs(root):
    inputs = {}
    for key, (path, digest) in PINS.items():
        payload = (root / path).read_bytes()
        require(sha256(payload).hexdigest() == digest, f"input digest changed: {key}")
        inputs[key] = json.loads(payload)
    path, digest = CATALOGUE_HANDOFF
    handoff = (root / path).read_bytes()
    require(sha256(handoff).hexdigest() == digest
            and b"No runtime admission or rights clearance" in handoff,
            "catalogue rights handoff changed; review before reclassifying")
    return inputs


def canonical_day(value):
    return isinstance(value, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", value) and (
        date.fromisoformat(value).isoformat() == value
    )


def exact_keys(rows, field, label):
    selected = [r for r in rows if r[field] in EXPECTED]
    require(Counter(r[field] for r in selected) == Counter(EXPECTED.keys()),
            f"expected one exact row per historical key: {label}")
    return {r[field]: r for r in selected}


def derive(inputs):
    listings = inputs["listings"]
    require(listings["publisher"] == FDA and listings["scopeFei"] == FEI
            and canonical_day(listings["memberPackagingDate"])
            and listings["reportedRoleAsDefined"] == "Manufacture Medical Device",
            "reviewed registration scope or reported role changed")
    require(len(listings["rows"]) == len(EXPECTED), "extra or missing scoped listing rows")
    by_listing = exact_keys(listings["rows"], "applicationAsFiled", "listing receipt")
    edges = inputs["portfolio"]["publicApplicationEdges"]
    by_edge = exact_keys(edges, "application", "public portfolio")
    selected_listing_ordinals = [v[1] for v in EXPECTED.values()]
    selected_decision_ordinals = [v[2] for v in EXPECTED.values()]
    for name, ordinals in (("listingOrdinals", selected_listing_ordinals),
                           ("decisions", selected_decision_ordinals)):
        require(Counter(x for edge in edges for x in edge[name] if x in ordinals)
                == Counter(ordinals), f"portfolio reverse index is not one-to-one: {name}")

    denovo = inputs["denovo"]
    require(denovo["authority"] == FDA and denovo["pathway"] == "De Novo"
            and denovo["official"]["decisionKey"] == "DEN180017",
            "De Novo key, authority or pathway mismatch")
    decisions = [
        {"key": denovo["official"]["decisionKey"], "pathway": denovo["pathway"],
         "code": denovo["official"]["productCodeAsPrinted"],
         "date": denovo["official"]["decisionDate"], "priorEvidenceLogicalRecord": None},
        *({"key": r["kNumber"], "pathway": "510(k)", "code": r["productCode"],
           "date": r["decisionDate"], "priorEvidenceLogicalRecord": r["recordNumber"]}
          for r in inputs["device510k"]["decisions"] if r["kNumber"] in EXPECTED),
    ]
    by_decision = exact_keys(decisions, "key", "official decision receipts")

    rows = []
    for application, (directory, listing_ord, decision_ord) in EXPECTED.items():
        listing = by_listing[application]
        edge = by_edge[application]
        decision = by_decision[application]
        require(listing["existingDirectoryId"] == directory
                and edge["listingOrdinals"] == [listing_ord]
                and edge["decisions"] == [decision_ord], "typed listing/decision locator mismatch")
        require(listing["reportedEstablishmentTypeId"] == "5"
                and listing["instrumentIdentityAdmitted"] is False,
                "reported role or instrument promotion changed")
        require(decision["code"] == CODE and canonical_day(decision["date"])
                and {k: v for k, v in decision.items() if k != "key"} == listing["decisionReference"],
                "decision code, date, pathway or original locator mismatch")
        for locator in ("filingLogicalRecord", "codeLogicalRecord", "roleLogicalRecord"):
            require(type(listing[locator]) is int and listing[locator] > 0,
                    "invalid FDA archive logical record locator")
        rows.append({
            "directoryId": directory,
            "portfolioListingOrdinal": listing_ord,
            "portfolioDecisionOrdinal": decision_ord,
            "fdaListingLogicalRecord": listing["filingLogicalRecord"],
            "fdaProductCodeLogicalRecord": listing["codeLogicalRecord"],
            "fdaFiledRoleLogicalRecord": listing["roleLogicalRecord"],
            "fdaReportedEstablishmentTypeId": "5",
            "fdaApplicationKey": application,
            "fdaDecision": {k: v for k, v in decision.items() if k != "key"},
            "disposition": "existing-historical-filing-evidence-only",
        })
    for field in ("fdaListingLogicalRecord", "fdaProductCodeLogicalRecord",
                  "fdaFiledRoleLogicalRecord"):
        require(len({r[field] for r in rows}) == len(rows), "duplicate archive locator")

    return {
        "schemaVersion": 1,
        "scope": {
            "authority": FDA, "fdaEstablishmentFeiAsFiled": FEI,
            "listingArchiveMemberPackagingDateUnzoned": listings["memberPackagingDate"],
            "reportedFdaRoleLabel": listings["reportedRoleAsDefined"],
            "portfolioUpstreamCommit": inputs["portfolio"]["upstream"]["commit"],
            "direction": "exact application plus scoped directory ID; reversible to unique portfolio and FDA locator",
        },
        "inputs": {k: {"path": path, "sha256": digest} for k, (path, digest) in PINS.items()},
        "counts": {
            "examinedScopedDirectoryRows": len(by_listing),
            "resolvedExactExistingPortfolioFilingEdges": len(rows),
            "matchedHistorical510kDecisions": sum(r["fdaDecision"]["pathway"] == "510(k)" for r in rows),
            "matchedHistoricalDeNovoDecisions": sum(r["fdaDecision"]["pathway"] == "De Novo" for r in rows),
            "newStandaloneInstrumentIdentities": 0,
            "eligibleCatalogueCrosswalkRowsInThisReplay": 0,
        },
        "catalogueDisposition": {
            "state": "held-not-assessed",
            "basis": "The brand catalogue acquisition handoff does not clear rights or establish a typed historical FDA key-to-edition/REF crosswalk.",
            "sourceHandoff": {"path": CATALOGUE_HANDOFF[0], "sha256": CATALOGUE_HANDOFF[1]},
        },
        "limits": [
            "Packaging is not a filing, role-effective or decision date.",
            "Historical source-filing edges are not instrument, variant, product or SKU equivalence.",
            "Reported listing role is not proof of operations, manufacturing at any site, affiliation, ownership, market authorization status or trade.",
            "No source-access retry, raw source records, candidate catalogue locators or device identifiers from UDI.",
        ],
        "existingFilingEdges": rows,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo-root", type=Path, default=ROOT)
    args = parser.parse_args()
    print(json.dumps(derive(read_inputs(args.repo_root)), indent=2))


if __name__ == "__main__":
    main()
