"""Replay minimized procurement evidence against separately retained publisher originals."""
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
import sys


PINS = {
    'budget2021.pdf': (1809870, '7b8eb3b45ba698fb1d90883b302d01b7ac9517eb9e2f689367dd4deb2b4d6b9e'),
    'request2023.pdf': (1877299, '62fea46900bbe1d5ad379657791ee5342085f95005be53895258f0d0bafef9be'),
    'agenda2023.pdf': (293292, 'c3b495e2baa58a9f5b9bc2d48c1f1822c56203ef1f187be6c7f11799c3c68796'),
    'minutes2023.pdf': (6239554, '7d2d547f0341b653d0b7c6f614fd419e5b6a5c74f4674552134dfc9e389b24da'),
    'compliance2024.pdf': (6699025, '6ff0df7c4a4a315ff2b7473f5a16888a660712f386d9c0835f991fc697656c7f'),
    'H18-25-043.invoice.exact.json': (153774, '346a4295a4c123f6e699597f72b9aef39a30b029db757e0438e3ed94627a138f'),
    'H23-25-117.invoice.exact.json': (3, '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570'),
    'checks.exact.json': (15713, '4fe0c3baf20573a4a36d4f0bca12e6a2f48e95ad835e132f11e16222347dc245'),
}


def demand(condition, message):
    if not condition:
        raise ValueError(message)


def verify(folder):
    originals = {}
    for name, (size, digest) in PINS.items():
        body = (folder / name).read_bytes()
        demand((len(body), sha256(body).hexdigest()) == (size, digest), f'Original changed: {name}')
        originals[name] = body

    def page(name, num):
        raw = subprocess.check_output(['pdftotext', '-layout', '-f', str(num), '-l', str(num),
                                       str(folder / name), '-'], text=True, encoding='utf-8')
        return ' '.join(raw.replace('‐', '-').split()).casefold()

    # Visual review of these same pinned pages is also required before publication.
    budget = page('budget2021.pdf', 95)
    demand(all(s in budget for s in ('h18-25-043 (supplement to gbpa 77000033209)', '882,927.40',
                                      'rental reagent agreement for 4', '870,156.88')), 'Budget rows changed')
    request = page('request2023.pdf', 22)
    demand(all(s in request for s in ('h18-25-043', '05/25/2018', '1,758,084.28', 'h23-25-117',
                                      '900,000', '06/01/2023', '05/31/2026',
                                      'stroger and provident hospitals', 'responsive: pending')), 'Request changed')
    agenda = page('agenda2023.pdf', 9)
    demand('19 execute diagnostica stago' in agenda and '$900,000.00' in agenda, 'Agenda changed')
    minutes = page('minutes2023.pdf', 2)
    demand('friday, september 29, 2023' in minutes and '9, 11, 12, 17, 18, 19, 21 and 22' in minutes
           and 'pending review by contract compliance' in minutes
           and 'approval of the contracts and procurement items' in minutes, 'Board action changed')
    compliance = page('compliance2024.pdf', 120)
    demand('h23-25-117' in compliance and 'diagnostica stago,' in compliance and '$900,000.00' in compliance,
           'Compliance source changed')
    invoices = json.loads(originals['H18-25-043.invoice.exact.json'])
    checks = json.loads(originals['checks.exact.json'])
    demand(json.loads(originals['H23-25-117.invoice.exact.json']) == [], 'Later exact query is not empty')
    demand(len(invoices) == 222 and all(r['contract_number'] == 'H18-25-043' for r in invoices),
           'Invoice row count or contract changed')
    demand(len({r['invoice_num'] for r in invoices}) == 166 and len({r['po_number'] for r in invoices}) == 27,
           'Invoice or PO counts changed')
    demand(Counter(r['office_name'] for r in invoices) ==
           {'John H. Stroger Jr, Hospital of Cook County': 143, 'Provident Hospital': 75, 'Cermak Health Services': 4},
           'Invoice office counts changed')
    demand({(r['vendor_number'], r['vendor_name']) for r in invoices} == {('764824', 'DIAGNOSTICA STAGO')},
           'Unexpected seller')
    def key(record):
        return tuple(record[x] for x in ('check_number', 'vendor_number', 'vendor_name', 'check_date', 'check_amount'))
    reported = defaultdict(set)
    for invoice in invoices:
        reported[key(invoice)].add(invoice['invoice_num'])
    recorded = {}
    for check in checks:
        identifier = key(check)
        demand(re.fullmatch(r'[0-9]+', identifier[0]) is not None and identifier not in recorded,
               'Missing or duplicate check identifier')
        recorded[identifier] = {field.strip() for field in check['invoices_paid'].split(',') if field.strip()}
    demand(len(reported) == len(recorded) == 81 and reported.keys() == recorded.keys(), 'Check match changed')
    demand({id[0] for id in recorded} == {id[0] for id in reported} and len({id[0] for id in reported}) == 81,
           'One check number has inconsistent fields')
    demand(all(reported[k] <= recorded[k] for k in recorded), 'A contract-linked invoice is absent on its check')
    demand(sum(reported[k] == recorded[k] for k in recorded) == 70, 'Check exact-invoice count changed')
    demand(sum(reported[k] < recorded[k] for k in recorded) == 11, 'Shared check count changed')
    demand(sum(len(recorded[k] - reported[k]) for k in recorded) == 22, 'Other invoice memberships changed')
    dates = sorted(id[3][:10] for id in recorded)
    demand((dates[0], dates[-1]) == ('2018-10-25', '2023-03-14'), 'Check date range changed')
    projection_path = Path(__file__).resolve().parents[1] / 'src/organization-procurement/cook-county-stago-history.json'
    projection = json.loads(projection_path.read_text())
    prior, later = projection['prior'], projection['later']
    demand(prior['id'] == 'H18-25-043' and later['id'] == 'H23-25-117'
           and prior['id'] != later['id'], 'Projection merges distinct contracts')
    demand((prior['invoiceRows'], prior['invoiceIds'], prior['purchaseOrders']) ==
           (len(invoices), len({r['invoice_num'] for r in invoices}), len({r['po_number'] for r in invoices})),
           'Projection invoice counts changed')
    demand((prior['matchingChecks'], prior['sharedChecks']) ==
           (len(recorded), sum(reported[k] < recorded[k] for k in recorded)), 'Projection check counts changed')
    demand((prior['firstMatchedCheck'], prior['lastMatchedCheck']) == (dates[0], dates[-1]),
           'Projection check dates changed')
    demand([r['rows'] for r in prior['accountingOffices']] == [143, 75, 4]
           and prior['ceilingUsd'] == 1758084.28
           and [r['amountUsd'] for r in prior['reportedBudgetRows']] == [882927.40, 870156.88],
           'Projection office labels or reported values changed')
    demand(later['exactInvoiceRows'] == 0 and later['requestNumber'] == 19
           and later['requestedCeilingUsd'] == 900000 and later['boardMotionDate'] == '2023-09-29'
           and later['requestedStart'] == '2023-06-01' and later['requestedEnd'] == '2026-05-31',
           'Projection later request changed')
    demand(all('totalPaid' not in field and 'checkAmount' not in field for field in prior),
           'Projection introduces a payment amount unsupported by the invoice rows')
    print('Five pinned PDFs; 222 rows / 166 invoice IDs / 27 PO IDs; 81 exact checks, including 11 shared checks; display validated.')


if __name__ == '__main__':
    verify(Path(sys.argv[1]))
