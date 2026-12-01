import type {FacilityEvidenceRecord} from './fda-facility-evidence.ts';

export type FiledCountrySelection='all'|'unassigned'|`country:${string}`;
const keyOf=(record:FacilityEvidenceRecord):FiledCountrySelection=>
  record.kind==='facility'?`country:${record.address.country}`:'unassigned';
const names=new Intl.DisplayNames(['en'],{type:'region'});

export function filedCountryChoices(records:FacilityEvidenceRecord[]){
  const counts=new Map<FiledCountrySelection,number>();
  for(const r of records){const key=keyOf(r);counts.set(key,(counts.get(key)??0)+1);}
  const groups=[...counts].map(([key,count])=>({
    key,count,label:key==='unassigned'?'Unassigned':names.of(key.slice(8))??key.slice(8)
  })).sort((a,b)=>Number(a.key==='unassigned')-Number(b.key==='unassigned')||a.label.localeCompare(b.label,'en'));
  return [{key:'all' as const,count:records.length,label:'All in view'},...groups];
}

export function facilityRecordsByFiledCountry(records:FacilityEvidenceRecord[],selection:FiledCountrySelection){
  return selection==='all'?records:records.filter(r=>keyOf(r)===selection);
}
