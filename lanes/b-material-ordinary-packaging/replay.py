"""Replay five allowlisted public packaging examples. No rule logic or product joins."""
import argparse
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
import json

HERE = Path(__file__).resolve().parent
SOURCE = "uk-defra-ordinary-packaging-examples"
URL = "https://www.gov.uk/government/publications/recycling-assessment-methodology-materials-and-outputs/recycling-assessment-methodology-assessing-materials"
TITLE = "Recyclability assessment methodology: assessing materials"
PUBLISHER = "Department for Environment, Food & Rural Affairs"
LICENCE_URL = "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/"
SIZE = 199129
PIN = "ba91d8d3cbfe284e27d2a917a3c8c3fbd0ff33e14c358cc049c5eb5ee1c0c5b3"
CAPTURES = ["2026-12-02T22:35:56Z", "2026-12-02T22:35:58Z"]
DATE = "2025-09-04"
FILE = "defra-classifications.html"
LIMIT = "Generic formed packaging example only. No particular object, product, organization, or market is identified. No composition, grade, safety, or regulatory assessment is made."

# These are stable administrative types in this source, not material specifications.
ITEMS = (
    ("corrugated-cardboard", "Corrugated cardboard", None, "paperboard", "Shipping packaging",
     "classification", "Paper and board: Classification",
     ("corrugated cardboard, for example shipping packaging",)),
    ("pet", "Polyethylene terephthalate", "PET", "polymer", "Packaging bottles",
     "plastic-rigids-reprocessing", "Plastic (rigids): reprocessing",
     ("Polyethylene terephthalate (PET) bottle items of packaging and components",)),
    ("glass", "Glass", None, "glass", "Bottles and jars",
     "glass-classification", "Glass: classification",
     ("bottles", "jars")),
    ("aluminium", "Aluminium", None, "metal", "Food tins",
     "aluminium-classification", "Aluminium: classification",
     ("food containers or tins",)),
    ("steel", "Steel", None, "metal", "Food tins",
     "steel-classification", "Steel: classification",
     ("food tins",)),
)


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def normalized(value):
    return " ".join(value.split())


class Structure(HTMLParser):
    """Match only the pinned identity landmarks; emit no surrounding clauses."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.active = []
        self.sections = {}
        self.heading = None
        self.publisher = []
        self.licence_links = []
        self.details = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta" and a.get("name") == "govuk:primary-publishing-organisation":
            self.publisher.append(a.get("content"))
        if tag == "a" and a.get("rel") == "license":
            self.licence_links.append(a.get("href"))
        if tag in {"h1", "h2", "h3", "h4", "p", "li"}:
            self.active.append((tag, a.get("id"), []))

    def handle_endtag(self, tag):
        if not self.active or tag != self.active[-1][0]:
            return
        _, key, parts = self.active.pop()
        text = normalized("".join(parts))
        if tag in {"h1", "h2", "h3", "h4"}:
            if tag != "h4":
                self.heading = key
            self.details.append(text)
        else:
            self.details.append(text)
            if self.heading:
                self.sections.setdefault(self.heading, []).append((tag, text))

    def handle_data(self, text):
        if self.active:
            self.active[-1][2].append(text)


def observed(html):
    p = Structure()
    p.feed(html)
    p.close()
    require(p.publisher == [PUBLISHER] and TITLE in p.details, "Unexpected publisher or title")
    require("Updated 4 September 2025" in p.details, "Missing visible publisher revision")
    require(LICENCE_URL in p.licence_links and any(x.startswith(
        "This publication is licensed under the terms of the Open Government Licence v3.0")
        for x in p.details), "Missing publication-specific reuse statement")
    for *_, anchor, heading, witnesses in ITEMS:
        block = p.sections.get(anchor, [])
        for marker in witnesses:
            if anchor == "plastic-rigids-reprocessing":
                ok = any(t == "p" and s.startswith(marker) for t, s in block)
            else:
                ok = any(t == "li" and s == marker for t, s in block)
            require(ok, f"Missing exact generic identity witness: {heading}")
    return True


def project():
    return {
        "schema": "ordinary-packaging-material-examples.v1",
        "source": {
            "sourceId": SOURCE,
            "title": TITLE,
            "publisher": PUBLISHER,
            "publisherJurisdiction": "GB",
            "url": URL,
            "sourceUpdatedDate": DATE,
            "dateBasis": "visible publisher update, not effective date",
            "access": {"kind": "original-bytes", "capturesUtc": CAPTURES, "bytes": SIZE,
                       "sha256": PIN, "matchingBytes": True},
            "reuse": {"title": "Open Government Licence v3.0", "url": LICENCE_URL,
                      "basis": "publication-specific OGL notice, licence terms officially indexed",
                      "attribution": "Department for Environment, Food & Rural Affairs, Recyclability assessment methodology: assessing materials (4 September 2025). Adapted factual examples only.",
                      "separateLicenceOriginal": "not-retained-http-403"},
        },
        "coverage": {
            "selectedPackagingExamples": 5,
            "documentedReferenceExamples": 5,
            "heldSelectedExamples": 0,
            "verifiedProductMaterialAssociations": 0,
            "assessments": 0,
        },
        "examples": [
            {"materialId": slug, "canonicalName": name, "abbreviation": short, "materialClass": cls,
             "packagingFamily": family, "associationKind": "generic-published-example",
             "evidenceStatus": "documented-reference", "sourceId": SOURCE,
             "locator": {"section": heading, "anchor": anchor},
             "sourceUpdatedDate": DATE, "exactProductAssociation": None,
             "regulatoryAssessment": "not-assessed", "limit": LIMIT}
            for slug,name,short,cls,family,anchor,heading,_ in ITEMS
        ],
        "limits": [
            "The five selected examples are not a material universe, product inventory, or assessment cohort for Stago.",
            "Regulatory, logistics, manufacturing, hazard, ingredient, machinery and market attributes are not projected.",
            "Material names identify ordinary broad types only; no grade, composition, component testing or substance-identifier crosswalk is inferred.",
        ],
    }


def verify(originals):
    for snapshot in ("first", "repeat"):
        raw = (originals/snapshot/FILE).read_bytes()
        require(len(raw) == SIZE and sha256(raw).hexdigest() == PIN, f"{snapshot}: not the retained exact original")
        observed(raw.decode("utf-8"))
    result = project()
    require(result == json.loads((HERE/"receipt.json").read_bytes()), "Checked receipt differs")
    return result


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("originals", type=Path)
    arguments = cli.parse_args()
    got = verify(arguments.originals)
    print(json.dumps(got, ensure_ascii=False, indent=2))
