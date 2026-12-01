import type {FacilityEvidenceRecord} from './fda-facility-evidence.ts';
import pair from '../lanes/gh-fda-declared-pair/runtime.json' with {type:'json'};

export function fdaDeclaredPairFor(record:FacilityEvidenceRecord, registrationArchiveSha256:string){
  const registration=pair.sources.find(s=>s.kind==='registration');
  if(record.kind!=='facility'||!registration||registration.sha256!==registrationArchiveSha256)return;
  const selected=([pair.manufacturer,pair.importer]).find(entity=>
    record.fei===entity.fei&&record.name===entity.name&&
    record.registration===entity.registrationNumber&&record.address.country===entity.filedCountry&&
    record.locator===`${registration.member}, record ${entity.record} (header included)`
  );
  if(!selected||pair.jurisdiction!=='US'||pair.effectiveStart!==null||pair.effectiveEnd!==null)return;
  return {pair,other: selected===pair.manufacturer?pair.importer:pair.manufacturer,registration};
}
