"""Verify dated catalogue identities only. Does not equate variant SKUs between sources."""
from pathlib import Path
import csv,gzip,hashlib,json,re,subprocess,sys
p=Path(sys.argv[1]); d=Path(sys.argv[2])
def pin(path):
    with path.open('rb') as f:return {'bytes':path.stat().st_size,'sha256':hashlib.file_digest(f,'sha256').hexdigest()}
bulk=pin(p)
assert bulk=={'bytes':1590955384,'sha256':'b303edfdb542eacb197c8652a88601c2e2fab2c442c78580462dd5cf54d6a92b'}
srn='DE-MF-000028733'
keys=['MF_NAME','MF_SRN','TRADE_NAME','REFERENCE','DEVICE_NAME','PRIMARY_DI','BASIC_UDI','UDI_DI_DATA_ULID','VERSION_NUMBER']
rows=[]
with gzip.open(p,'rt',encoding='utf-8',newline='') as f:
    r=csv.reader(f,strict=True); h=next(r); assert len(h)==len(set(h))==60
    ix=[h.index(s) for s in keys]
    for count,row in enumerate(r,1):
        assert len(row)==60,count
        if row[ix[1]]!=srn:continue
        if (re.search(r'(?i)stic expert|quickline hit',row[ix[2]]) or
            row[ix[3]].strip() in ('MQHIT 1','MQCOHIT 1','01058','01059','01513') or
            row[ix[5]] in ('04260177041305','04260177041152')):
            rows.append({k:row[i] for k,i in zip(keys,ix)})
assert count==8156374 and len(rows)==5 and all(x['MF_NAME']=='Milenia Biotec GmbH' for x in rows)
assert {(x['REFERENCE'],x['PRIMARY_DI'],x['VERSION_NUMBER']) for x in rows}=={
 ('01058','04260177041008','2'),('01059','04260177041206','1'),('01513','04260177041107','1'),
 ('MQHIT 1','04260177041305','2'),('MQCOHIT 1','04260177041152','1'),
}
b=d/'uk-brochure.pdf'; text=subprocess.check_output(['pdftotext','-layout','-f','2','-l','2',b,'-']).decode()
assert all(x in text for x in ('STic Expert HIT','Cat. Nr. 01058','Cat. Nr. 01059','Cat. Nr. 01513','Milenia Biotec GmbH'))
assert 'STic Expert HIT is a trademark of the Stago Group' in text
test=d/'milenia-hit.html'; control=d/'milenia-control.html'
a=test.read_text(); bhtml=control.read_text()
assert all(x in a for x in ('Milenia QuickLine HIT','MQHIT 1'))
assert all(x in bhtml for x in ('HIT Control','MQCOHIT 1'))
print(json.dumps({
 'captureDate':'2026-12-10',
 'archive':{**bulk,'sourceDate':'2026-12-09','scannedRows':count,'url':'https://api.datalake.sante.service.ec.europa.eu/eudamed-udi-full?format=csv&api-version=v1.0'},
 'euRows':rows,
 'stagoBrochure':{**pin(b),'url':'https://www.stago-uk.com/media/91/#page=2','pdfPage':2,'publicationAsFiled':'2022-10','catalogueReferences':['01058','01059','01513'],'manufacturerNameAsFiled':'Milenia Biotec GmbH'},
 'mileniaPages':[dict(pin(test),url='https://www.milenia-biotec.com/en/product/hit-20-tests/',reference='MQHIT 1'),dict(pin(control),url='https://www.milenia-biotec.com/en/product/hit-control/',reference='MQCOHIT 1')],
},indent=2,ensure_ascii=False))
