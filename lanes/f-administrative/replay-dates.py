"""Validate only retained, public primary authority files; no network or raw output."""
from argparse import ArgumentParser
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
import json
import re
import subprocess
import xml.etree.ElementTree as ET


DATES = ('2025-04-01', '2026-04-01', '2026-11-27', '2026-11-30')
CAPTURED = '2026-12-02'
# The annual edition source is independent of the versioner, not the official
# effective date. Only the already reviewed provisions/paragraphs are selected.
SCOPES = (
    ('fda-registration', 'ecfr-807-39', '21', '8', '807.39', 'chapter-I/subchapter-H/part-807/subpart-B', ()),
    ('fda-510k', 'ecfr-807-97', '21', '8', '807.97', 'chapter-I/subchapter-H/part-807/subpart-E', ()),
    ('cbp-invoice', 'ecfr-141-86', '19', '2', '141.86', 'chapter-I/part-141/subpart-F', ('(3)', '(4)', '(10)')),
)
BASE_CFR = 'https://www.ecfr.gov'
BASE_GOV = 'https://www.govinfo.gov/content/pkg/'


def normalize(text):
    return ' '.join(text.split())


class Annual(HTMLParser):
    def __init__(self, raw):
        super().__init__()
        self.captures = {}
        self.stack = []
        self.feed(raw.decode('utf-8', errors='strict'))
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag != 'span':
            return
        style = dict(attrs).get('class', '').split()
        key = next((k for k in ('SECTNO', 'FDSYSNUMTITLE1', 'FDSYSVOLUME', 'FDSYSDATE', 'P') if k in style), '')
        self.stack.append((key, []))

    def handle_endtag(self, tag):
        if tag == 'span' and self.stack:
            key, parts = self.stack.pop()
            if key:
                self.captures.setdefault(key, []).append(normalize(''.join(parts)))

    def handle_data(self, text):
        for _, parts in self.stack:
            parts.append(text)


def single(values, key, prefix):
    found = values.get(key, [])
    if len(found) != 1 or not found[0].startswith(prefix):
        raise ValueError(f'Unexpected annual source {key}')
    return found[0]


def selected(paragraphs, numbers):
    if not numbers:
        if len(paragraphs) != 1 or len(paragraphs[0]) < 50:
            raise ValueError('Expected one complete FDA paragraph')
        return paragraphs
    # Match the first paragraph (a) section, not same-number paragraphs in (h).
    start = [i for i, p in enumerate(paragraphs) if p.startswith('(a) ')]
    if len(start) != 1:
        raise ValueError('Expected exact (a) subsection')
    end = next(i for i, p in enumerate(paragraphs) if i > start[0] and p.startswith('(b) '))
    rows = paragraphs[start[0] + 1:end]
    out = []
    for number in numbers:
        matches = [p for p in rows if p.startswith(number + ' ')]
        if len(matches) != 1:
            raise ValueError(f'Missing or duplicate (a){number}')
        out.append(matches[0])
    return out


def fingerprint(raw):
    if not raw:
        raise ValueError('Empty source original')
    return {'byteCount': len(raw), 'sha256': sha256(raw).hexdigest()}


def fda_issuance(directory):
    file = 'FDA-FR-1977-08-23.pdf'
    original = directory / file

    def page(number):
        return subprocess.run(
            ['pdftotext', '-f', str(number), '-l', str(number), '-layout', str(original), '-'],
            check=True, text=True, capture_output=True).stdout

    opening = page(194)
    if not (opening.startswith('42520 ') and '[Docket No. 76N-0355]' in opening
            and 'PREMARKET NOTIFICATION PROCEDURES' in opening
            and 'EFFECTIVE DATE: September 22, 1977.' in opening
            and re.search(r'AUGUST 23, 1977', page(1))):
        raise ValueError('Expected exact FDA final rule opening and dates')
    scoped = [('fda-registration', 202, 42528, '807.39'), ('fda-510k', 204, 42530, '807.97')]
    for _, physical, printed, section in scoped:
        text = page(physical)
        if not text.startswith(f'{printed} ') or f'§ {section} Misbranding by reference' not in text:
            raise ValueError('Expected exact section page in final rule')
    return {
        'publisher': 'Federal Register (1977 issue archived by U.S. Fish and Wildlife Service)',
        'publishedOn': '1977-08-23',
        'statedEffectiveOn': '1977-09-22',
        'dateLocator': '42 FR 42520, physical PDF page 194',
        'url': 'https://www.fws.gov/sites/default/files/federal_register_document/FR-1977-08-23.pdf#page=194',
        'file': file, **fingerprint(original.read_bytes()),
        'sections': {topic: {'sectionLocator': f'§ {section}, 42 FR {printed}, physical PDF page {physical}'}
                     for topic, physical, printed, section in scoped},
    }


