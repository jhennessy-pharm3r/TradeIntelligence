"""Replay bounded source scopes for the July 2018 Neoplastine notices."""
import hashlib
import json
from html import unescape
from pathlib import Path
import re
import subprocess
import sys

PINS = {
    "ca": ("html", "https://recalls-rappels.canada.ca/en/alert-recall/sta-system-analyzers-class-2-sta-and-sta-r-evolution-system-coagulation-system", "3d056aa406d4180a8032cbb0bb9c8286d1b7fdee11a4d0bc2155f4d0b7bef47d"),
    "us-plus": ("html", "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRES/res.cfm?id=166649", "14cd25a9e4e61cfde7c22e1ffbe7eb8fc634d8bcd16787e32f770486ad515ddd"),
    "dk": ("pdf", "https://laegemiddelstyrelsen.dk/da/udstyr/sikkerhedsmeddelelser/2018/07/sta-neoplastine-ci-10-and-ci-plus-10/~/media/F8DBFB30DBEC471DB53C7A8D730DC22E.ashx", "29b82e08ff9cfca9646f6fde85940cbc1db65670fe01eefa003bb64302a0f072"),
    "sg": ("pdf", "https://isomer-user-content.by.gov.sg/409/65799b51-f1b3-49d8-b8c8-181ac6f8051a/hsa-6004101-137-18-01_59-fsn.pdf", "19dd630179f94b1a4648df83b6f83c6cb7abc248a96eaa837155353dcb4bf057"),
    "dk-index": ("html", "https://laegemiddelstyrelsen.dk/da/udstyr/sikkerhedsmeddelelser/2018/07/sta-neoplastine-ci-10-and-ci-plus-10/", "9bf3a38019aed8f584167465b6426318cd6031456f8b685232460d6e611a01a8"),
    "sg-index": ("html", "https://www.hsa.gov.sg/announcements/field-safety-notice-jul-2018/", "f4c75aafb4dd5d5247f4d87e8b83122f87992057843fe690e07d5cc950970faf"),
}

def clean(text):
    return " ".join(unescape(re.sub(r"<[^>]+>", " ", text)).split())

def field(html, label):
    matches = re.findall(r"<th\b[^>]*>\s*" + re.escape(label) + r"\s*</th>\s*<td\b[^>]*>(.*?)</td>", html, re.I | re.S)
    assert len(matches) == 1, label
    return clean(matches[0])

def appendix(p2):
    assert "RC-18-0040" in p2 and "LIST OF CONCERNED LOTS (WORLD WIDE)" in p2
    assert "(00666)" in p2 and "(00667)" in p2
    result = {"00666": {}, "00667": {}}
    for line in p2.splitlines():
        for match in re.finditer(r"(?<!\d)(\d{6}(?:\(RX\))?)\s+(20\d\d-\d\d-\d\d)", line):
            ref = "00667" if match.start() < 55 else "00666"
            lot, expiry = match.groups()
            assert lot not in result[ref], (ref, lot)
            result[ref][lot] = expiry
    assert {k: len(v) for k, v in result.items()} == {"00666":5, "00667":39}, {k:len(v) for k,v in result.items()}
    assert result["00667"]["252450"] == "2019-06-30"
    assert result["00667"]["251231(RX)"] == "2018-10-31" and "251231" not in result["00667"]
    return result

def compare(world, us):
    same = sorted(lot for lot in us if lot in world and world[lot] == us[lot])
    denoms = {"usListedLotCount": len(us), "worldwideAppendixLotCount": len(world), "exactLotAndExpiryMatches": len(same)}
    assert len(same) == 13 and sorted(set(us) - set(same)) == ["251231"]
    assert "252450" not in us and us["251231"] == world["251231(RX)"]
    return {**denoms, "exactLots": same, "qualifiedLotHeld": ["251231", "251231(RX)"], "canadianNarrativeLotNotListed": "252450"}

