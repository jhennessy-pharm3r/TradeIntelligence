"""Project only historical address fields of exact-FEI public FDA refusal lines."""
import argparse
from collections import Counter
import csv
from datetime import datetime
from hashlib import sha256
import io
import json
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

TARGETS = ('3002806856', '3009022753')
URL = 'https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_'
ARCHIVES = {
    '2002-2006': ('REFUSAL_ENTRY_2002_2006.csv','443c6bdb027cee14e85ce57e5f78e765e05ead8c693bea332f6bb9587d46e2f2'),
    '2007-2010': ('REFUSAL_ENTRY_2007_2010.csv','50e5b988e5a9bef44087691232365e50ba67c2da55b9f45de706cb4ac40b988c'),
    '2011-2013': ('REFUSAL_ENTRY_2011_2013.csv','5fa927c5e8702772b4584495c75685081f58175697f705e49e90539a01f05638'),
    '2024-present': ('REFUSAL_ENTRY_2024-Oct2026.csv','3600b9473c27352272a1abb58593331681cda5f3bf6260fdd5438212e33b164a'),
}
FIELDS = {
    'manufacturer_fei': 'MFG_FIRM_FEI_NUM', 'manufacturer_name_as_reported': 'LGL_NAME',
    'address_line_1_as_reported': 'LINE1_ADRS', 'address_line_2_as_reported': 'LINE2_ADRS',
    'locality_as_reported': 'CITY_NAME', 'province_as_reported': 'PROVINCE_STATE',
    'manufacturer_country_as_reported': 'ISO_CNTRY_CODE',
}
OPAQUE_COLUMNS = ('ENTRY_NUM', 'RFRNC_DOC_ID', 'LINE_NUM', 'LINE_SFX_ID')
GAPS = ('2014-2018', '2019-2023')


def require(ok, why):
    if not ok:
        raise ValueError(why)


def project(reader):
    require((set(FIELDS.values()) | set(OPAQUE_COLUMNS) | {'REFUSAL_DATE'}) <= set(reader.fieldnames or []),
            'Unexpected FDA source schema')
    data_records, matches = 0, []
    for data_records, row in enumerate(reader, 1):
        if row['MFG_FIRM_FEI_NUM'] not in TARGETS:
            continue
        values = {key: row[source] for key, source in FIELDS.items()}
        require(all(isinstance(v, str) for v in values.values()), 'Malformed exact-FEI source row')
        date = datetime.strptime(row['REFUSAL_DATE'].strip(), '%d-%b-%y').date().isoformat()
        opaque_parts = [row[k].strip() for k in OPAQUE_COLUMNS] + [date]
        observation_id = 'fda-refusal-line-' + sha256('|'.join(opaque_parts).encode()).hexdigest()[:20]
        matches.append(dict(values, observation_id=observation_id, refusal_date=date,
                            data_record=data_records, csv_physical_line_at_record_end=reader.line_num))
    require(len({row['observation_id'] for row in matches}) == len(matches), 'Duplicate exact FDA observation')
    return data_records, matches


def extract(blobs):
    sources, findings = [], []
    for group, (member, digest) in ARCHIVES.items():
        original = blobs[group]
        require(sha256(original).hexdigest() == digest, 'Original FDA archive changed: ' + group)
        with ZipFile(io.BytesIO(original)) as z:
            entry = z.getinfo(member)
            with io.TextIOWrapper(z.open(entry), encoding='latin-1', newline='') as file:
                scanned, matched = project(csv.DictReader(file))
        counts = Counter(r['manufacturer_fei'] for r in matched)
        sources.append(dict(group=group, url=URL+group+'.zip', bytes=len(original), sha256=digest,
                            member=member, member_crc32=f'{entry.CRC:08x}', data_records_scanned=scanned,
                            exact_fei_rows={fei: counts[fei] for fei in TARGETS}))
        findings.extend(dict(r, source_group=group, source_member=member, evidence_grain='FDA refusal line; manufacturer as reported') for r in matched)
    require(len({r['observation_id'] for r in findings}) == len(findings), 'Duplicate observation across archives')
    return dict(sources=sources, scoped_archives_without_originals=list(GAPS), requested_exact_feis=list(TARGETS),
                source_records_scanned=sum(s['data_records_scanned'] for s in sources), observations=findings)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group=parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--originals', type=Path, help='Directory holding the four original <group>.zip files')
    group.add_argument('--fetch-official', action='store_true', help='Read the four exact public FDA original URLs')
    args=parser.parse_args()
    if args.originals:
        blobs={k:(args.originals/(k+'.zip')).read_bytes() for k in ARCHIVES}
    else:
        blobs={}
        for k in ARCHIVES:
            with urlopen(URL+k+'.zip', timeout=30) as response:
                data=response.read(12_000_001)
            require(len(data) <= 12_000_000, 'Source exceeds bounded size')
            blobs[k]=data
    scope=extract(blobs)
    receipt=json.loads(Path(__file__).with_name('historical-refusal-address-receipt.json').read_text())
    require(scope == receipt['projection'], 'Checked projection changed')
    print(json.dumps({k:v for k,v in scope.items() if k != 'sources'}, indent=2))


if __name__ == '__main__':
    main()
