"""Audit the exact FDA application and detect a mismatched indexed PDF."""
import hashlib
from html import unescape
import json
from pathlib import Path
import re
import subprocess
import sys

root=Path(sys.argv[1])
url={
 'decision.html':'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K263879',
 'api.json':'https://api.fda.gov/device/510k.json?search=k_number%3AK263879&limit=2',
 'review.pdf':'https://www.accessdata.fda.gov/cdrh_docs/reviews/K263879.pdf',
 'letter.pdf':'https://www.accessdata.fda.gov/cdrh_docs/pdf26/K263879.pdf',
}
def pin(file):
    data=(root/file).read_bytes()
    return {'url':url[file],'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
def plain(s):return ' '.join(unescape(re.sub('<[^>]+>',' ',s)).split())
def pdf(name):
    return subprocess.check_output(['pdftotext','-layout',str(root/name),'-']).decode('utf-8')
r=json.loads((root/'api.json').read_text())['results']
assert len(r)==1
keep=['k_number','applicant','device_name','date_received','decision_date','decision_code','product_code','clearance_type']
expected=['K263879','Diagnostica Stago, Inc.','STA®-Staclot® dRVV Screen and STA®-Staclot® dRVV Confirm',
          '2026-10-30','2026-11-27','SESE','GIR','Special']
assert [r[0][f] for f in keep]==expected
page=(root/'decision.html').read_text()
assert all(s in plain(page) for s in ['510(k) Number K263879','Applicant Diagnostica Stago, Inc.','Date Received 10/30/2026','Decision Date 11/27/2026','Decision Substantially Equivalent (SESE)'])
assert '/cdrh_docs/pdf26/K263879.pdf' in page and '/cdrh_docs/reviews/K263879.pdf' in page
p=pdf('review.pdf').split('\f')[0]
assert re.search(r'510\(k\) Number\s+K263879',p)
assert 'Diagnostica Stago, Inc.' in p and re.search(r'\bGIR\b',p)
assert re.search(r'STA\s+R\s+Max\s*3',p,re.I) and 'K212183' in p
wrong=pdf('letter.pdf')
assert re.findall(r'(?mi)^\s*Re:\s*(K[0-9]{6})',wrong.split('\f')[0])==['K261010']
assert 'K263879' not in wrong
for key in ['letter','review']:
    assert (root/(key+'.pdf')).read_bytes()==(root/(key+'-repeat.pdf')).read_bytes()
print(json.dumps({
 'checkedOn':'2026-12-10','acceptedDecision':dict(zip(keep,expected)),
 'originalDecision':pin('decision.html'),'exactApiRecord':pin('api.json'),
 'acceptedAgencyReview':dict(pin('review.pdf'),printedApplication='K263879',page=1,relatedAnalyzer='STA R Max 3',relatedAnalyzerApplication='K212183',twoIdenticalCaptures=True),
 'excludedIndexedSummary':dict(pin('letter.pdf'),expectedApplication='K263879',printedApplication='K261010',page=1,twoIdenticalCaptures=True,disposition='excluded-key-mismatch'),
 'commercialReferenceJoin':None,'canonicalPromotion':'held-for-distinct-source-review'
},indent=2,ensure_ascii=False))
