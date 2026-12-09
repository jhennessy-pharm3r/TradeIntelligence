"""Prove exact registry and open-access article facts without reproducing methods."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
from xml.etree import ElementTree as ET

REG="https://clinicaltrials.gov/api/v2/studies/NCT05501730"
PMC="https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&id=10109219&retmode=xml"
PINS={
 "registry.original":(REG,4974,"4b8d3354b835c71daee9727f3e6ccbf8af98432bb862a026752fac079cfa3e21"),
 "pmc.original":(PMC,70602,"0c3af4c4656f98cc33a58fe025925d4f5b39d067bf39eb9f42817b3b0a52c8ba")
}

def replay(folder):
    src={}
    for n,(url,bs,digest) in PINS.items():
        b=(folder/n).read_bytes()
        if len(b)!=bs or sha256(b).hexdigest()!=digest:
            raise ValueError(f"Exact source bytes changed: {n}")
        src[n]=b
    p=json.loads(src["registry.original"])["protocolSection"]
    identification=p["identificationModule"]
    assert identification["nctId"]=="NCT05501730" and identification["orgStudyIdInfo"]["id"]=="HEMCS-038"
    status=p["statusModule"]
    design=p["designModule"]
    assert status["overallStatus"]=="COMPLETED"
    assert design["studyType"]=="OBSERVATIONAL" and design["designInfo"]["timePerspective"]=="RETROSPECTIVE"
    assert design["enrollmentInfo"]=={"count":128,"type":"ACTUAL"}
    site=p["contactsLocationsModule"]["locations"]
    assert len(site)==1 and tuple(site[0][k] for k in ("facility","city","state","country"))==("Yavapai Regional Medical Center","Prescott","Arizona","United States")
    assert any(z["pmid"]=="37069685" for z in p["referencesModule"]["references"])
    assert p["sponsorCollaboratorsModule"]["leadSponsor"]["name"]=="HemoSonics LLC"
    x=ET.fromstring(src["pmc.original"])
    ids={z.get("pub-id-type"):z.text for z in x.findall(".//article-meta/article-id")}
    assert (ids["pmcid"],ids["pmcid-ver"],ids["pmid"],ids["doi"])==("PMC10109219","PMC10109219.2","37069685","10.1186/s13019-023-02245-x")
    abstract=" ".join(" ".join(x.find(".//article-meta/abstract").itertext()).split())
    assert re.search(r"64 patients were enrolled prior .*?64 patients were enrolled after",abstract)
    text=lambda e:" ".join(" ".join(e.itertext()).split())
    paragraphs=[text(e) for e in x.findall(".//body//p")]
    assert any("Beginning in October 2019" in t and "was instituted at YRMC" in t for t in paragraphs)
    assert any("January 2019 through April 2021" in t for t in paragraphs)
    assert any("65 patients underwent a cardiac surgical procedure" in t and "QPlus System" in t for t in paragraphs)
    funding=[text(e) for e in x.findall(".//back//p")]
    assert any("provided funding for IRB fees and data extraction" in t for t in funding)
    published=x.find(".//article-meta/pub-date[@pub-type='epub']")
    assert published is not None
    published_date="-".join((published.findtext("year"),published.findtext("month").zfill(2),published.findtext("day").zfill(2)))
    licence=x.find(".//permissions/license")
    assert licence is not None and "Creative Commons Attribution 4.0 International License" in text(licence)
    return {
      "registry":{"id":identification["nctId"],"protocol":identification["orgStudyIdInfo"]["id"],
                  "status":status["overallStatus"],"design":"Retrospective observational study",
                  "studyStart":status["startDateStruct"]["date"],"studyCompletion":status["completionDateStruct"]["date"],
                  "actualEnrollment":128,"sponsor":"HemoSonics LLC"},
      "report":{"pmid":ids["pmid"],"pmcid":ids["pmcid"],"doi":ids["doi"],"licence":"https://creativecommons.org/licenses/by/4.0/",
                 "publishedDate":published_date,"device":"Quantra QPlus","reportedUseIntroducedMonth":"2019-10","dataFromMonth":"2019-01","dataThroughMonth":"2021-04",
                 "beforeAnalyzed":64,"afterAnalyzed":64,"postPeriodProcedureCountBeforeExclusion":65,
                 "manufacturerFundingScope":"Research ethics review fees and data extraction"},
      "site":{"asFiled":site[0]["facility"],"city":site[0]["city"],"state":site[0]["state"],"country":site[0]["country"]},
      "originals":[{"url":url,"bytes":n,"sha256":d} for url,n,d in PINS.values()]
    }

if __name__=="__main__":
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument("folder",type=Path)
    a.add_argument("--out",type=Path,required=True)
    q=a.parse_args()
    q.out.write_text(json.dumps(replay(q.folder),indent=2)+"\n")
