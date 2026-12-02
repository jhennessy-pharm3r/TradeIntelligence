"""Validate retained Canadian public references and classify a hypothetical record's grain. Offline only."""
import argparse
from datetime import date
from hashlib import sha256
from html import unescape
from pathlib import Path
import json
import re

SOURCE_NAMES = frozenset(('law-s26.html', 'law-s44.html', 'mdall.html', 'mdel.html',
                          'law-reuse.html', 'guidance-reuse.html'))
KINDS = {'device-record', 'establishment-record'}
KEYS = {'scenario', 'jurisdiction', 'subject', 'question_date', 'record_kind',
        'observed_on', 'date_basis', 'identity', 'record_state'}


def require(test, message):
    if not test:
        raise ValueError(message)


def visible(raw):
    return ' '.join(unescape(re.sub(r'<[^>]*>', ' ', raw)).replace('\ufeff', '').split())


def extract_anchor_paragraph(raw, key):
    anchors = list(re.finditer(r'\bid=[\'" ]+[ ]*' + re.escape(key) + r'[\'"]', raw))
    require(len(anchors) == 1, 'wrong provision anchor')
    i = anchors[0].start()
    start = raw.rfind('<p ', 0, i)
    end = raw.find('</p>', i)
    require(start >= 0 and end > i, 'no provision paragraph')
    return visible(raw[start:end])


def replay(receipt, originals):
    sources = receipt['sources']
    require(set(sources) == SOURCE_NAMES, 'wrong capture allowlist')
    texts = {}
    for name, pin in sources.items():
        body = (originals / name).read_bytes()
        require(pin['httpStatus'] == 200 and len(body) == pin['bytes']
                and sha256(body).hexdigest() == pin['sha256'], 'unpinned body: ' + name)
        texts[name] = body.decode('utf-8')
    consolidation = receipt['consolidation']
    header = (f"Regulations are current to {consolidation['currentTo']} "
              f"and last amended on {consolidation['lastAmended']}.")
    require(all(header in visible(texts[k]) and f"Date modified: {consolidation['pageModified']}" in visible(texts[k])
                for k in ('law-s26.html', 'law-s44.html')), 'law snapshot header drift')
    require('manufacturer of the device holds a licence in respect of that device'
            in extract_anchor_paragraph(texts['law-s26.html'], 's-26'), 'device-licence object drift')
    require('holds an establishment licence' in extract_anchor_paragraph(texts['law-s44.html'], 's-44'),
            'establishment-licence object drift')
    mdall, mdel = visible(texts['mdall.html']), visible(texts['mdel.html'])
    require(all(v in mdall for v in ('MDALL contains product-specific information',
                'Search Active Licences', 'Search Archived Licences',
                'Page details ' + receipt['guidance']['mdallPageDetailsDate'])), 'MDALL scope/date drift')
    require(all(v in mdel for v in ('The MDEL listing contains information about the licensed establishment',
                'does not maintain a list of products', 'does not constitute approval of any specific medical devices'))
            and f"dateModified: \"{receipt['guidance']['mdelStructuredPageModified']}\"" in texts['mdel.html'],
            'MDEL scope or metadata drift')
    require('not represented as an official version' in visible(texts['law-reuse.html']),
            'federal law reuse wording drift')
    require('Non-commercial reproduction' in visible(texts['guidance-reuse.html'])
            and 'Commercial reproduction' in visible(texts['guidance-reuse.html']),
            'guidance terms wording drift')
    require(consolidation['effectiveFrom'] is None and consolidation['effectiveUntil'] is None,
            'consolidation is not an effective interval')
    return {'sourceBodiesMatched': len(texts), 'hypotheticalRuleImplemented': True,
            'regulatoryAssessments': 0, 'currentLicenceAssertions': 0}


def iso_day(value):
    if type(value) is not str or re.fullmatch(r'\d{4}-\d{2}-\d{2}', value) is None:
        return False
    try:
        return date.fromisoformat(value).isoformat() == value
    except ValueError:
        return False


def review_record(facts):
    """Never returns applicability, eligibility, current status or authorization."""
    if type(facts) is not dict or set(facts) != KEYS:
        return 'insufficient-evidence'
    if not all(v is None or type(v) is str for v in facts.values()):
        return 'insufficient-evidence'
    if facts['scenario'] != 'hypothetical-ordinary-equipment' or facts['jurisdiction'] != 'CA':
        return 'outside-scope'
    if facts['subject'] not in KINDS or facts['record_kind'] not in KINDS:
        return 'insufficient-evidence'
    if (facts['subject'] != facts['record_kind'] or facts['identity'] == 'mismatch'):
        return 'scope-conflict'
    if facts['identity'] != 'exact' or facts['record_state'] not in {'as-shown', 'archived'}:
        return 'insufficient-evidence'
    if (facts['date_basis'] != 'explicit-source-observation-day'
            or not iso_day(facts['question_date']) or not iso_day(facts['observed_on'])):
        return 'insufficient-evidence'
    # Neither an earlier nor a later capture can answer this exact-day question.
    if facts['question_date'] != facts['observed_on']:
        return 'insufficient-evidence'
    if facts['record_state'] == 'archived':
        return 'historical-only'
    return 'same-type-evidence-only'


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('originals', type=Path)
    p.add_argument('--receipt', type=Path, default=Path(__file__).with_name('receipt.json'))
    a = p.parse_args()
    print(json.dumps(replay(json.loads(a.receipt.read_text()), a.originals), sort_keys=True))
