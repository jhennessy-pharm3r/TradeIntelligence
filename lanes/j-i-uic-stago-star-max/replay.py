"""Verify the runtime projection against the exact public bulletin and two quarterly reports."""
from pathlib import Path
from hashlib import sha256
from decimal import Decimal
from datetime import datetime
import json
import re
import subprocess
import sys

base = Path(sys.argv[1])
here = Path(__file__).resolve().parent
data = json.loads((here.parents[1] / 'src/organization-procurement/uic-stago-star-max.json').read_bytes())
award = data['award']
assert award == dict(id='VLH421', buyer='University of Illinois Chicago', vendor='Diagnostica Stago',
    noticeDate='2026-07-02', estimatedStart='2026-07-01', estimatedEnd='2031-06-30',
    estimateCents=150000000, printedInstrumentCount=2, printedModel='STAR Max',
    source='https://www.procure.stateuniv.state.il.us/viewNotice.cfm?backCT=1&i=UIC&p=VLH421')

def pinned(file, expected):
    path = base / file
    assert sha256(path.read_bytes()).hexdigest() == expected, file
    return path

html = pinned('vlh421.html','6f4c5cb49772a5d10a078b81183304884c3de1955060d86600c67f9b541537c8').read_bytes()
for token in (b'Exemption #VLH421', b'1,500,000', b'July 2, 2026', b'two Diagnostica Stago STAR Max analyzers', b'6/30/2031'):
    assert token in html, token

reports = (
    ('FY22 Q1','f22q1.pdf','a798d62ff235ef0baeacef96743c059c1d2af2ead42ce9d310c0e2ec862d8627','https://illinoiscomptroller.gov/__media/sites/comptroller/assets/File/Quarterly%20File%20Only%20Contract%20Reports/676%20File%20Only%20Contracts%20Report%20Q1.pdf'),
    ('FY27 Q1','f27q1.pdf','034fd683d588ffaa63d7a23ae793e39fdf6492807cca1ee42dd113a1b3d5a885','https://www.illinoiscomptroller.gov/__media/sites/comptroller/assets/File/Quarterly%20File%20Only%20Contract%20Reports/676%20SCO-980%20File%20Only%20Contracts%20Quarterly%20Report%2027-1.pdf'),
)
def date(value):
    return datetime.strptime(value, '%m/%d/%Y' if '/' in value else '%d-%b-%y').date().isoformat()

rows = []
for report, name, digest, url in reports:
    pages = subprocess.check_output(['pdftotext','-layout',str(pinned(name,digest)),'-']).decode().split('\f')
    assert 'University of Illinois System' in pages[0] and re.search(r'Agency #:\s*676', pages[0])
    for page, text in enumerate(pages, 1):
        for line in text.splitlines():
            if not re.search(r'diagnostica stago',line,re.I):
                continue
            fields = re.fullmatch(r'\s*20\d{2}\s+([A-Z0-9-]+)\s+([NC])\s+DIAGNOSTICA STAGO[ ,]+INC\.?\s+([$\d,.]+)\s+(\S+)\s+(\S+)\s+(.*)',line,re.I)
            assert fields, (name, page, line)
            ref, flag, amount, d1, d2, scope = fields.groups()
            cents = Decimal(amount.lstrip('$').replace(',','')) * 100
            assert cents == cents.to_integral_value()
            rows.append(dict(id=ref,report=report,page=page,flag=flag,amountCents=int(cents),
                         date1=date(d1),date2=date(d2),category=scope.strip(),source=url+'#page='+str(page)))
assert len(rows) == len({r['id'] for r in rows}) == 9 and rows == data['filingRows']
assert award['id'] not in {r['id'] for r in rows}
print('Pinned original award and nine separate filing rows match the runtime projection.')
