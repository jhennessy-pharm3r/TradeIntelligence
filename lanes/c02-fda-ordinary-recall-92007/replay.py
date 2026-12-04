#!/usr/bin/env python3
"""Reproduce exact dated FDA recalling-firm fields; never save response bodies."""
import argparse
from datetime import datetime
from hashlib import sha256
import importlib.util
import json
from pathlib import Path
import subprocess
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, build_opener

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
URL = 'https://api.fda.gov/device/recall.json?' + urlencode({'search': 'res_event_number:"92007"', 'limit': 20})
API_PIN = (24883, '360dbc5f494f1aa6f3e1f5459f8a7343d77f1b33ed85286ea629dbfa19364233')
CDRH = 'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfres/res.cfm?id='
DETAIL_PIN = (41186, '006704ce6c75f5c768815edc6a1b149f8ad014fcab280d8f43c478bd0a1576e9')
UPSTREAM = 'd9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf:data/stago/published/recall.json'
UPSTREAM_SHA = '6e8f69be0cb8f6039528c12458260d562b77b93c06163e7df21a30bd451e76de'
TARGETS = {
    '199406': ('Z-1575-2023', 'K151867'),
    '199408': ('Z-1576-2023', 'K093167'),
    '199409': ('Z-1577-2023', 'K130090'),
}
COMMON = {
    'res_event_number': '92007', 'firm_fei_number': '2245451', 'recalling_firm': 'Diagnostica Stago, Inc.',
    'event_date_initiated': '2023-03-22', 'event_date_posted': '2023-05-10', 'product_code': 'JPA',
}
LICENSE = 'https://open.fda.gov/license/'


def require(ok, why):
    if not ok:
        raise ValueError(why)


def pinned(raw, size, digest):
    require((len(raw), sha256(raw).hexdigest()) == (size, digest), 'Changed official capture; review a new vintage')
    return raw


def project(doc):
    meta, source = doc['meta'], doc['results']
    require(meta['license'] == LICENSE and meta['last_updated'] == '2026-12-03', 'Source rights or update vintage changed')
    require(meta['results'] == {'skip': 0, 'limit': 20, 'total': 3} and len(source) == 3,
            'Exact event is not completely represented')
    rows, seen = [], set()
    for idx, row in enumerate(source):
        require(all(row.get(field) == value for field, value in COMMON.items()), 'Different or nested-only source scope')
        key = row['cfres_id']
        require(key in TARGETS and key not in seen, 'Unknown or repeated CDRH key')
        ref, application = TARGETS[key]
        require(row['product_res_number'] == ref and row['k_numbers'] == [application], 'Product record key pairing changed')
        seen.add(key)
        rows.append({'cdrhRecordId': key, 'recallNumber': ref, 'filed510kReference': application, 'apiResultIndex': idx})
    return sorted(rows, key=lambda r: r['cdrhRecordId'])


def crosscheck_discovery(raw, rows):
    require(sha256(raw).hexdigest() == UPSTREAM_SHA, 'Upstream discovery pin changed')
    candidates = json.loads(raw)['records']
    scope = [item['record'] for item in candidates if item['record'].get('res_event_number') == '92007']
    paired = set()
    for item in scope:
        require(all(item.get(k) == v for k, v in COMMON.items()), 'Upstream scope disagreement')
        paired.add(item['product_res_number'])
    require(len(scope) == len(paired) == len(rows) and paired == {r['recallNumber'] for r in rows},
            'Upstream event references disagree')
    return {'inventoryRows': len(candidates), 'exactScopeMatches': len(scope)}


def check_control(raw, selected):
    pinned(raw, *DETAIL_PIN)
    # Reuse the existing vetted FDA table reader without broadening its public output.
    path = ROOT / 'lanes/c-g-fda-recall/replay.py'
    require(sha256(path.read_bytes()).hexdigest() == '68100511716f4e0734f71bcd4ff498fd3e2e180eff97ab09d19768f96322c6de',
            'Existing scoped FDA HTML reader changed; re-review required')
    spec = importlib.util.spec_from_file_location('c_g_cells', path)
    reader = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(reader)
    cells = reader.Cells()
    cells.feed(raw.decode('utf-8'))
    values = cells.values
    for heading, expected in {
        'FEI Number': COMMON['firm_fei_number'], 'Recall Number': selected['recallNumber'],
        'Recall Event ID': COMMON['res_event_number'],
    }.items():
        require(values[heading] == expected, 'CDRH scope disagrees')
    require(values['Recalling Firm/ Manufacturer'].splitlines()[0] == COMMON['recalling_firm'],
            'CDRH recalling-firm label differs')
    for heading, field in [('Date Initiated by Firm', 'event_date_initiated'), ('Date Posted', 'event_date_posted')]:
        require(datetime.strptime(values[heading], '%B %d, %Y').date().isoformat() == COMMON[field],
                'CDRH date disagrees')
    return {'cdrhRecordId': selected['cdrhRecordId'], 'comparedOnly': 'top-level firm, FEI, recall, event and two dates'}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def fetch(url):
    # No alternate route, credentials, retry, disk copy, or oversized source.
    with build_opener(NoRedirect).open(url, timeout=15) as response:
        require(response.status == 200 and response.geturl() == url, 'Original did not return direct HTTP 200')
        data = response.read(131073)
    require(len(data) <= 131072, 'Source exceeds bounded request')
    return data


def replay(api, discovery, control):
    rows = project(json.loads(pinned(api, *API_PIN)))
    return {
        'eventId': COMMON['res_event_number'], 'recallingFirmFei': COMMON['firm_fei_number'],
        'recallingFirmAsReported': COMMON['recalling_firm'], 'firmInitiatedOn': COMMON['event_date_initiated'],
        'fdaPostedOn': COMMON['event_date_posted'], 'productCode': COMMON['product_code'],
        'distinctFdaEvents': 1, 'distinctProductRecallRecords': len(rows), 'records': rows,
        'upstreamDiscovery': crosscheck_discovery(discovery, rows), 'directTableControl': check_control(control, rows[0]),
    }


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--upstream', required=True, help='Directory of the existing read-only ImportDemo Git store')
    source = cli.add_mutually_exclusive_group(required=True)
    source.add_argument('--fetch-official', action='store_true')
    source.add_argument('--originals', type=Path, help='Externally authorized local source copies, not committed here')
    flags = cli.parse_args()
    seed = subprocess.check_output(['git', '-C', flags.upstream, 'show', UPSTREAM])
    api, detail = ((flags.originals / p).read_bytes() for p in ('recall-event.json', '199406.html')) if flags.originals \
        else (fetch(URL), fetch(CDRH + '199406'))
    result = replay(api, seed, detail)
    receipt = json.loads((HERE / 'receipt.json').read_text())
    require(result == receipt['projection'], 'Pinned safe projection changed')
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
