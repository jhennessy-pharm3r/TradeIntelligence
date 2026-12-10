"""Verify one sthemO DDi M EU identity and two government-hosted notice copies."""
import csv
import gzip
import hashlib
import json
import re
import subprocess
import sys
from html import unescape
from pathlib import Path

bulk, root = map(Path, sys.argv[1:3])
def pin(path):
    with path.open('rb') as f:
        return {'bytes': path.stat().st_size, 'sha256': hashlib.file_digest(f, 'sha256').hexdigest()}

eu = pin(bulk)
assert eu == {'bytes':1590955384,'sha256':'b303edfdb542eacb197c8652a88601c2e2fab2c442c78580462dd5cf54d6a92b'}
di, ref, lot, srn = '03607450012347','01234','275386','FR-MF-000017089'
cols = ['MF_NAME','MF_SRN','TRADE_NAME','REFERENCE','PRIMARY_DI','BASIC_UDI','UDI_DI_DATA_ULID','VERSION_NUMBER']
matches = []
with gzip.open(bulk, 'rt', encoding='utf-8', newline='') as f:
    r = csv.reader(f, strict=True)
    hdr = next(r)
    assert len(hdr) == len(set(hdr)) == 60
    ix = [hdr.index(k) for k in cols]
    for n, row in enumerate(r, 1):
        assert len(row) == 60, n
        if row[ix[4]] == di or (row[ix[1]] == srn and row[ix[3]] == ref):
            matches.append({k:row[i] for k,i in zip(cols,ix)})
assert n == 8_156_374 and matches == [dict(zip(cols, (
    'Diagnostica Stago',srn,'sthemO DDi M',ref,di,'36074509DDI00054J','01HQ6CVMWDASBHJ62CBBWM60GE','1'
)))]
notices = []
for spec in [
    ('nl','NL','IGJ','2026-07-31',r'31\s+Juli,\s+2026','https://www.igj.nl/site/binaries/site-content/collections/documents/fsn-2026/11/18/diagnostica-stago-sthemo-ddi-m/fame-2607-01052-diagnostica-stago-sthemo-ddi-m.pdf'),
    ('de','DE','BfArM','2026-07-29',r'29\.\s+Juli\s+2026','https://www.bfarm.de/SharedDocs/Kundeninfos/DE/08/2026/35007-26_kundeninfo_de.pdf?__blob=publicationFile'),
]:
    stem, jurisdiction, host, date, date_token, url = spec
    pdf = root / (stem+'.pdf')
    text = subprocess.check_output(['pdftotext','-layout','-f','1','-l','1',pdf,'-']).decode()
    assert re.search(date_token, text) and 'RC-26-0038' in text
    assert re.search(r'STHEMO DDI M\s*\(ref\. 01234\)\s*(lot|charge)\s*275386',text,re.I)
    hit=re.findall(r'\(01\)(\d+)\(11\)(\d{6})\(17\)(\d{6})\(10\)(\d+)\(241\)(\d+)',text)
    assert hit == [('3607450012347','251130','270228',lot,ref)]
    printed = hit[0][0]
    assert printed.zfill(14) == di
    assert sum(int(d)*(3 if k%2==0 else 1) for k,d in enumerate(reversed(di[:-1])))%10 == (10-int(di[-1]))%10
    notices.append(dict(pin(pdf),jurisdiction=jurisdiction,host=host,url=url,printedDate=date,pdfPage=1,
                  actionReference='RC-26-0038',reference=ref,lot=lot,printedDeviceIdentifier=printed,
                  comparisonPrimaryDi=di,manufactureDate='2025-11-30',expiryDate='2027-02-28'))
def status(file):
    return int(re.findall(r'^HTTP/\S+ (\d+)',(root/file).read_text(),re.M)[-1])
lookup=root/'gudid.json'
assert status('gudid.headers')==404 and json.loads(lookup.read_text())=={'error':'No device found for DI '+di}
assert status('nl.headers')==status('de.headers')==status('fda.headers')==200
fda=root/'fda.html'
text=' '.join(unescape(re.sub('<[^>]+>',' ',fda.read_text(errors='replace'))).split())
code=text.split('Code Information',1)[1].split('Recalling Firm',1)[0]
assert 'Z-1585-2026' in text and 'Model/Catalog Number: REF 00515' in code and '(01)03607450005158' in code
assert di not in code and lot not in code and 'REF 01234' not in code
print(json.dumps({
 'checkedOn':'2026-12-10',
 'euExtract':dict(eu,url='https://api.datalake.sante.service.ec.europa.eu/eudamed-udi-full?format=csv&api-version=v1.0',rowsScanned=n,sourceDate='2026-12-09'),
 'euDevice':matches[0],
 'noticeCopies':notices,
 'manufacturerActions':1,
 'accessGudidExactLookup':dict(pin(lookup),httpStatus=404,primaryDi=di,url='https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+di),
 'separateFdaRecord':dict(pin(fda),url='https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRES/res.cfm?id=218462',recallNumber='Z-1585-2026',reference='00515',primaryDi='03607450005158')
},indent=2,ensure_ascii=False))