def scan(root):
    retrieved = {}
    raw = {}
    for key, (ext, url, expected) in PINS.items():
        a, b = [root/f"{key}-{suffix}.{ext}" for suffix in ("a","b")]
        payload = a.read_bytes()
        assert payload == b.read_bytes()
        assert hashlib.sha256(payload).hexdigest() == expected, key
        retrieved[key] = {"url":url,"sha256":expected,"bytes":len(payload)}
        raw[key] = payload.decode("utf-8") if ext == "html" else a
    dk_index = clean(raw["dk-index"])
    assert re.search(r"23\. juli 2018", dk_index) and "2018073096" in dk_index and "RC-18-0040" in dk_index
    sg_index = clean(raw["sg-index"])
    assert re.search(r"19 July 2018\s*\|?\s*STA - Néoplastine CI 10 and STA - Néoplastine CI Plus 10", sg_index)
    assert "HSA 600:41/01-137/18/01_59" in sg_index and "All Eights (Singapore) Ptd Ltd" in sg_index
    worldwide = {}
    for key in ("dk","sg"):
        p2 = subprocess.check_output(["pdftotext","-f","2","-l","2","-layout",str(raw[key]),"-"],text=True)
        p1 = subprocess.check_output(["pdftotext","-f","1","-l","1","-layout",str(raw[key]),"-"],text=True)
        assert "July xx" in p1 and "RC-18-0040" in p1
        worldwide[key] = appendix(p2)
    assert worldwide["dk"] == worldwide["sg"]
    ca = clean(raw["ca"])
    assert "Starting date: July 18, 2018 Posting date: August 17, 2018" in ca
    assert all(x in ca for x in ("Identification number: RA-67412","Hazard classification: Type II","Diagnostica Stago SAS","lot 252450"))
    assert ca.count("Model or catalog number 00667") == 5
    assert ca.count("More than 10 numbers, contact manufacturer.") == 5
    us = raw["us-plus"]
    assert "REF 00667" in field(us,"Product")
    assert field(us,"Recall Event ID") == "80826"
    assert field(us,"Recall Number") == "Z-2993-2018"
    assert field(us,"Date Initiated by Firm") == "July 24, 2018" and field(us,"Create Date") == "September 07, 2018"
    assert field(us,"Quantity in Commerce") == "24043 kits" and field(us,"Distribution") == "Nationwide"
    lots = {}
    for lot,expiry,encoded in re.findall(r"(\d{6})\s+(\d{4}-\d{2}-\d{2})\s*\(01\)03607450006674\(11\)\d{6}\(17\)\d{6}\(10\)(\d{6})\(241\)00667",field(us,"Code Information")):
        assert lot == encoded and lot not in lots
        lots[lot] = expiry
    assert len(lots) == 14
    return {
        "pins":retrieved,"copiesCapturedUtcDate":"2026-12-11",
        "manufacturerNotice":{"ref":"RC-18-0040","appendixPage":2,"worldwideCounts":{"00666":5,"00667":39},"sameAppendixAcrossHosts":True,"templateExactLetterDate":None},
        "hosts":{"denmark":{"posted":"2018-07-23","authorityCase":"2018073096"},"singapore":{"indexDate":"2018-07-19","authorityCase":"600:41/01-137/18/01_59","localContactAsListed":"All Eights (Singapore) Ptd Ltd"}},
        "canada":{"notice":"RA-67412","type":"II","started":"2018-07-18","posted":"2018-08-17","headingRowsWithSameRef":5,"ref":"00667","narrativeLot":"252450","additionalListedLotsDisclosed":False,"reportedCanadaQuantity":None},
        "us":{"event":"80826","record":"Z-2993-2018","ref":"00667","udiDi":"03607450006674","firmInitiated":"2018-07-24","recordCreated":"2018-09-07","recordQuantityInCommerceKits":24043,"reportedDistribution":"Nationwide",**compare(worldwide["dk"]["00667"],lots)},
        "limitations":{"fiveCanadianHeadingsAreNotFiveRecallCases":True,"worldwideAppendixDoesNotAllocateLocalLotsOrQuantities":True,"legalOrCurrentRoleInferred":False,"shipmentEvidenceAdmitted":False,"changesCanonicalData":False}
    }

if __name__ == "__main__":
    result=scan(Path(sys.argv[1]))
    if len(sys.argv) > 2:
        assert result == json.loads(Path(sys.argv[2]).read_text())
    print(json.dumps(result,ensure_ascii=False,indent=2,sort_keys=True))
