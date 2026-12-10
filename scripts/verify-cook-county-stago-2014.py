"""Replay approved correction and distinct-check counts against pinned originals."""
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys


PINS = {
    'board-agenda2014.pdf': (1558970, '859521fec1c7e24b4cf6d96c34ff51b715a83b6776a5cd26c7402d0bfe8bb229'),
    'finance-minutes2015.pdf': (3762044, 'bc75897af3665072a4d3fd0a1106273ad8dd77c993449400c5f50a7ae26a195a'),
    'exta-e29u.json': (151589, 'eaa5ef2d9a0df40221fda392611afbf8a425ac5342213bc37c26d3db7aeb6064'),
    'checks.json': (11769, '953ca7e1b2db246c87f39743a218a8f0fe629ae0d1b53398c7bcc17b160c8451'),
    'qh8j-6k63.json': (3, '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570'),
    'H18-25-043.invoice.exact.json': (153774, '346a4295a4c123f6e699597f72b9aef39a30b029db757e0438e3ed94627a138f'),
}


def need(condition, description):
    if not condition:
        raise ValueError(description)


def key(row):
    return tuple(row[f] for f in ('check_number', 'vendor_number', 'vendor_name', 'check_date', 'check_amount'))


def memberships(rows, contract):
    out = defaultdict(set)
    for row in rows:
        need(row['contract_number'] == contract, 'Unexpected contract number in invoice extract')
        need(row['vendor_number'] == '764824' and row['vendor_name'] == 'DIAGNOSTICA STAGO',
             'Unexpected vendor in invoice extract')
        out[key(row)].add(row['invoice_num'])
    need(len({k[0] for k in out}) == len(out), 'Conflicting check fields in invoice extract')
    return out


def verify(folder):
    originals = {}
    for name, (size, digest) in PINS.items():
        body = (folder / name).read_bytes()
        need((len(body), sha256(body).hexdigest()) == (size, digest), f'Original changed: {name}')
        originals[name] = body

    def page(name, num):
        raw = subprocess.check_output(['pdftotext', '-layout', '-f', str(num), '-l', str(num),
                                       str(folder / name), '-'], text=True, encoding='utf-8')
        return ' '.join(raw.split()).casefold()

    agenda = page('board-agenda2014.pdf', 5)
    need('diagnostica stago' in agenda and '1,011,344.00' in agenda, 'Original agenda row changed')
    finance = page('finance-minutes2015.pdf', 2)
    need('moved the approval of request number 1. the motion carried unanimously.' in finance,
         'Committee action changed')
    # PDF p.13 is an image. The approved amount, struck figure, compliance mark,
    # and stamp must be confirmed visually on that exact saved page, not guessed from OCR.
    inv = json.loads(originals['exta-e29u.json'])
    later_inv = json.loads(originals['H18-25-043.invoice.exact.json'])
    cls = json.loads(originals['checks.json'])
    need(json.loads(originals['qh8j-6k63.json']) == [], 'The exact awards-response negative control changed')
    need(len(inv) == 210 and len(later_inv) == 222, 'Invoice row count changed')
    need(len({r['invoice_num'] for r in inv}) == 132 and len({r['po_number'] for r in inv}) == 62,
         'Invoice or PO counts changed')
    need(Counter(r['office_name'] for r in inv) ==
         {'John H. Stroger Jr, Hospital of Cook County': 167, 'Provident Hospital': 38, 'Cermak Health Services': 5},
         'Invoice office counts changed')
    older = memberships(inv, 'H14-25-055')
    later = memberships(later_inv, 'H18-25-043')
    need(len(older) == 60 and len(later) == 81, 'Check denominator changed')
    real = {}
    for row in cls:
        identity = key(row)
        need(identity not in real, 'Duplicate check register key')
        real[identity] = {p.strip() for p in row['invoices_paid'].split(',')}
    need(real.keys() == older.keys() and all(older[z] <= real[z] for z in older), 'Matching check changed')
    need(sum(older[z] < real[z] for z in older) == 10, 'Shared-check membership count changed')
    common = older.keys() & later.keys()
    need(len(common) == 6 and all(not (older[z] & later[z]) for z in common),
         'Cross-contract repeated check or invoice scope changed')
    need(len(older.keys() | later.keys()) == 135, 'Combined distinct check count changed')
    days = sorted(z[3][:10] for z in older)
    need((days[0], days[-1], sum(d > '2017-11-30' for d in days)) == ('2017-03-09', '2020-11-30', 44),
         'Check date scope changed')
    print('210 invoice rows / 60 checks / six shared across cases; 135 distinct checks across both extracts.')


if __name__ == '__main__':
    verify(Path(sys.argv[1]))