def replay(directory):
    records = []
    for topic, source, title, volume, section, path, numbers in SCOPES:
        annual_pkg = f'CFR-2025-title{title}-vol{volume}'
        annual_name = f'{annual_pkg}-sec{section.replace(".", "-")}.html'
        annual_bytes = (directory / annual_name).read_bytes()
        parsed = Annual(annual_bytes).captures
        if (re.sub(r'\s', '', single(parsed, 'SECTNO', '§')) != f'§{section}'
                or single(parsed, 'FDSYSVOLUME', 'Volume: ') != f'Volume: {volume}'
                or single(parsed, 'FDSYSDATE', 'Date: ') != f'Date: {DATES[0]}'):
            raise ValueError('Wrong section, volume or annual edition')
        single(parsed, 'FDSYSNUMTITLE1', f'Title {title} - ')
        normalized = selected(parsed['P'], numbers)
        annual = {
            'editionDate': DATES[0],
            'publisher': 'U.S. Government Publishing Office (GovInfo)',
            'locator': f'Title {title}, volume {volume}, § {section}' + ('(a)(3), (4), (10)' if numbers else ''),
            'url': f'{BASE_GOV}{annual_pkg}/xhtml/{annual_name}',
            'file': annual_name, **fingerprint(annual_bytes),
        }
        observations = []
        for date in DATES:
            name = f'{section}-{date}.xml'
            raw = (directory / name).read_bytes()
            root = ET.fromstring(raw)
            if root.tag != 'DIV8' or root.get('N') != section or root.get('TYPE') != 'SECTION':
                raise ValueError('Wrong editorial section')
            metadata = json.loads(root.attrib['hierarchy_metadata'])
            if metadata.get('citation') != f'{title} CFR {section}' or metadata.get('path') != (
                f'/on/_SUBSTITUTE_DATE_/title-{title}/section-{section}'
            ):
                raise ValueError('Wrong editorial locator')
            if selected([normalize(''.join(p.itertext())) for p in root.findall('./P')], numbers) != normalized:
                raise ValueError(f'Selected source text does not agree: {section}, {date}')
            observations.append({
                'observedOn': date,
                'auditUrl': f'{BASE_CFR}/on/{date}/title-{title}/{path}/section-{section}',
                'originalUrl': f'{BASE_CFR}/api/versioner/v1/full/{date}/title-{title}.xml?section={section}',
                'file': name, **fingerprint(raw),
            })
        records.append({'topicId': topic, 'sourceId': source, 'effectiveFrom': None, 'effectiveThrough': None,
                        'annualEdition': annual, 'observations': observations})
    return {'schemaVersion': '1.0', 'capturedOn': CAPTURED, 'records': records, 'fdaOriginalIssuance': fda_issuance(directory)}


def main():
    parser = ArgumentParser()
    parser.add_argument('originals', type=Path)
    parser.add_argument('--check', type=Path)
    args = parser.parse_args()
    data = replay(args.originals)
    rendered = json.dumps(data, indent=2, ensure_ascii=False) + '\n'
    if args.check:
        if rendered != args.check.read_text(encoding='utf-8'):
            raise ValueError('Receipt does not match exact originals')
        print(f"{len(data['records'])} annual sections and {sum(len(r['observations']) for r in data['records'])} dated original observations plus the FDA final-rule original match")
    else:
        print(rendered, end='')


if __name__ == '__main__':
    main()
