#!/usr/bin/env python3
"""Replay historic FDA reported firm FEI only; no raw source files are written."""
import argparse
from collections import Counter
from datetime import datetime
from hashlib import sha256
import importlib.util
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import build_opener, HTTPRedirectHandler

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
API = 'https://api.fda.gov/device/recall.json?'
LICENSE = 'https://open.fda.gov/license/'
CDRH = 'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfres/res.cfm?id=104078'
FIELDS = {
    'firm_fei_number': '3005261996', 'recalling_firm': 'Tcoag Us, Incorporated',
    'cfres_id': '104078', 'product_res_number': 'Z-0030-2012', 'res_event_number': '59957',
    'event_date_initiated': '2011-06-13', 'event_date_posted': '2011-10-07',
}
WATCH = ('3005261996', '3004737529', '3008386529')
QUERIES = {
    'recall-fei.json': 'firm_fei_number:"3005261996"',
    'recall-fei-and-number.json': 'firm_fei_number:"3005261996" AND product_res_number:"Z-0030-2012"',
}
SOURCE_URLS = {f: API + urlencode({'search': q, 'limit': 20}) for f, q in QUERIES.items()} | {'cdrh-104078.html': CDRH}
API_PIN = (4722, '218d42e5f6e8d10bbc2f355606fa0aa437f540ebceced6965e847ec05fac7e3d')
CDRH_PIN = (41538, '32ba51839b456cd9c4e59083b832aa62185d3e0fa0828119bf6e3c645e9e067b')
REPO_PINS = {
    'recalls': ('docs/parity/stago-fda-event-reconciliation.json', '534f45f7c498f9641839dced8b1b089d13722a386e0fc47cad5d1c0ae2ae47ee'),
    'roster': ('lanes/b-c-h-organization-eligibility/ledger.json', 'edb4f614b92b1af2381e5e04476019a1b3b32757d3c16ff5b5abaa2b1463a0ad'),
    'archive': ('lanes/c03-archive-marginal-overlap/receipt.json', '93066f9806e042f5cde427b28f314935c532f47e2ad9f3df71535fd275c3e879'),
    'cells': ('lanes/c-g-fda-recall/replay.py', '68100511716f4e0734f71bcd4ff498fd3e2e180eff97ab09d19768f96322c6de'),
    'weekly': ('lanes/c03-fda-registered-import-reporting/replay.py', '9b5a884e296d3c4cd5dae8e9632f6ec5100491e05c9a886a9787227d72eded3b'),
}


def require(ok, why):
    if not ok:
        raise ValueError(why)


def raw_pin(raw, pin):
    require((len(raw), sha256(raw).hexdigest()) == pin, 'Official capture changed; this is a new vintage')
    return raw


def dependency(kind):
    name, digest = REPO_PINS[kind]
    path = ROOT / name
    raw = path.read_bytes()
    require(sha256(raw).hexdigest() == digest, 'Prior scope pin changed: ' + kind)
    return path, raw


