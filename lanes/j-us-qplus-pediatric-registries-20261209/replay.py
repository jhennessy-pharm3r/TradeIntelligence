"""Replay exact pinned original public registry responses and FDA age text."""
from pathlib import Path
import hashlib,json,subprocess,sys
r=json.loads(Path(__file__).with_name('receipt.json').read_text())
cap=Path(sys.argv[1])
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for row in r['studies']:
    a,b=(cap/(row['id']+x+'.json') for x in ('-a','-b'))
    assert h(a)==h(b)==row['sourceSha256']
    d=json.loads(a.read_text())['protocolSection']
    i=d['identificationModule']; s=d['statusModule']; e=d['designModule']['enrollmentInfo']
    assert (i['nctId'],i['orgStudyIdInfo']['id'],s['overallStatus'],s['lastUpdatePostDateStruct']['date'])==(row['id'],row['protocol'],row['status'],row['updatedAsShown'])
    assert s['startDateStruct']=={'date':row['estimatedStart'],'type':'ESTIMATED'}
    assert e=={'count':row['estimatedEnrollment'],'type':'ESTIMATED'}
    assert d['sponsorCollaboratorsModule']['leadSponsor']['name']==row['sponsor']
    actual=[{'facility':x['facility'],'city':x['city'],'state':x.get('state'),'country':x['country']} for x in d['contactsLocationsModule']['locations']]
    assert actual==row['sites']
old=r['earlierTerminated']
a,b=(cap/('05645133'+x+'.json') for x in ('-a','-b'))
assert h(a)==h(b)==old['sourceSha256']
d=json.loads(a.read_text())['protocolSection'];i=d['identificationModule'];p=d['statusModule']
assert (i['nctId'],i['orgStudyIdInfo']['id'],p['overallStatus'],p['whyStopped'],p['lastUpdatePostDateStruct']['date'])==(old['id'],old['protocol'],old['status'],old['stopReasonAsReported'],old['updatedAsShown'])
assert p['startDateStruct']=={'date':old['actualStart'],'type':'ACTUAL'}
assert p['completionDateStruct']=={'date':old['actualCompletion'],'type':'ACTUAL'}
assert d['designModule']['enrollmentInfo']=={'count':old['actualEnrollment'],'type':'ACTUAL'}
assert [{k:s[k] for k in ('facility','city','state','country')} for s in d['contactsLocationsModule']['locations']]==old['sites']
f=cap/'fda.pdf'; assert h(f)==r['fdaScopeMemoSha256']
t=subprocess.check_output(['pdftotext','-f','2','-l','2','-layout',str(f),'-'],text=True)
assert 'perioperative patients age 18 years and older' in t
k=cap/'fda-k.pdf'; m=r['fdaModification']; assert h(k)==m['sha256']
for n in m['agePages']:
    text=subprocess.check_output(['pdftotext','-f',str(n),'-l',str(n),'-layout',str(k),'-'],text=True)
    assert 'age 18 years and older' in text
print('Two exact QPlus study plans, a separate terminated record, and both FDA source age scopes reproduced.')
