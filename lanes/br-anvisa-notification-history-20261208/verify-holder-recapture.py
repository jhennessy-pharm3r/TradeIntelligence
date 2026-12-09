"""Verify the exact Anvisa CSV and selected public holder/identifier counts."""
import csv
import hashlib
import json
import re
import sys
from pathlib import Path
source=Path(sys.argv[1])
expected=json.loads(Path(__file__).with_name('holder-replay.json').read_text())
raw=source.read_bytes()
assert len(raw)==expected['bytes'] and hashlib.sha256(raw).hexdigest()==expected['sha256']
with source.open(encoding='latin-1',newline='') as f:
    d=csv.DictReader(f,delimiter=';')
    assert d.fieldnames and ('SITUACAO_REGISTRO' in d.fieldnames)==expected['statusColumnPresent']
    n=0; seen=set(); company_rows=0; company_ids=set()
    for row in d:
        n+=1
        ident=row['NUMERO_REGISTRO_CADASTRO'].strip()
        if ident in expected['notFoundInThisSnapshot']:
            seen.add(ident)
        company=re.sub(r'\D','',row['CNPJ_DETENTOR_REGISTRO_CADASTRO'])
        if company==expected['exactHolderCnpj']:
            company_rows+=1; company_ids.add(ident)
assert n==expected['sourceRows']
assert company_rows==expected['exactHolderRows'] and len(company_ids)==expected['exactHolderRegistrationIds']
assert not seen
print(f'Exact export: {n} original rows; holder {company_rows} rows across {len(company_ids)} IDs; five selected historical/related IDs absent from this export only.')
