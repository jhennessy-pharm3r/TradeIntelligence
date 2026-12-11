"""Exact research-site metadata, not evidence of installation or purchases."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET

DOI = '10.1111/ijlh.70168'
PMCID = 'PMC13555124'
NCT = 'NCT05422157'
PINS = {
    'article-a.xml': (155581, 'ff430693294844efa8b5c1f8443907fba5e0c7d0e6d4b508e0f7f698137b059e',
                      'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC13555124/fullTextXML'),
    'registry-a.json': (14767, 'ded118e002b12f8cc699dfeff8dd06997c6b80c476ad8986eb9628fece2a2f5d',
                        'https://clinicaltrials.gov/api/v2/studies/NCT05422157'),
}


def text(node):
    return ' '.join(''.join(node.itertext()).split())


def study_sites(methods):
    m = re.search(r'conducted at nine Spanish \[([^\]]+)\], and three Portuguese \(([^()]+)\) centers', methods)
    if not m:
        raise ValueError('explicit study-center list missing')
    rows = []
    for item in re.split(r'(?<=\)),\s*', m[1]):
        name, sep, place = item.rpartition(' (')
        if not sep or not place.endswith(')'):
            raise ValueError('unexpected Spanish center label')
        rows.append({'country': 'ES', 'centerAsNamed': name, 'locationAsNamed': place[:-1]})
    if len(rows) != 9:
        raise ValueError('expected nine named Spanish centers')
    portugal = m[2].replace(', and ', ', ').split(', ')
    if len(portugal) != 3:
        raise ValueError('expected three named Portuguese centers')
    rows.extend({'country': 'PT', 'centerAsNamed': name} for name in portugal)
    if len({r['centerAsNamed'] for r in rows}) != 12:
        raise ValueError('duplicate study center')
    return rows


def article(raw):
    root = ET.fromstring(raw)
    if (root.findtext('.//article-id[@pub-id-type="doi"]'), root.findtext('.//article-id[@pub-id-type="pmcid"]')) != (DOI, PMCID):
        raise ValueError('unexpected article identity')
    if 'ST Genesia Analyzer' not in text(root.find('.//article-title')):
        raise ValueError('article does not name the analyzer family')
    abstract = text(root.find('.//abstract')).replace('‐','-')
    if 'across 12 laboratories' not in abstract or 'STG-ThromboScreen' not in abstract:
        raise ValueError('published laboratory count or named assay changed')
    (methods,) = [s for s in root.findall('.//sec') if s.findtext('title') == 'Study Design']
    (funding,) = [s for s in root.findall('.//sec') if s.findtext('title') == 'Funding']
    if 'company provided study reagents and technical support' not in text(funding):
        raise ValueError('funding support description changed')
    (lic,) = root.findall('.//license')
    license_links = [v for el in lic.iter() for v in el.attrib.values() if 'creativecommons.org/licenses/by/' in v]
    if len(set(license_links)) != 1:
        raise ValueError('unexpected license locator')
    return {'doi': DOI, 'pmcid': PMCID, 'methodsLocator': '§2.1 Study Design',
            'analyzerFamily': 'ST Genesia', 'assayAsNamed': 'STG-ThromboScreen',
            'centers': study_sites(text(methods)), 'reportedStudySupport': ['study reagents', 'technical support'],
            'licenseLocator': license_links[0]}


def registry(raw):
    root = json.loads(raw)
    p = root['protocolSection']
    ident, state, design = (p[k] for k in ('identificationModule','statusModule','designModule'))
    if ident['nctId'] != NCT or ident['orgStudyIdInfo']['id'] != 'RNI 2021 LEBRETON 3 (EVIGE)':
        raise ValueError('unexpected separate registry identifier')
    if design['studyType'] != 'OBSERVATIONAL' or state['overallStatus'] != 'COMPLETED' or state['completionDateStruct']['type'] != 'ACTUAL':
        raise ValueError('unexpected registered study scope')
    if ident['briefTitle'].find('ST Genesia System') < 0 or root['hasResults'] is not False:
        raise ValueError('unexpected family title or results availability')
    locations = p['contactsLocationsModule']['locations']
    if len(locations) != 1 or locations[0]['country'] != 'France':
        raise ValueError('registry location scope changed')
    return {'nctId': NCT, 'statusAsFiled': state['overallStatus'],
            'actualCompletionAsFiled': state['completionDateStruct']['date'], 'hasResultsAsFiled': False,
            'listedSites': [{k: locations[0][k] for k in ('facility','city','country')}]}


def replay(captures):
    original, pins = {}, {}
    for name, (size, sha, url) in PINS.items():
        raw = (captures / name).read_bytes()
        if (len(raw), hashlib.sha256(raw).hexdigest()) != (size, sha):
            raise ValueError(f'{name} changed; requalify')
        original[name] = raw
        pins[name] = {'url': url, 'bytes': size, 'sha256': sha}
    return {'sourcePins': pins, 'iberianArticle': article(original['article-a.xml']), 'separateFrenchRegistry': registry(original['registry-a.json']),
            'mergedStudyIdentities': 0, 'newInstalledInstruments': 0, 'newProductVariantMatches': 0, 'newTradeObservations': 0}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('captures', type=Path)
    parser.add_argument('--expect', type=Path)
    args = parser.parse_args()
    output = replay(args.captures)
    if args.expect and output != json.loads(args.expect.read_text()):
        raise ValueError('expected receipt changed')
    print(json.dumps(output, indent=2, ensure_ascii=False))
