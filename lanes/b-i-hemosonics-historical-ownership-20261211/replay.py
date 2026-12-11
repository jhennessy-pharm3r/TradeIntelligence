from pathlib import Path
from html import unescape
from hashlib import sha256
from subprocess import check_output
import argparse
import re,json

parser = argparse.ArgumentParser(description="Replay the historical ownership source receipt using six pinned local captures.")
parser.add_argument("captures", type=Path)
captures = parser.parse_args().captures
pins={
 "court-a.pdf":"92820b79aa621c5c64c2a8993923f61ed71878530f66a004b29b97e0ae4ce263",
 "court-b.pdf":"92820b79aa621c5c64c2a8993923f61ed71878530f66a004b29b97e0ae4ce263",
 "docket-a.html":"4593abd2c5c86fd0ebecba868035dfa62329958b8e8f8788ce932f0674de12f4",
 "docket-b.html":"bb980bf44276959ead03098efcfea6dcb04da211d3a1cca62bb80c01f20fd0d5",
 "gazette-a.html":"dbe7486810ddffb543bf3e2fa366ea798eb59ecfaf39ebac568d467a36967c91",
 "gazette-b.html":"dbe7486810ddffb543bf3e2fa366ea798eb59ecfaf39ebac568d467a36967c91"
}
bytes_={k:(captures / k).read_bytes() for k in pins}
for name, payload in bytes_.items():
    if sha256(payload).hexdigest() != pins[name]:
        raise SystemExit(f"Digest mismatch: {name}")
assert bytes_["court-a.pdf"]==bytes_["court-b.pdf"] and bytes_["gazette-a.html"]==bytes_["gazette-b.html"]
host="https://www.supremecourt.gov"
docket=host+"/search.aspx?filename=/docket/docketfiles/html/public/20-853.html"
filing=host+"/DocketPDF/20/20-853/172469/20210319162116867_No.%2020-583%20-%20HemoSonics%20Response%20in%20Support%20of%20Petition.pdf"
for x in ("a","b"):
 data=bytes_[f"docket-{x}.html"].decode("utf-8")
 match=re.search(r'<td class="ProceedingDate">Mar 19 2021</td>\s*<td>Brief of respondent HemoSonics LLC filed\.(.*?)</td>',data,re.S)
 assert match and filing in match[1]
assert "No. 20-853" in check_output(["pdftotext","-f","1","-l","1",str(captures / "court-a.pdf"),"-"],text=True)
stmt=check_output(["pdftotext","-f","3","-l","3",str(captures / "court-a.pdf"),"-"],text=True)
assert "RULE 29.6 STATEMENT" in stmt
assert "HemoSonics LLC is a wholly-owned subsidiary of Stago International." in " ".join(re.sub(r"sub-\s+sidiary","subsidiary",stmt).split())
gazette=bytes_["gazette-a.html"].decode("utf-8")
row=next(x for x in gazette.split("</tr>") if "<td>IPR2021-00293</td>" in x).split("<tr>")[-1]
cells=[unescape(re.sub(r'<[^>]+>', ' ',x)).strip() for x in re.findall(r'<td[^>]*>(.*?)</td>',row,re.S)]
assert cells[:3]==["10,746,750","IPR2021-00293","12/14/2020"]
names=["HemoSonics LLC","Holding US POC, Inc.","Holding POC (France)","Stago International (France)","Holding Groupe Diagnostic (France)","Stago Healthcare SAS (France)"]
assert all(n.casefold() in cells[3].casefold() for n in names) and not any(n.casefold() in cells[4].casefold() for n in names)
assert not any("Werfen" in n for n in names)
print(json.dumps({"docket":{"number":"20-853","mainDocument":filing,"source":docket,"filed":"2021-03-19","sourcePhysicalPage":3,"companyDescription":"HemoSonics LLC reported wholly owned under Stago International","directParentNotStated":True},"gazette":{"number":"IPR2021-00293","requestedDate":"2020-12-14","publicationDate":"2021-02-16","source":"https://www.uspto.gov/web/offices/com/sol/og/2021/week07/TOC.htm","entitiesNamedOnPetitionerSide":names,"cannotEstablishOwnershipOrder":True},"pins":pins,"currentOrDirectOwnershipFromCourtNotInferred":True},indent=2,sort_keys=True))
