"""Verify source-only Companies House UK Stago PSC filings and public status."""
import hashlib
import json
import re
import subprocess
import sys
from html import unescape
from pathlib import Path

root=Path(sys.argv[1])
base='https://find-and-update.company-information.service.gov.uk/company/05335357'
pins={
 'register.html': ('b9963ed386c98ba9a3f04632dd08899de797fc21fd6102ce587375ff7c00ad39',39363,base+'/persons-with-significant-control'),
 'index.html': ('4feedd71884dc5f7946e381b45758c4b7e542e33691193488fa39439696cf5d9',65804,base+'/filing-history?page=1'),
 'statement.pdf': ('d8216498add787d83d4286a6ee03ecc99f83696c6b89a6c207fc093611189295',17320,base+'/filing-history/MzUzMzExNjMyM2FkaXF6a2N4/document'),
 'cessation.pdf': ('072302e049e6e2df67875963a9f62eb7d299dd9186a2a525b69179f71567bda2',14425,base+'/filing-history/MzUzMzExNjMxMGFkaXF6a2N4/document'),
}
files=[]
for name,(digest,size,url) in pins.items():
 data=(root/name).read_bytes()
 assert len(data)==size and hashlib.sha256(data).hexdigest()==digest,name
 files.append(dict(file=name,url=url,bytes=size,sha256=digest))
def normalized(s):
 return ' '.join(unescape(re.sub(r'<[^>]+>',' ',s)).split())
reg=normalized((root/'register.html').read_text())
assert re.search(r'0 active persons with significant control / 1 active statement',reg)
assert re.search(r'registrable relevant legal entity in relation to the company Notified on 28 April 2026',reg)
assert 'Ceased on 28 April 2026' in reg
index=normalized((root/'index.html').read_text())
assert '16 Jul 2026 PSC08' in index and '16 Jul 2026 PSC07' in index
def ocr(name):
 png=subprocess.check_output(['pdftoppm','-f','1','-l','1','-r','115','-singlefile','-png',str(root/name)],stderr=subprocess.DEVNULL)
 return ' '.join(subprocess.check_output(['tesseract','stdin','stdout'],input=png,stderr=subprocess.DEVNULL).decode().split())
state,stop=ocr('statement.pdf'),ocr('cessation.pdf')
for text in [state,stop]:
 assert 'Company Name: DIAGNOSTICA STAGO UK LTD Company Number: 05335357' in text
 assert 'Received for filing in Electronic Format on the: 16/07/2026' in text
assert 'Relevant date 28/04/2026' in state and 'no registrable person or registrable relevant legal entity' in state
assert 'Date ceased: 28/04/2026' in stop and 'Confirmation date 28/04/2026' in stop
print(json.dumps({
 'checkedOn':'2026-12-10','companyNumber':'05335357','companyName':'DIAGNOSTICA STAGO UK LTD',
 'register':{'activePersons':0,'activeStatements':1,'statementRelevantDate':'2026-04-28'},
 'filings':[
  {'code':'PSC08','received':'2026-07-16','effectiveDateAsFiled':'2026-04-28','pdfPage':1,'boundedKind':'company-declaration-no-registrable-psc-or-rle'},
  {'code':'PSC07','received':'2026-07-16','effectiveDateAsFiled':'2026-04-28','confirmedOnForm':'2026-04-28','pdfPage':1,'boundedKind':'previous-person-ceased-psc'},
 ],'sources':files,
},indent=2))
