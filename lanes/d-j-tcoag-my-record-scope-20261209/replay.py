from pathlib import Path
from hashlib import sha256
from html.parser import HTMLParser
import json, re, sys, subprocess
capture, us=map(Path,sys.argv[1:3])
d=lambda file:sha256(file.read_bytes()).hexdigest()
source_hashes={
 'report.a.pdf':'31d236d21515bb60cb2df4bfc042f8d75a60c152f6873ca97cbdf173aec1325b',
 'report.b.pdf':'c3df1cb0ce8fee662aece8c3bf1864e312aae6bc2f29d13f4fdbff5f26224c3c',
 'family.html':'b68ea2bc3a21ecac4bffb8140b1fc0be337e95eda56f93eb3b295bc386489276',
 'family.b.html':'30c1a42330fcb83a24264761ee6cc103ad8be2bffe254baa01f83ef0a48cd7cc',
}
assert all(d(capture/key)==value for key,value in source_hashes.items())
def pdf(filename):
 return subprocess.check_output(['pdftotext','-layout',capture/filename,'-'],text=True)
a,b=(pdf(n) for n in ('report.a.pdf','report.b.pdf'))
assert a==b and all(x in a for x in ('UTAS MAJU SDN BHD','AUTHORIZED REPRESENTATIVE','IVDC12493289918','02/07/2018 - 01/07/2023','H02000','9-12-2026'))
assert 'SYSTEM' in a.split('\f')[0]
class Table(HTMLParser):
 def __init__(self): super().__init__(); self.row=None; self.rows=[]
 def handle_starttag(self,t,a):
  if t=='tr':self.row=[]
 def handle_endtag(self,t):
  if t=='tr' and self.row is not None:self.rows.append(' '.join(' '.join(self.row).split()));self.row=None
 def handle_data(self,text):
  if self.row is not None:self.row.append(text)
def family(filename):
 t=Table(); t.feed((capture/filename).read_text()); return [r for r in t.rows if re.search(r'IVDC5320925|T120[12]|T1212|ALL EIGHTS|19/03/2025|18/03/2030|AUTHORIZED REPRESENTATIVE|GROUPING TYPE',r,re.I)]
f,g=(family(n) for n in ('family.html','family.b.html'))
assert f==g and all(s in ' / '.join(f) for s in ('ALL EIGHTS (M) SDN BHD','AUTHORIZED REPRESENTATIVE','FAMILY','IVDC5320925-199465','19/03/2025 - 18/03/2030'))
variants=[m for row in f if (m:=re.fullmatch(r'(\d+)\s+(.+?)\s+(T\d{4})',row))]
assert [(m[1],m[3]) for m in variants]==[('1','T1201'),('2','T1212')]
u=json.loads(us.read_text())
lookup={i['versionModel']:i for i in u['records']}
assert len(lookup)==11 and all(i['catalogNumber'] is None for i in lookup.values())
matches={}
for page_no,page in enumerate(a.split('\f'),1):
 for row in page.splitlines():
  m=re.match(r'^\s*(\d+)\s+(.+?)\s+(T\d{4})\s*$',row)
  if not m or m[3] not in lookup:continue
  code=m[3]; assert code not in matches
  matches[code]={'code':code,'historicPage':page_no,'historicRow':int(m[1]),'historicLabel':m[2].strip(),'usPrimaryDi':lookup[code]['di'],'usRecordKey':lookup[code]['recordKey']}
assert set(matches)==set(lookup)
assert (matches['T1202']['historicPage'],matches['T1202']['historicRow'])==(2,11)
assert '3 mL' in matches['T1202']['historicLabel']
assert all('T1202' not in r for r in f)
receipt={'issuer':'Malaysia Medical Device Authority','latestVerifiedUtc':'2026-12-09','sourceSha256':source_hashes,
 'pdfExtractedTextSha256':sha256(a.encode()).hexdigest(),
 'historicSystem':{'id':'IVDC12493289918','grouping':'System','instrumentCode':'H02000','representative':'Utas Maju Sdn Bhd','validFromAsPrinted':'2018-07-02','validToAsPrinted':'2023-07-01','reportDateAsPrinted':'2026-12-09','matches':list(matches.values())},
 'laterFamily':{'id':'IVDC5320925-199465','grouping':'Family','representative':'All Eights (M) Sdn Bhd','validFromAsPrinted':'2025-03-19','validToAsPrinted':'2030-03-18','variants':[{'row':int(m[1]),'label':m[2],'code':m[3]} for m in variants]},
 'overlapWithinElevenUsRows':['T1201'],'canonicalAdded':0,
 'boundary':'Exact printed identifier overlap. Malaysian catalogue is not the U.S. Catalog Number field; package counts, status, full-market coverage, transfer and trade are not inferred.'}
print(json.dumps(receipt,ensure_ascii=False,indent=2))
