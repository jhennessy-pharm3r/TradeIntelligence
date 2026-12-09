from datetime import date
from hashlib import sha256
from pathlib import Path
import json, sys
root=Path(sys.argv[1])
pins={
 'NCT05875987':('05f1adebf564af0ac8245157079777c3bea8819f6415b3406e86636c723c3352','HEMCS-044','pilot',50,1),
 'NCT06415760':('faaaa420d8322d90831ce987ee0bc2613c617b78f0762202c0b1192ff00ac125','HEMCS-047','reference-range',129,3),
 'NCT06255496':('7e1c7bd3adbfd4e15c45ba05076fa97a66f7e44cfe059feae9ee7ab6635f6a8d','HEMCS-048','performance',296,6),
}
rows=[]
for key,(digest,protocol,kind,total,n_sites) in pins.items():
    a=(root/f'{key}.a.json').read_bytes()
    assert a==(root/f'{key}.b.json').read_bytes() and sha256(a).hexdigest()==digest
    src=json.loads(a); p=src['protocolSection']; i=p['identificationModule']; st=p['statusModule']
    assert i['nctId']==key and i['orgStudyIdInfo']['id']==protocol and st['overallStatus']=='COMPLETED'
    assert p['sponsorCollaboratorsModule']['leadSponsor']['name']=='HemoSonics LLC'
    assert p['designModule']['enrollmentInfo']=={'count':total,'type':'ACTUAL'} and src['hasResults'] is False
    loc=[{f:r[f] for f in ('facility','city','state','country')} for r in p['contactsLocationsModule']['locations']]
    assert len(loc)==n_sites and len({(l['facility'],l['city'],l['state']) for l in loc})==n_sites
    assert {l['country'] for l in loc}=={'United States'}
    assert st['completionDateStruct']['type']==st['lastUpdatePostDateStruct']['type']=='ACTUAL'
    end=st['completionDateStruct']['date']
    rows.append({'key':key,'protocol':protocol,'kind':kind,'title':i['officialTitle'],'registeredActualEnrollment':total,'listedLocations':loc,'completedAsReported':end,'lastUpdatePosted':st['lastUpdatePostDateStruct']['date'],'registryResultsPosted':False,'sha256':digest})
assert len({r['key'] for r in rows})==3
before,ref,performance=rows
assert ref['registeredActualEnrollment']==129 and len(ref['listedLocations'])==3
assert len({l['facility'] for l in ref['listedLocations']})==2 # Same organization name in two distinct cities
assert performance['registeredActualEnrollment']==296 and len(performance['listedLocations'])==6
assert date.fromisoformat(performance['completedAsReported'])>date.fromisoformat('2025-08-25')
print(json.dumps({'source':'ClinicalTrials.gov structured sponsor records','retrievedUtc':'2026-12-09','sponsor':'HemoSonics LLC','deviceContext':'Quantra QStat in obstetrics','rows':rows,'fdaCrosswalkAdmitted':False,'commercialUseAdmitted':False,'canonicalAdded':0},ensure_ascii=False,indent=2))
