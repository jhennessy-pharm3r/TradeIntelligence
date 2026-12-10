"""Replay the Tcoag narrow identity projection from pinned official bytes."""
from collections import defaultdict
import csv
import gzip
import hashlib
import json
from pathlib import Path
import sys

extract_path, us_dir = map(Path, sys.argv[1:])
receipt = json.loads(Path(__file__).with_name('receipt.json').read_text())
extract = receipt['extract']
assert extract_path.stat().st_size == extract['compressedBytes']
with extract_path.open('rb') as data:
    assert hashlib.file_digest(data, 'sha256').hexdigest() == extract['sha256']
srn = receipt['manufacturer']['srn']
assert len({p['primaryDi'] for p in receipt['rows']}) == len(receipt['rows']) == 15
grouped = defaultdict(list)
with gzip.open(extract_path, 'rt', encoding='utf-8', newline='') as data:
    raw = csv.reader(data, strict=True)
    header = next(raw)
    assert len(header) == len(set(header)) == extract['headerColumnCount']
    cols = tuple(receipt['rows'][0]['eu'][0])
    i_srn, i_name, i_di = (header.index(k) for k in ('MF_SRN','MF_NAME','PRIMARY_DI'))
    projection = [(k,header.index(k)) for k in cols]
    total = 0
    for row in raw:
        total += 1
        assert len(row) == len(header), total
        if row[i_srn] == srn:
            assert row[i_name] == receipt['manufacturer']['asFiled']
            assert len(row[i_di]) == 14 and row[i_di].isascii() and row[i_di].isdigit()
            grouped[row[i_di]].append({k:row[i] for k,i in projection})
assert total == extract['rowsScanned']
repeated = {di for di,rows in grouped.items() if len(rows)>1}
assert receipt['scope'] == {'rows':sum(map(len, grouped.values())), 'uniquePrimaryIds':len(grouped), 'repeatedPrimaryIds':len(repeated)}
assert repeated == {p['primaryDi'] for p in receipt['rows'] if p['us'] is None}
for pin in receipt['rows']:
    di = pin['primaryDi']
    rows = sorted(grouped[di],key=lambda r:r['BASIC_UDI'])
    assert rows == pin['eu']
    if pin['us'] is None:
        assert len(rows) == len({r['BASIC_UDI'] for r in rows}) == 2
        assert {r['VERSION_NUMBER'] for r in rows} == {'1'}
        assert len({r['UUID'] for r in rows}) == 2
        assert len({r['REFERENCE'] for r in rows}) == 1
        assert len({r['APPLICABLE_LEGISLATION_ID'] for r in rows}) == 2
        assert sum(r['BASIC_UDI'] == f'B-{di}' for r in rows) == 1
    else:
        b = (us_dir / f'{di}.json').read_bytes()
        assert len(b) == pin['us']['bytes'] and hashlib.sha256(b).hexdigest() == pin['us']['sha256']
        d = json.loads(b)['gudid']['device']
        primary = [i for i in d['identifiers']['identifier'] if i['deviceIdType'] == 'Primary']
        assert len(primary) == 1 and (primary[0]['deviceId'],primary[0]['deviceIdIssuingAgency']) == (di,'GS1')
        assert len(rows) == 1 and rows[0]['REFERENCE'] == d['versionModelNumber']
        assert d['companyName'] == 'TCOAG IRELAND LIMITED'
        assert all(d[k] == v for k,v in pin['us'].items() if k not in ('bytes','sha256'))
print('8,156,374 source rows; 69 Tcoag rows, 61 distinct primary DIs, eight two-row groups; seven exact U.S. matches.')
