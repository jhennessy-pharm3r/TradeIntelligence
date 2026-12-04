import type {FacilityEvidenceRecord} from './fda-facility-evidence.ts';
import event92007 from './fda-recall-92007.runtime.json' with {type:'json'};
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

/** A separately reviewed historical FDA event, not an extension of the frozen 2025 cohort. */
export function historicalRecallEvidenceForFacility(record:FacilityEvidenceRecord){
  const baseline=recallEvidenceForFacility(record);
  if(!baseline||event92007.recallingFirmFei!==baseline.cohort.fei||
     event92007.recallingFirmAsReported!==baseline.records[0].recallingFirm||
     !/^\d+$/.test(event92007.eventId)||event92007.firmInitiatedOn>=baseline.cohort.from||
     event92007.fdaPostedOn<event92007.firmInitiatedOn||event92007.records.length!==3)return;
  if(new Set(event92007.records.map(r=>r.cdrhRecordId)).size!==3||
     new Set(event92007.records.map(r=>r.recallNumber)).size!==3||
     new Set(event92007.records.map(r=>r.apiResultIndex)).size!==3||
     baseline.groups.some(g=>g.id===event92007.eventId)||
     event92007.records.some(r=>!/^\d+$/.test(r.cdrhRecordId)||!/^Z-\d{4}-\d{4}$/.test(r.recallNumber)||
       !/^K\d{6}$/.test(r.filed510kReference)||!Number.isInteger(r.apiResultIndex)||r.apiResultIndex<0||r.apiResultIndex>=3||
       baseline.records.some(prior=>prior.cfresId===r.cdrhRecordId||prior.recallNumber===r.recallNumber)))return;
  return {...event92007,sourceUrl:'https://api.fda.gov/device/recall.json?'+new URLSearchParams({
    search:'res_event_number:"'+event92007.eventId+'"',limit:'20'
  })};
}
