import type {FacilityEvidenceRecord} from './fda-facility-evidence.ts';
import reviewed from '../lanes/c-g-fda-recall/recall-runtime.json' with {type:'json'};

const official='https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfres/res.cfm?id=';
const fei='2245451';

export function recallEvidenceForFacility(record:FacilityEvidenceRecord){
  if(record.kind!=='facility'||record.id!=='fda-facility-'+fei||record.fei!==fei||
     record.registration!==fei||record.locator!=='Registration.txt, record 71 (header included)')return;
  if(reviewed.cohort.fei!==fei||reviewed.records.length!==7||reviewed.records.some(r=>
    r.fei!==fei||!/^\d+$/.test(r.cfresId)||r.initiated<reviewed.cohort.from||
    r.initiated>reviewed.cohort.through||r.posted<r.initiated))return;
  if(new Set(reviewed.records.map(r=>r.cfresId)).size!==7||
     new Set(reviewed.records.map(r=>r.recallNumber)).size!==7)return;
  const ids=[...new Set(reviewed.records.map(r=>r.eventId))];
  if(ids.length!==4)return;
  return {...reviewed,groups:ids.map(id=>({id,records:reviewed.records.filter(r=>r.eventId===id).map(r=>({
    ...r, officialUrl:official+r.cfresId, locator:'results['+r.resultIndex+'] (zero-based)'
  }))}))};
}
