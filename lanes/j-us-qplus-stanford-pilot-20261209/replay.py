"""Rebuild only factual Stanford pilot metadata from pinned first-party responses."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET

PINS = {
    "registry.original": ("https://clinicaltrials.gov/api/v2/studies/NCT05295693", 10401, "88c6c4c5cb4dcd14d053fb4d29854ebb15ddb9fb5b747f417a9a7db81495808f"),
    "nlm.original": ("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=40095320&retmode=xml", 23247, "b48b1ec4bd252a9435b5d1c7d92de7dbbb2e1f67770dfe754e1ac91e6e4e2d69"),
}

def replay(folder):
    inputs = {}
    for name, (_, size, digest) in PINS.items():
        value = (folder / name).read_bytes()
        if len(value) != size or hashlib.sha256(value).hexdigest() != digest:
            raise ValueError(f"Original byte pin differs: {name}")
        inputs[name] = value
    reg = json.loads(inputs["registry.original"])["protocolSection"]
    ident = reg["identificationModule"]
    status = reg["statusModule"]
    count = reg["designModule"]["enrollmentInfo"]
    site = reg["contactsLocationsModule"]["locations"]
    references = reg["referencesModule"]["references"]
    interventions = reg["armsInterventionsModule"]["interventions"]
    assert ident["nctId"] == "NCT05295693" and ident["orgStudyIdInfo"]["id"] == "Quantra vs TEG"
    assert status["overallStatus"] == "COMPLETED"
    assert status["startDateStruct"]["type"] == status["completionDateStruct"]["type"] == count["type"] == "ACTUAL"
    assert len(site) == 1 and (site[0]["facility"], site[0]["city"], site[0]["state"], site[0]["country"]) == ("Stanford University", "Palo Alto", "California", "United States")
    assert any(r.get("pmid") == "40095320" and r.get("type") == "RESULT" for r in references)
    assert len(interventions) == 1 and "No clinical decisions will be made" in interventions[0]["description"]
    report = ET.fromstring(inputs["nlm.original"])
    labels = {e.get("Label"): " ".join(" ".join(e.itertext()).split()) for e in report.findall(".//MedlineCitation/Article/Abstract/AbstractText")}
    pmid = report.findtext(".//MedlineCitation/PMID")
    doi = next(e.text for e in report.findall(".//PubmedData/ArticleIdList/ArticleId") if e.get("IdType") == "doi")
    assert pmid == "40095320" and doi == "10.1111/pan.15097"
    assert "Quantra-QPlus System" in labels["BACKGROUND"]
    assert "Stanford Medicine Children’s Health" in labels["AIM"].replace("'", "’")
    assert "For the study purpose" in labels["METHODS"] and "standard of care at SMCH" in labels["METHODS"]
    assert re.sub(r"[^0-9]", "", labels["TRIAL REGISTRATION"]) == "05295693"
    m = re.search(r"(\d+) patients were consented, and (\d+) patients", labels["RESULTS"])
    assert m is not None and "included in the analysis" in labels["RESULTS"]
    consented, analyzed = map(int, m.groups())
    assert (count["count"], consented, analyzed) == (40, 63, 40)
    date = report.find(".//ArticleDate[@DateType='Electronic']")
    assert date is not None
    return {
        "id": ident["nctId"],
        "protocol": ident["orgStudyIdInfo"]["id"],
        "status": status["overallStatus"],
        "actualStart": status["startDateStruct"]["date"],
        "actualCompletion": status["completionDateStruct"]["date"],
        "registryActualEnrollment": count["count"],
        "registrySite": site[0]["facility"],
        "publicationSite": "Stanford Medicine Children's Health",
        "city": site[0]["city"],
        "country": site[0]["country"],
        "publicationDate": "-".join(date.findtext(k) for k in ("Year", "Month", "Day")),
        "publicationConsented": consented,
        "publicationAnalyzed": analyzed,
        "pmid": pmid,
        "doi": doi,
        "device": "Quantra QPlus",
        "careComparator": "TEG-5000",
        "studyUseOnly": True,
        "sources": [{"url": u, "bytes": b, "sha256": d} for u, b, d in PINS.values()],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    args.output.write_text(json.dumps(replay(args.folder), indent=2) + "\n")
