"""Rebuild the dated, exact-FEI audit from original FDA response bytes and HTTP receipts."""
import hashlib
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlencode

d = Path(sys.argv[1])
root = Path(__file__).resolve().parents[2]
baseline = root / 'docs/audits/data-consolidation-baseline-2026-12-03.json'
body = baseline.read_bytes()
history = json.loads(body)['history']
cohort = [r for r in history['candidateFeis'] if r['fei'] in history['uncoveredByOlderRegistryCheck']]
assert len(cohort) == len({r['fei'] for r in cohort}) == 8
assert all(not r['coveredByOlderCurrentRegistryCheck'] and
           r['identityDisposition'] == 'candidate-historical-identity-unresolved' for r in cohort)
date = sys.argv[2]
assert re.fullmatch(r'\d{4}-\d{2}-\d{2}', date)

def capture(fei, expected_status):
    status, content_type, n = (d / (fei + '.status')).read_text().split(' ', 2)
    raw = (d / (fei + '.json')).read_bytes()
    assert int(status) == expected_status and content_type == 'application/json;' and n.startswith('charset=utf-8 ')
    assert len(raw) == int(n.split()[-1])
    return json.loads(raw), {
        'fei': fei, 'httpStatus': int(status),
        'url': 'https://api.fda.gov/device/registrationlisting.json?' + urlencode(
            {'search': 'registration.fei_number:"' + fei + '"', 'limit': 1}),
        'sourceBytes': len(raw), 'sourceSha256': hashlib.sha256(raw).hexdigest()
    }

control, control_receipt = capture('2245451', 200)
rec = control['results'][0]['registration']
assert rec['fei_number'] == rec['registration_number'] == '2245451'
assert rec['name'] == 'DIAGNOSTICA STAGO, INC.' and control['meta']['results']['total'] == 117
control_receipt.update(reportedDatasetUpdate=control['meta']['last_updated'],
                       resultRows=117, reportedEstablishment=rec['name'])
rows = []
for r in cohort:
    negative, receipt = capture(r['fei'], 404)
    assert negative == {'error': {'code': 'NOT_FOUND', 'message': 'No matches found!'}}
    rows.append(dict(receipt, reportedNames=r['reportedNames'], reportedManufacturerCountryCodes=r['reportedManufacturerCountryCodes'],
        observedArchiveMonths=r['observedArchiveMonths'], lookupStatus='no-exact-match',
        historicalIdentity='unresolved'))
print(json.dumps({'checkedOn': date, 'baselineSha256': hashlib.sha256(body).hexdigest(),
    'sourceFields': 'Exact registration.fei_number, one search per FEI with limit=1',
    'positiveControl': control_receipt, 'candidateRows': rows}, indent=2))
