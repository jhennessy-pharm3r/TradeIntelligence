"""Validate one equipment procurement across six official public pages."""
from decimal import Decimal
import gzip
import hashlib
from html import unescape
import json
from pathlib import Path
import re
import sys

root=Path(sys.argv[1])
base='https://canadabuys.canada.ca/en/tender-opportunities'
urls={
 'tender':base+'/tender-notice/pw-pv-873-72224',
 **{v:base+'/contract-history/w6369-17a013/001/pv-'+v for v in ['000','001','002']},
 'dnd':'https://search.open.canada.ca/contracts/record/dnd-mdn,C-2017-2018-Q3-00451',
 'group':'https://search.open.canada.ca/contracts/?search_text=%22STAGO+Canada+Ltd.%22'
}
def raw(key):
    data=(root/(key+'.html')).read_bytes()
    return (gzip.decompress(data) if data[:2]==b'\x1f\x8b' else data).decode('utf-8')
def clean(s):
    s=re.sub(r'<script.*?</script>',' ',s,flags=re.S|re.I)
    return ' '.join(unescape(re.sub('<[^>]+>',' ',s)).split())
def require(text,*parts):
    assert all(p.casefold() in text.casefold() for p in parts),parts
def provenance(key):
    data=(root/(key+'.html')).read_bytes()
    status=re.findall(r'^HTTP/\S+ (\d+)',(root/(key+'.headers')).read_text(),re.M)[-1]
    assert status=='200'
    return {'file':key+'.html','url':urls[key],'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'encoding':'gzip' if data[:2]==b'\x1f\x8b' else 'identity'}
award='W6369-17A013/001/PV'
solicitation='W6369-17A013/A'
name='STAGO CANADA LTD./STAGO CANADA LTÉE'
t=clean(raw('tender'))
require(t,'Solicitation number '+solicitation,'Publication date 2017/01/16','Closing date and time 2017/03/06',
        'requires seven (7) Automated Coagulation Analyzers','requested on or before May 30, 2017',name+' '+award+' Not available 2017/06/23',
        'Public Works and Government Services Canada','Department of National Defence')
versions=[]
for key,label,amount,dated,expiry in [
    ('000','Amendment value','205,581.00',None,'2022/06/22'),
    ('001','Amendment value','27,290.00','2017/12/06','2022/06/22'),
    ('002','Contract value','232,871.00','2022/06/21','2023/02/12'),
]:
    value=clean(raw(key))
    require(value,'Contract number '+award,label+' : CAD '+amount,'Contract award date 2017/06/23','Expiry date '+expiry,
            'This contract was awarded to: '+name,'Automated Coagulation Analyzer '+solicitation)
    if dated:require(value,'Amendment date '+dated)
    versions.append({'version':key,'labelAsPrinted':label,'displayedCad':amount.replace(',',''),
                     'amendmentDate':dated.replace('/','-') if dated else None,'expiryAsPrinted':expiry.replace('/','-'),
                     'amountGrain':{'000':'base','001':'amendmentDelta','002':'totalIncludingAmendments'}[key]})
d=clean(raw('dnd'))
require(d,'Contract Details: '+award,'Procurement Identification Number: '+award,'Contract Date: Jun 6, 2017',
        'Contract Period Start Date: Jun 6, 2017','Contract Period End or Delivery Date: Aug 31, 2022','Original Contract Value: $205,580.90',
        'Organization: National Defence','Vendor Name: Stago cANADA ltd')
g=raw('group')
m=list(re.finditer(r'<a href="/contracts/record/dnd-mdn%2CC-2017-2018-Q3-00451">',g))
assert len(m)==1
specific=clean(g[m[0].start():m[0].start()+1500])
require(specific,'Stago cANADA ltd','Total Value: $232,870.40','Contract Date: Jun 6, 2017','Original Value: $205,580.90')
assert Decimal('232871.00')-Decimal('232870.40')==Decimal('0.60')
print(json.dumps({
 'checkedOn':'2026-12-10','procurementId':award,'solicitationId':solicitation,'vendor':name,'buyer':'Department of National Defence',
 'contractingOrganization':'Public Works and Government Services Canada',
 'tender':{'published':'2017-01-16','closed':'2017-03-06','requestedAnalyzers':7,'requestedDeliveryBy':'2017-05-30'},
 'canadaBuys':{'awardDate':'2017-06-23','totalCad':'232871.00','versions':versions},
 'nationalDefence':{'period':'2017-2018-Q3','contractDate':'2017-06-06','contractStart':'2017-06-06','reportedEndOrDeliveryDate':'2022-08-31',
                     'originalCad':'205580.90','groupedTotalCad':'232870.40'},
 'displayedTotalDifferenceCad':'0.60','sources':[provenance(k) for k in urls]
},indent=2,ensure_ascii=False))
