"""Replay named ST Genesia research witnesses, never infer product authorization."""
import argparse
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from xml.etree import ElementTree as ET

PINS = {
    'uk-a.html': (37122, '281c2952b7efd9db1e8de9e6ddeca65bf6449f7d92dced666750b8c0e4c82c98',
                 'https://www.hra.nhs.uk/planning-and-improving-research/application-summaries/research-summaries/inherited-antithrombin-deficiency-v2/'),
    'pubmed-a.xml': (8926, '8d23a402d7b203a14e890cb703ac61a2f38b4e9978b9da7793618f4a7f7c2194',
                     'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=40961717&retmode=xml'),
    'insel-a.html': (121757, 'a5b32303dc3362df7e57a00f45f29fc870923a2bfe8be209ddb3c4c7c0e1eaff',
                     'https://frauenheilkunde.insel.ch/de/studien-und-forschung/studien-geburtshilfe'),
}
DOI = '10.1016/j.thromres.2025.109454'


class DocumentText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data)


def normalize(value):
    return ' '.join(value.split())


def extract_html(raw):
    page = DocumentText()
    page.feed(raw.decode('utf-8'))
    return normalize(' '.join(page.parts))


def uk(source):
    if not re.search(r'\bIRAS ID 284810\b', source) or not re.search(r'\bREC reference 21/NW/0162\b', source):
        raise ValueError('wrong UK research identifiers')
    for literal in ('Sponsor organisation The University of Portsmouth', 'Date of REC Opinion 14 Jun 2021',
                    'Thrombosis clinics at Guy’s and St Thomas’ Hospital'):
        if literal not in source:
            raise ValueError('UK research metadata changed')
    _, result_heading, tail = source.partition('Summary of Results:')
    results, rec_heading, _ = tail.partition('REC name')
    if not result_heading or not rec_heading or 'St Genesia' not in results:
        raise ValueError('no ST Genesia result-summary witness')
    return {'key': '284810', 'ethicsReference': '21/NW/0162', 'ethicsOpinionDate': '2021-06-14',
            'sponsor': 'The University of Portsmouth', 'sampleCollectionSiteAsNamed': "Guy’s and St Thomas’ Hospital",
            'instrumentScope': 'reported research use; analyzer site and product reference not established'}


def paper(raw):
    root = ET.fromstring(raw)
    if root.findtext('.//MedlineCitation/PMID') != '40961717' or root.findtext('.//ArticleId[@IdType="doi"]') != DOI:
        raise ValueError('wrong paper identifiers')
    title = ''.join(root.find('.//ArticleTitle').itertext())
    if 'ST-Genesia' not in title:
        raise ValueError('paper does not name the analyzer family')
    places = {i.text.partition('Electronic address')[0].strip() for i in root.findall('.//Affiliation') if i.text}
    if not any('Bern University Hospital, Bern, Switzerland' in p for p in places) or not any('University of Ottawa' in p for p in places):
        raise ValueError('expected publication affiliations not present')
    abstract = normalize(' '.join(''.join(n.itertext()) for n in root.findall('.//AbstractText')))
    if 'single-center cross-sectional study' not in abstract or 'ST-Genesia' not in abstract:
        raise ValueError('publication design or named analyzer not present')
    date = root.find('.//ArticleDate[@DateType="Electronic"]')
    if [date.findtext(f) for f in ('Year','Month','Day')] != ['2025','09','10']:
        raise ValueError('online publication date changed')
    return {'pmid': '40961717', 'doi': DOI, 'onlinePublicationDate': '2025-09-10',
            'reportedStudyDesign': 'single-center research study', 'namedAffiliations': ['Bern University Hospital', 'University of Ottawa'],
            'instrumentScope': 'reported research use; analyzer site and product reference not established'}


def planned(source):
    match = re.search(r'Bewilligungs-Phase\s+Thrombin-Generation ST-Genesia\s+(.*?)\s+TRUFFLE 2 Studie', source)
    if not match or 'ST Genesia® (STG, Stago, Asnières-sur-Seine, France)' not in match[1]:
        raise ValueError('not the institute’s exact planning-stage entry')
    return {'host': 'Inselspital Bern obstetrics department', 'stageAsDisplayed': 'Bewilligungs-Phase',
            'instrumentScope': 'protocol names the family; no start or completion admitted'}


def replay(captures):
    original, pins = {}, {}
    for filename, (size, sha, url) in PINS.items():
        raw = (captures / filename).read_bytes()
        if len(raw) != size or hashlib.sha256(raw).hexdigest() != sha:
            raise ValueError(f'{filename} changed; requalify')
        original[filename] = raw
        pins[filename] = {'url': url, 'bytes': size, 'sha256': sha}
    return {'instrumentFamily': 'ST Genesia', 'sourcePins': pins, 'ukResearchSummary': uk(extract_html(original['uk-a.html'])),
            'publishedResearch': paper(original['pubmed-a.xml']), 'swissPlannedResearch': planned(extract_html(original['insel-a.html'])),
            'studiesEquated': 0, 'catalogueVariantsAdmitted': 0, 'newFacilityInstallations': 0, 'newShipmentObservations': 0}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('captures', type=Path)
    parser.add_argument('--expect', type=Path)
    args = parser.parse_args()
    result = replay(args.captures)
    if args.expect and result != json.loads(args.expect.read_text()):
        raise ValueError('receipt differs from pinned replay')
    print(json.dumps(result, indent=2, ensure_ascii=False))
