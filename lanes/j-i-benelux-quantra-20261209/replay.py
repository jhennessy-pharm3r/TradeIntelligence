"""Replay the original NLM article records and official hospital directory."""
import hashlib
import html
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

d = Path(sys.argv[1])
pins = {
 "maastricht-pubmed.xml": (9988, "984be9b823f3e4c53a0b0666f9485740df6af550dc2dc81368b6da53d962bb7b"),
 "jolimont-pubmed.xml": (6942, "8564a2d54809e97784757f09c8178214e47de49dfa275cd8787c8fca584aa1de"),
 "jolimont-hospital.html": (164356, "f0c7d9388d38e07ed6947529b542a00cb3484cd76c8d3b80a6e30f66c79bea11"),
}
for name, expect in pins.items():
 raw = (d / name).read_bytes()
 assert (len(raw), hashlib.sha256(raw).hexdigest()) == expect, name

def article(file, pmid, doi, online, abstract_terms, named_affiliation):
 r = ET.parse(d / file)
 assert r.findtext(".//MedlineCitation/PMID") == pmid
 assert r.findtext(".//ArticleIdList/ArticleId[@IdType='doi']") == doi
 assert tuple(x.text for x in r.findall(".//ArticleDate[@DateType='Electronic']/*")) == online
 a = " ".join(" ".join("".join(n.itertext()).split()) for n in r.findall(".//AbstractText"))
 for expected in abstract_terms:
  assert expected in a, (file, expected)
 assert any(named_affiliation in n.text for n in r.findall(".//Affiliation") if n.text)

article("maastricht-pubmed.xml", "39256077", "10.1053/j.jvca.2024.07.046", ("2024","08","07"),
 ("Maastricht University Medical Center, The Netherlands.", "A total of 100 samples were analyzed",
 "standard monitoring of coagulation status", "a concurrent sample was analyzed for the Quantra QPlus"),
 "Central Diagnostic Laboratory, Maastricht University Medical Center")
article("jolimont-pubmed.xml", "41452040", "10.1177/02676591251412308", ("2025","12","26"),
 ("between January and June 2024", "Jolimont's Hospital", "in cardiac operating room",
 "sent directly to the laboratory for analysis", "with Quantra QPlus"),
 "Jolimont Hospital, CHU Helora, Haine-Saint-Paul, Belgium.")
raw = (d / "jolimont-hospital.html").read_text()
t = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", raw)).split())
assert "Rue Ferrer 159" in t and "7100 Haine-Saint-Paul" in t
print("Two NLM study records, online dates and one official hospital directory verified.")
