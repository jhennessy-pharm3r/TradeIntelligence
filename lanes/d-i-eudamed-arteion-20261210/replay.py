"""Replay the exact Artéion records and independently captured official witnesses."""
from pathlib import Path
import csv,gzip,hashlib,json,re,subprocess,sys
from html import unescape
root=Path(sys.argv[1]); bulk=Path(sys.argv[2])
def pin(path):
    with path.open('rb') as f:
        return {'compressedBytes' if path==bulk else 'bytes':path.stat().st_size,
                'sha256':hashlib.file_digest(f,'sha256').hexdigest()}
bulk_pin=pin(bulk)
assert bulk_pin=={'compressedBytes':1590955384,'sha256':'b303edfdb542eacb197c8652a88601c2e2fab2c442c78580462dd5cf54d6a92b'}
srn='FR-MF-000035476'; di='03760356780021'
cols=('MF_NAME','MF_SRN','TRADE_NAME','REFERENCE','PRIMARY_DI','BASIC_UDI','UDI_DI_DATA_ULID','UUID','VERSION_NUMBER','APPLICABLE_LEGISLATION_ID')
rows=[]
with gzip.open(bulk,'rt',encoding='utf-8',newline='') as f:
    r=csv.reader(f,strict=True); h=next(r); assert len(h)==len(set(h))==60
    ix=[h.index(k) for k in cols]
    for count,row in enumerate(r,1):
        assert len(row)==60,count
        if row[ix[1]]==srn or row[ix[4]]==di:
            rows.append({k:row[i] for k,i in zip(cols,ix)})
assert count==8156374
assert len(rows)==2 and all(r['MF_SRN']==srn and r['MF_NAME']=='ARTEION S.A.S' and r['PRIMARY_DI']==di and r['VERSION_NUMBER']=='1' for r in rows)
f=('BASIC_UDI','TRADE_NAME','REFERENCE','APPLICABLE_LEGISLATION_ID','UDI_DI_DATA_ULID','UUID')
assert {tuple(r[k] for k in f) for r in rows}=={
 ('B-03760356780021','sthemA 801 / HERA','58879 / 21302126','-55','01HREQWERN4ERBWV1QA4Z6EPFE','3c8be809-a9f3-4188-ad4d-52b17c5022f3'),
 ('376035678HAEMA0001XY','sthemA 801','58879','-198','01KXJEXJ672ZA5SVTY1X6GF0PA','8d46a83d-5624-42d1-88ca-99ef7d9e0b07'),
}
company=root/'arteion-api.json'; j=json.loads(company.read_text())['results']
assert len(j)==1 and (j[0]['siren'],j[0]['nom_complet'],j[0]['siege']['siret'],j[0]['siege']['adresse'])==(
 '511603987','ARTEION (ARTEION)','51160398700021','15-17 15 AVENUE DE SEGUR 75007 PARIS')
aff=root/'stago-affiliates.pdf'
pages=subprocess.check_output(['pdftotext','-layout',aff,'-']).decode().split('\f')
assert 'Stago Affiliated company' in pages[0] and re.search(r'Artéion\s+France\s+15-17, avenue de Ségur 75007',pages[0])
study=root/'hera-quali.html'
t=' '.join(unescape(re.sub(r'<[^>]+>',' ',study.read_text())).split())
assert all(s in t for s in ('HERA-QUALI','Promoteur : ARTEION','25/08/2026','25/01/2024','25/12/2028'))
assert di not in t and '21302126' not in t and '58879' not in t
us=root/'arteion-gudid.json'; http=re.findall(r'^HTTP/\S+ (\d+)',(root/'arteion-gudid.headers').read_text(),re.M)[-1]
assert http=='404' and json.loads(us.read_text())=={'error':'No device found for DI '+di}
items={
 'capturedOn':'2026-12-10',
 'archive':{**bulk_pin,'rowsScanned':count,'asOf':'2026-12-09','url':'https://api.datalake.sante.service.ec.europa.eu/eudamed-udi-full?format=csv&api-version=v1.0'},
 'euRows':rows,
 'distinctPrimaryIds':len({r['PRIMARY_DI'] for r in rows}),
 'legalRecord':{**pin(company),'url':'https://recherche-entreprises.api.gouv.fr/search?q=511603987','siren':'511603987','registeredSeatSiret':'51160398700021'},
 'companyAffiliation':{**pin(aff),'url':'https://www.stago.com/media/280/#page=1','pdfPage':1,'listedName':'Artéion'},
 'separateResearchSource':{**pin(study),'url':'https://www.chu-angers.fr/etudes/hera-quali','title':'HERA-QUALI','sponsor':'ARTEION','updatedAsFiled':'2026-08-25','startAsFiled':'2024-01-25','endAsFiled':'2028-12-25','printsDeviceIdentifier':False},
 'usExactQuery':{**pin(us),'url':'https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+di,'httpStatus':int(http)},
}
print(json.dumps(items,ensure_ascii=False,indent=2))
