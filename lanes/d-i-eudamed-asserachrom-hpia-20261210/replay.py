"""Verify exact product identities and a historical FDA decision/recall cross-reference."""
import csv
import gzip
import hashlib
import json
import re
import sys
from html import unescape
from pathlib import Path

bulk,root=map(Path,sys.argv[1:3])
def pin(path):
    with path.open('rb') as f:
        return {'bytes':path.stat().st_size,'sha256':hashlib.file_digest(f,'sha256').hexdigest()}

eu=pin(bulk)
assert eu=={'bytes':1590955384,'sha256':'b303edfdb542eacb197c8652a88601c2e2fab2c442c78580462dd5cf54d6a92b'}
di,ref,srn='03607450006155','00615','FR-MF-000017089'
cols=['MF_NAME','MF_SRN','TRADE_NAME','REFERENCE','PRIMARY_DI','BASIC_UDI','UDI_DI_DATA_ULID','VERSION_NUMBER']
matches=[]
with gzip.open(bulk,'rt',encoding='utf-8',newline='') as f:
    r=csv.reader(f,strict=True); header=next(r)
    assert len(header)==len(set(header))==60
    ix=[header.index(k) for k in cols]
    for n,row in enumerate(r,1):
        assert len(row)==60,n
        if row[ix[4]]==di or (row[ix[1]]==srn and row[ix[3]]==ref):
            matches.append(dict(zip(cols,(row[i] for i in ix))))
assert n==8_156_374 and matches==[dict(zip(cols,(
    'Diagnostica Stago',srn,'Asserachrom®  HPIA',ref,di,'B-03607450006155','01KQ00PNQ0Q5M0Y1XQJY9BV2W5','1'
)))]
for name in ['recall','decision','gudid']:
    assert re.findall(r'^HTTP/\S+ (\d+)',(root/(name+'.headers')).read_text(),re.M)[-1]=='200'
g=root/'gudid.json'
d=json.loads(g.read_text())['gudid']['device']
assert d['brandName']=='Asserachrom® HPIA' and d['companyName']=='DIAGNOSTICA STAGO'
assert d['versionModelNumber']==ref and d['catalogNumber'] is None
assert [(x['deviceId'],x['deviceIdType']) for x in d['identifiers']['identifier'] if x['deviceIdType']=='Primary']==[(di,'Primary')]
assert d['premarketSubmissions']['premarketSubmission']==[{'submissionNumber':'K003767','supplementNumber':'000'}]
def plain(f):
    return ' '.join(unescape(re.sub(r'<[^>]+>',' ',f.read_text(errors='replace'))).split())
r=root/'recall.html'; row=plain(r)
scope=row.split('Code Information',1)[1].split('Recalling Firm',1)[0]
assert 'Z-1084-2026' in row and 'Recall Event ID 98163' in row and 'K003767' in row
assert 'Reference Number: 00615' in scope and '(01)03607450006155(11)240531(17)260531(10)271288(241)00615' in scope
k=root/'decision.html'; decision=plain(k)
assert 'K003767' in decision and 'ASSERACHROM HPIA TEST KIT' in decision and 'Applicant Diagnostica Stago, Inc.' in decision
assert 'Date Received 12/06/2000' in decision and 'Decision Date 02/12/2001' in decision and 'Substantially Equivalent (SESE)' in decision
print(json.dumps({
    'checkedOn':'2026-12-10',
    'euExtract':dict(eu,url='https://api.datalake.sante.service.ec.europa.eu/eudamed-udi-full?format=csv&api-version=v1.0',rowsScanned=n,sourceDate='2026-12-09'),
    'euDevice':matches[0],
    'gudid':dict(pin(g),url='https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+di,labeler=d['companyName'],catalogueNumber=None,versionModelNumber=ref,primaryDi=di,submission='K003767'),
    'usRecall':dict(pin(r),url='https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRes/res.cfm?id=217753',event='98163',recall='Z-1084-2026',ref=ref,lot='271288',primaryDi=di,submission='K003767'),
    'usDecision':dict(pin(k),url='https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPMN/pmn.cfm?ID=K003767',submission='K003767',receivedDate='2000-12-06',decisionDate='2001-02-12',decision='SESE',applicant='Diagnostica Stago, Inc.'),
},indent=2,ensure_ascii=False))
