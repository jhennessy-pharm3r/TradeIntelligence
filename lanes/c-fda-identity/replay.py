"""Reproduce exact FDA device establishment facility-address observations."""
import argparse
from collections import Counter
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import urlopen
import zipfile

URL = 'https://www.accessdata.fda.gov/premarket/ftparea/Registration.zip'
API = 'https://api.fda.gov/device/registrationlisting.json'
PIN = 'd9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf'
PATH = 'data/stago/facility_registry.json'
PIN_HASH = '1683bf718570305bf22a6d6c8e56eeb71cc433b3db613312a723ee9227cde997'
ZIP_HASH = '6b6f3f62e4cbb101bf6d52a90087dbeb6314138e4de4dd7a58c75dbde5976cfd'
FIELDS = dict(fei='FEI_NUMBER', registration_number='REGISTRATION_NUMBER', registration_key='REG_KEY',
              establishment_name_as_filed='NAME', address_line_1='ADDRESS_LINE_1', address_line_2='ADDRESS_LINE_2',
              locality_as_filed='CITY', state_as_filed='STATE_ID', country='ISO_COUNTRY_CODE', zip_as_filed='ZIP_CODE',
              postal_code_as_filed='POSTAL_CODE', registration_expiry_year_as_filed='REG_EXPIRY_DATE_YEAR')
SECONDARY = dict(fei='fei_number', registration_number='registration_number',
                 establishment_name_as_filed='name', address_line_1='address_line_1', address_line_2='address_line_2',
                 locality_as_filed='city', state_as_filed='state_code', country='iso_country_code', zip_as_filed='zip_code',
                 postal_code_as_filed='postal_code', registration_expiry_year_as_filed='reg_expiry_date_year')


def check(ok, why):
    if not ok:
        raise ValueError(why)


def sha(blob):
    return hashlib.sha256(blob).hexdigest()


def project(rows, feis):
    counts, sites, agents, total = Counter(), {}, 0, 0
    for total, row in enumerate(rows, 1):
        kind, fei = row['ADDRESS_TYPE_ID'], row['FEI_NUMBER']
        counts[kind] += 1
        if fei not in feis:
            continue
        if kind == 'U':
            agents += 1
            continue
        check(kind == 'F', 'Unexpected selected address type')
        check(fei not in sites, 'Duplicate selected facility FEI')
        site = {key: row[value] for key, value in FIELDS.items()}
        check(all(isinstance(v, str) and '�' not in v for v in site.values()), 'Unreadable selected fields')
        check(all(site[k] for k in ('registration_number', 'registration_key', 'establishment_name_as_filed',
                                  'address_line_1', 'locality_as_filed', 'country')), 'Incomplete selected fields')
        check(re.fullmatch('[0-9]{4}', site['registration_expiry_year_as_filed']), 'Invalid source year')
        sites[fei] = dict(site, address_type_as_filed=kind, data_record=total, logical_record_including_header=total+1)
    return dict(source_data_records=total, source_counts_by_address_type=dict(counts), candidates=len(feis),
                matching_U_rows_excluded=agents, admitted_distinct_feis=len(sites),
                unresolved_feis=sorted(feis - sites.keys()), rows=[sites[k] for k in sorted(sites)])


def extract(original, seed):
    check(sha(seed) == PIN_HASH, 'Seed inventory pin mismatch')
    ledger = json.loads(seed)
    ids = [r['fei'] for r in ledger['facilities'] if r.get('evidence_class') == 'seed']
    check(len(ids) == len(set(ids)) == ledger['seed_fei_count'] == 9, 'Unexpected seed scope')
    check(sha(original) == ZIP_HASH, 'Changed original FDA vintage')
    with zipfile.ZipFile(io.BytesIO(original)) as z:
        check(z.namelist() == ['Registration.txt'], 'Unexpected archive member inventory')
        entry = z.getinfo('Registration.txt')
        with io.TextIOWrapper(z.open(entry), encoding='cp1252', errors='replace', newline='') as f:
            reader = csv.DictReader(f, delimiter='|')
            check((set(FIELDS.values()) | {'ADDRESS_TYPE_ID'}) <= set(reader.fieldnames or []), 'Unexpected input schema')
            projection = project(reader, set(ids))
    primary = dict(url=URL, bytes=len(original), sha256=sha(original), member=entry.filename,
                   member_bytes=entry.file_size, member_crc32=f'{entry.CRC:08x}',
                   member_packaging_timestamp_unzoned=list(entry.date_time))
    return primary, projection


def corroborate(projection):
    positives = {r['fei']: r for r in projection['rows']}
    unknown = set(projection['unresolved_feis'])
    result = []
    for fei in sorted(positives.keys() | unknown):
        uri = API+'?'+urlencode(dict(search=f'registration.fei_number:"{fei}"', limit=1))
        try:
            with urlopen(uri, timeout=25) as res:
                status, blob = res.status, res.read()
        except HTTPError as res:
            status, blob = res.code, res.read()
        d = json.loads(blob)
        row = dict(fei=fei, url=uri, http_status=status, sha256=sha(blob), bytes=len(blob))
        if status == 404:
            check(fei in unknown and d.get('error', {}).get('code') == 'NOT_FOUND', 'Unexpected exact-lookup absence')
            result.append(dict(row, result='not_found_in_secondary_snapshot'))
            continue
        check(status == 200 and fei in positives and len(d['results']) == 1, 'Unexpected exact-lookup result')
        reg = d['results'][0]['registration']
        check(all(reg.get(field) == positives[fei][k] for k, field in SECONDARY.items()),
              'Original and openFDA disagreed for '+fei)
        result.append(dict(row, result='matches_only_reviewed_identity_fields', last_updated=d['meta']['last_updated']))
    return result


def main():
    arg = argparse.ArgumentParser(description=__doc__)
    arg.add_argument('--upstream', required=True)
    arg.add_argument('--archive', type=Path, required=True)
    arg.add_argument('--cross-check-live', action='store_true')
    parsed = arg.parse_args()
    plan = json.loads(Path(__file__).with_name('registration-identity-receipt.json').read_text())
    seed = subprocess.check_output(['git', '-C', parsed.upstream, 'show', PIN+':'+PATH])
    primary, projection = extract(parsed.archive.read_bytes(), seed)
    check(primary == plan['primary'] and projection == plan['projection'], 'Original evidence replay mismatch')
    if parsed.cross_check_live:
        check(corroborate(projection) == plan['secondary'], 'Changed secondary source response vintage')
    print(json.dumps({k:v for k,v in projection.items() if k!='rows'}, indent=2))


if __name__ == '__main__':
    main()
