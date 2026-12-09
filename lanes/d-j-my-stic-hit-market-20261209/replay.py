"""Match the public MMDR role, term, and two distinct registration scopes."""
from pathlib import Path
from html import unescape
import hashlib,json,re,sys
p=json.loads(Path(__file__).with_name('receipt.json').read_text())
files=list(map(Path,sys.argv[1:])); assert len(files)==4
def clean(x):return re.sub(r'\s+',' ',unescape(re.sub(r'<[^>]+>',' ',x))).strip()
keys=['NAME OF DEVICE','ESTABLISHMENT NAME','ROLE OF ESTABLISHMENT','REGISTRATION NO','DEVICE GROUPING TYPE','VALIDITY DATE OF REGISTRATION']
def extract(path,names):
 data={}; rows=[]
 for block in re.findall(r'<tr\b[^>]*>(.*?)</tr>',path.read_text(),re.S|re.I):
  f=[clean(c) for c in re.findall(r'<t[hd]\b[^>]*>(.*?)</t[hd]>',block,re.S|re.I)]
  if len(f)==2 and f[0] in keys:
   assert f[0] not in data
   data[f[0]]=f[1]
  if len(f)==3 and f[0].isdigit() and f[1] in names:
   rows.append({'row':int(f[0]),'name':f[1],'ref':f[2] if f[2]!='-' else None})
 return data,rows
for r,a,b in zip(p['records'],files[::2],files[1::2],strict=True):
 assert [hashlib.sha256(f.read_bytes()).hexdigest() for f in (a,b)]==r['captureSha256']
 assert a.read_bytes()!=b.read_bytes()
 x=extract(a,{m['name'] for m in r['rows']})
 assert extract(b,{m['name'] for m in r['rows']})==x
 data,rows=x
 assert [data[q] for q in keys]==[r['nameAsShown'],r['authorizedRepresentative'],'AUTHORIZED REPRESENTATIVE',r['id'],r['groupAsShown'],r['termAsShown']]
 assert rows==r['rows']
print('Two Malaysian registration scopes; two independently captured raw responses each; selected term, representative and REF rows identical.')
