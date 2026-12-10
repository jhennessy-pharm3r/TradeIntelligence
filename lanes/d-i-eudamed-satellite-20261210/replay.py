"""Exact December EUDAMED recheck plus independently captured public device-ID evidence."""
import csv,gzip,hashlib,json,re,subprocess,sys
from html.parser import HTMLParser
from pathlib import Path
root=Path(sys.argv[1]); pinned=Path(sys.argv[2]); prior=Path(sys.argv[3]); taiwan=Path(sys.argv[4])
manufacturer='FR-MF-000017089'
items={
 '03607450590043':('59004','STA Satellite Max®','3607450INST0005UM','01GJ3DHH62T6SMEC7131KFY34R'),
 '03607450580303':('58030','STA Satellite Max®','3607450INST0005UM','01GJ3DWDFBTT6427X5HESG5X21'),
 '33607450394307':('39430','STA Satellite Cuvettes','3607450CONS0005P8','01GJ4WGE486605EE42JW7BK7H3'),
}
def pin(path):
    with path.open('rb') as f: h=hashlib.file_digest(f,'sha256').hexdigest()
    return {'bytes':path.stat().st_size,'sha256':h}
s=pin(pinned)
assert s=={'bytes':1590955384,'sha256':'b303edfdb542eacb197c8652a88601c2e2fab2c442c78580462dd5cf54d6a92b'}
obs={}
with gzip.open(pinned,'rt',encoding='utf-8',newline='') as f:
    r=csv.reader(f,strict=True);h=next(r);assert len(h)==len(set(h))==60
    k=('PRIMARY_DI','MF_SRN','MF_NAME','REFERENCE','TRADE_NAME','BASIC_UDI','VERSION_NUMBER','UDI_DI_DATA_ULID')
    ix=[h.index(x) for x in k]
    for count,row in enumerate(r,1):
        assert len(row)==60,count
        d=row[ix[0]]
        if d not in items: continue
        assert d not in obs and (row[ix[1]],row[ix[2]],row[ix[6]])==(manufacturer,'Diagnostica Stago','1')
        assert tuple(row[ix[i]] for i in (3,4,5,7))==items[d]
        obs[d]={name:row[i] for name,i in zip(k,ix)}
assert count==8156374 and set(obs)==set(items)
out=[]
for d,(ref,brand,_,_) in items.items():
    jp=root/(d+'.json'); headers=(root/(d+'.headers')).read_text()
    http=[int(v) for v in re.findall(r'^HTTP/\S+ (\d+)',headers,re.M)][-1]
    j=json.loads(jp.read_text())
    endpoint='https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+d
    result={'eu':obs[d],'usLookup':{'url':endpoint,'httpStatus':http,**pin(jp)}}
    if d=='03607450590043':
        assert http==200
        dev=j['gudid']['device']
        assert (dev['versionModelNumber'],dev['brandName'],dev['companyName'])==(ref,brand,'DIAGNOSTICA STAGO')
        hits=[x for x in dev['identifiers']['identifier'] if x['deviceIdType']=='Primary']
        assert len(hits)==1 and hits[0]['deviceId']==d
        result['usLookup']['match']={k:dev[k] for k in ('versionModelNumber','brandName','companyName','devicePublishDate','deviceRecordStatus')}
    else:
        assert http==404 and j=={'error':'No device found for DI '+d}
    out.append(result)
class Cells(HTMLParser):
    def __init__(self): super().__init__(); self.inside=False; self.last=[]
    def handle_starttag(self, tag,attrs):
        if tag=='td': self.inside=True; self.last.append('')
    def handle_endtag(self,tag):
        if tag=='td': self.inside=False
    def handle_data(self,data):
        if self.inside: self.last[-1]+=data
ca=root/'ca.html'; html=ca.read_text(); parser=Cells();parser.feed(html)
cells=[x.strip() for x in parser.last]; i=cells.index('59004')
assert i>1 and 'STA Satellite Max'==cells[i-2] and 'RA-77769' in html and '58030' not in cells and '39430' not in cells
p=root/'catalog.pdf'
pages=subprocess.check_output(['pdftotext','-layout',p,'-'],stderr=subprocess.DEVNULL).decode().split('\f')
assert re.search(r'58030[^\n]*STA Satellite Max',pages[13]) and re.search(r'39430\s+STA-Satellite Cuvettes',pages[14])
prev=json.loads(prior.read_text())
notice=[x for x in prev['manufacturerNoticeScope']['analyzers'] if x['name']=='STA Satellite Max']
assert len(notice)==1 and set(notice[0]['udisAsFiled'])==set(items)-{'33607450394307'}
assert (prev['us']['event'],prev['us']['maxNoticeUdiMatches'])==('97287',[])
tw=[x for x in json.loads(taiwan.read_text())['products'] if x['basicDi'] in items]
assert len(tw)==1 and (tw[0]['basicDi'],tw[0]['licence'],tw[0]['model'])==('03607450590043','衛部醫器輸字第033286號','STA-Satellite Max')
print(json.dumps({
 'checkedOn':'2026-12-10','euExtract':{**s,'rows':count,'sourceDate':'2026-12-09',
 'url':'https://api.datalake.sante.service.ec.europa.eu/eudamed-udi-full?format=csv&api-version=v1.0'},
 'rows':out,'canadaNotice':{**pin(ca),'url':'https://recalls-rappels.canada.ca/en/alert-recall/sta-liquid-anti-xa','id':'RA-77769','matchedReference':'59004'},
 'manufacturerCatalogue':{**pin(p),'url':'https://www.stago.com/sites/default/files/2024-06/Stago-catalogue-2024-English-version.pdf','pdfPageByReference':{'58030':14,'39430':15}},
 'priorNoticeReceipt':{'sha256':pin(prior)['sha256'],'reference':'RIS-25-0006','coveredDeviceIds':notice[0]['udisAsFiled'],'fdaEvent':'97287','matchingFdaEventMaxIds':[]},
 'taiwanProjection':{'sha256':pin(taiwan)['sha256'],'licence':tw[0]['licence'],'di':tw[0]['basicDi'],'rowOrdinal':tw[0]['ordinal']}
},indent=2,ensure_ascii=False))