def reader(kind):
    path, _ = dependency(kind)
    spec = importlib.util.spec_from_file_location(kind, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def project(doc):
    meta = doc['meta']
    require(meta['license'] == LICENSE and meta['last_updated'] == '2026-12-03',
            'FDA license or source vintage changed')
    require(meta['results'] == {'skip': 0, 'limit': 20, 'total': 1} and len(doc['results']) == 1,
            'The exact FDA query does not reconcile to its one bounded record')
    row = doc['results'][0]
    require(all(row.get(field) == value for field, value in FIELDS.items()), 'Exact reporting role, keys or dates changed')
    return {k: row[k] for k in FIELDS}


def verify_cdrh(raw, row):
    raw_pin(raw, CDRH_PIN)
    parser = reader('cells').Cells()
    parser.feed(raw.decode('utf-8'))
    vals = parser.values
    for heading, key in [('FEI Number', 'firm_fei_number'), ('Recall Number', 'product_res_number'),
                         ('Recall Event ID', 'res_event_number')]:
        require(vals[heading] == row[key], 'CDRH administrative cell disagreement')
    for heading, key in [('Date Initiated by Firm', 'event_date_initiated'), ('Date Posted', 'event_date_posted')]:
        require(datetime.strptime(vals[heading], '%B %d, %Y').date().isoformat() == row[key],
                'CDRH distinct date disagreement')
    require(vals['Recalling Firm/ Manufacturer'].splitlines()[0] == row['recalling_firm'],
            'CDRH source firm label disagreement')


def compare_prior(recalls, roster, archive):
    candidates = [r for r in roster['candidateDispositions'] if r['candidateId'] == 'STAGO-041']
    require(len(candidates) == 1 and candidates[0]['basis'] == 'historical_recall_lead_not_replayed',
            'Frozen roster scope is not the intended historical hold')
    match = [r for r in recalls['records'] if r.get('sourceKey') == 'recall:Z-0030-2012']
    priors = {'reportedFei': 'firm_fei_number', 'eventId': 'res_event_number', 'recallingFirm': 'recalling_firm',
              'initiated': 'event_date_initiated', 'published': 'event_date_posted', 'recallNumber': 'product_res_number'}
    require(len(match) == 1 and match[0]['disposition'] == 'held-original-source-review'
            and match[0]['targetRecord'] is None and all(match[0][a] == FIELDS[b] for a, b in priors.items()),
            'Historical discovery is not a unique exact held row')
    matches = [r for r in archive['historicalFeisAbsentFromBoundedWeeklyListingProjection']['feis']
               if r['fei'] == FIELDS['firm_fei_number']]
    require(len(matches) == 1 and matches[0]['historicalOccurrences'] == 60 and matches[0]['distinctArchiveMonths'] == 18,
            'Distinct upstream manufacturer occurrence accounting changed')
    return {'rosterOnlyLead': 'STAGO-041', 'heldDiscoveryRowsNowSourceChecked': 1,
            'separateUpstreamManufacturerOccurrencesNotRecounted': 60, 'separateUpstreamArchiveMonthsNotRecounted': 18}


def weekly_projection(directory):
    selected = {key: Counter() for key in WATCH}

    def visit(row, _):
        key = row['FEI_NUMBER']
        if key in selected:
            selected[key][row['ADDRESS_TYPE_ID']] += 1

    source = reader('weekly').consume(directory, 'registration', visit, scope_tokens=WATCH)
    require(selected == {WATCH[0]: Counter(), WATCH[1]: Counter(F=1), WATCH[2]: Counter(F=1, U=1)},
            'Case and known-distinct FEI controls do not match')
    require(source['logicalDataRecords'] == 45129 and len(source['ambiguousWidthLocatorsExcluded']) == 1
            and len(source['trailingEmptyFieldLocatorsAligned']) == 1, 'Weekly cohort denominator changed')
    return {
        'packagingDayUnzoned': '2026-11-30', 'screenedRows': 45128, 'quarantinedRows': 1,
        'rawZipSha256': source['sha256'], 'rawMemberCrc32': source['memberCrc32'],
        'historicalFeiFiledAddressRows': selected[WATCH[0]]['F'],
        'historicalFeiAgentAddressRows': selected[WATCH[0]]['U'],
        'otherExactFeiControls': [{'fei': k, 'filedAddressRows': selected[k]['F'], 'agentAddressRows': selected[k]['U']}
                                 for k in WATCH[1:]],
    }


def replay(bodies, weekly):
    for name in QUERIES:
        raw_pin(bodies[name], API_PIN)
    require(bodies['recall-fei.json'] == bodies['recall-fei-and-number.json'], 'Exact query control differs')
    row = project(json.loads(bodies['recall-fei.json']))
    verify_cdrh(bodies['cdrh-104078.html'], row)
    prior = [json.loads(dependency(k)[1]) for k in ('recalls', 'roster', 'archive')]
    return {'historicalReportedRecallingFirmRecord': row, 'boundedRecallRows': 1, 'boundedDistinctFdaEvents': 1,
            'independentWeeklyBoundary': weekly_projection(weekly), 'earlierDiscoveryBoundary': compare_prior(*prior)}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch(url):
    with build_opener(NoRedirect).open(url, timeout=15) as res:
        require(res.status == 200 and res.geturl() == url, 'Original did not return direct HTTP 200')
        raw = res.read(131073)
        require(len(raw) <= 131072, 'Original exceeded bounded request')
        return raw


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--weekly', type=Path, required=True, help='Directory with existing approved Registration.zip')
    group = p.add_mutually_exclusive_group(required=True)
    group.add_argument('--fetch-official', action='store_true')
    group.add_argument('--originals', type=Path, help='Separately authorized exact captures, not in the repository')
    args = p.parse_args()
    bodies = {name: (args.originals / name).read_bytes() if args.originals else fetch(url)
              for name, url in SOURCE_URLS.items()}
    verified = replay(bodies, args.weekly)
    receipt = json.loads((HERE / 'receipt.json').read_text())
    require(verified == receipt['projection'], 'Pinned administrative projection changed')
    print(json.dumps(verified, indent=2))


if __name__ == '__main__':
    main()
