"""Recheck exact original Malaysian and brochure receipts; never restate clinical detail."""
from hashlib import sha256
from html import unescape
import json,re,subprocess,sys
from pathlib import Path

d=Path(__file__).parent
r=json.loads((d/'receipt.json').read_text()); m,v=r['malaysia'],r['brochure']
my0,my1,b0,b1=map(Path,sys.argv[1:5])
digest=lambda f:sha256(f.read_bytes()).hexdigest()
assert [digest(f) for f in (my0,my1)]==m['captureSha256']
assert digest(b0)==digest(b1)==v['captureSha256']
clean=lambda s:' '.join(unescape(re.sub(r'<[^>]+>',' ',s)).split())
fields={'NAME OF DEVICE','ESTABLISHMENT NAME','ROLE OF ESTABLISHMENT','REGISTRATION NO','DEVICE GROUPING TYPE','VALIDITY DATE OF REGISTRATION'}
def select(path):
    selected={}; components=[]
    for row in re.findall(r'<tr\b[^>]*>(.*?)</tr>',path.read_text(),re.S|re.I):
        c=[clean(x) for x in re.findall(r'<t[hd]\b[^>]*>(.*?)</t[hd]>',row,re.S|re.I)]
        if len(c)==2 and c[0] in fields:
            assert c[0] not in selected
            selected[c[0]]=c[1]
        elif len(c)==3 and c[0].isdigit():
            components.append((int(c[0]),c[2]))
    return selected,components
a,refs=select(my0)
assert (a,refs)==select(my1)
assert set(a)==fields
assert a['ESTABLISHMENT NAME'].casefold().rstrip('.')==m['representative'].casefold()
assert a['REGISTRATION NO']==m['id'] and a['ROLE OF ESTABLISHMENT']=='AUTHORIZED REPRESENTATIVE'
assert a['DEVICE GROUPING TYPE']=='SYSTEM' and a['VALIDITY DATE OF REGISTRATION']=='19/10/2023 - 18/10/2028'
assert refs==[(x['row'],x['ref']) for x in m['rows']]
def page(file,number):
    number=str(number)
    return subprocess.check_output(['pdftotext','-f',number,'-l',number,'-layout',file,'-'],text=True)
assert 'Distributed in Australia & New Zealand by:' in page(b0,v['rolePage'])
assert 'Diagnostica Stago' in page(b0,v['rolePage'])
names=' '.join(page(b0,v['cataloguePage']).split())
assert all(x['ref'] in names for x in v['rows'])
assert {x['ref'] for x in v['rows']}-{x['ref'] for x in m['rows']}=={'MBI92'}
print('Two original Malaysia captures, four exact rows, and two matching distributor brochures with five references.')
