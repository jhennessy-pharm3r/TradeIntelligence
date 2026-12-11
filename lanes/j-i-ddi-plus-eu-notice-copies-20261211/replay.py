"""Verify two regulator-hosted copies of one Stago field safety notice."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

SOURCES = (
    ('ie.pdf', 'Ireland', 'Health Products Regulatory Authority', '2026-02-03', 'February 03, 2026',
     336721, '3561c655910b84ecb5547f27c84565d9e91d5bfc0fa36ef01664bd2a368445e8',
     'https://assets.hpra.ie/data/docs/default-source/product-updates/fsn/field-safety-notices/february-2026/sta-liatest-ddi-plus_diagnostica-stago_advice-regarding-the-use-of-the-device.pdf'),
    ('ro.pdf', 'Romania', 'National Agency for Medicines and Medical Devices of Romania', '2026-01-30', 'January 30, 2026',
     428840, '3c0b1ed63dd96c2d1e647745c241785cdab4c4bed2c744f0a66cb20774b5f447',
     'https://www.anm.ro/_/COMUNICARI%20PRIVIND%20SIGURANTA/222-26.pdf'),
)
KEY, REF, DI = 'RC-25-0050', '00662', '03607450006629'
PINNED_SWISS = (428840, '3c0b1ed63dd96c2d1e647745c241785cdab4c4bed2c744f0a66cb20774b5f447')
APPROVED_SHA = '069f6e154de00915b03491df847439c7cecacfabba56e0cebfcb46c55ccd6821'
TUPLE = re.compile(r'\(01\)(\d{14})\(11\)(\d{6})\(17\)(\d{6})\(10\)(\d{6})\(241\)(\d{5})')


def digest(body):
    return hashlib.sha256(body).hexdigest()


def appendix(page):
    if KEY not in page:
        raise ValueError('exact appendix notice key missing')
    tuples = TUPLE.findall(page)
    if len(tuples) != 9 or len({row[3] for row in tuples}) != 9:
        raise ValueError('expected exactly nine distinct lots')
    if any(di != DI or ref != REF for di, _, _, _, ref in tuples):
        raise ValueError('unexpected exact DI or catalogue reference')
    return sorted((lot, produced, expires) for _, produced, expires, lot, _ in tuples)


def text_page(path, page):
    return subprocess.check_output(['pdftotext', '-f', str(page), '-l', str(page),
                                    '-layout', str(path), '-'], text=True)


def replay(captures, approved):
    prior = approved.read_bytes()
    if digest(prior) != APPROVED_SHA:
        raise ValueError('approved comparison changed; requalify')
    published = json.loads(prior)
    if (published['ref'], published['udiDi'], published['taiwanNotice'],
        published['manufacturerReference']) != (REF, DI, '50785', KEY):
        raise ValueError('approved product scope changed')
    expected = sorted((r['lot'], r['production'], r['expiry']) for r in published['lots'])
    witnesses = []
    for filename, country, publisher, date, printed, size, sha, url in SOURCES:
        path = captures / filename
        raw = path.read_bytes()
        if len(raw) != size or digest(raw) != sha:
            raise ValueError(f'{filename} changed; requalify')
        cover = text_page(path, 1)
        if KEY not in cover or printed not in cover or REF not in cover:
            raise ValueError(f'{filename} exact cover key, date or REF missing')
        if appendix(text_page(path, 3)) != expected:
            raise ValueError(f'{filename} differs from already qualified lot tuples')
        witnesses.append({'publisher': publisher, 'hostJurisdiction': country, 'sha256': sha,
                          'url': url, 'bytes': size, 'coverPage': 1, 'appendixPage': 3,
                          'manufacturerLetterDate': date})
    romanian, = [w for w in witnesses if w['hostJurisdiction'] == 'Romania']
    same_bytes = (romanian['bytes'], romanian['sha256']) == PINNED_SWISS
    if not same_bytes:
        raise ValueError('Romanian copy does not match the prior Swiss original')
    return {'manufacturerNotice': KEY, 'reference': REF, 'udiDi': DI, 'witnesses': witnesses,
            'sameExactAppendixTuples': len(expected), 'newLotTuples': 0,
            'oldSwissOriginalByteEqualToRomanianCopy': same_bytes, 'newShipmentObservations': 0,
            'publishedTaiwanMatches': [r['lot'] for r in published['lots'] if r['listedInTaiwan2026']],
            'approvedComparisonSha256': APPROVED_SHA}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('captures', type=Path)
    ap.add_argument('approved_projection', type=Path)
    ap.add_argument('--expect', type=Path)
    args = ap.parse_args()
    result = replay(args.captures, args.approved_projection)
    if args.expect and result != json.loads(args.expect.read_text()):
        raise ValueError('receipt differed from exact replay')
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == '__main__':
    main()
