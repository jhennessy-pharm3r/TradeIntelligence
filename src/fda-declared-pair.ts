import type {FacilityEvidenceRecord} from './fda-facility-evidence.ts';
import pair from '../lanes/gh-fda-declared-pair/runtime.json' with {type:'json'};
import additional from '../lanes/gh-fda-declared-pair/additional.runtime.json' with {type:'json'};
import boundary from '../lanes/gh-fda-declared-pair/boundary.runtime.json' with {type:'json'};

function matchesFiledIdentity(record:FacilityEvidenceRecord,entity:typeof pair.manufacturer,member:string){
  return record.kind==='facility'&&record.fei===entity.fei&&record.name===entity.name&&
    record.registration===entity.registrationNumber&&record.address.country===entity.filedCountry&&
    record.locator===`${member}, record ${entity.record} (header included)`;
}

export function fdaDeclaredPairFor(record:FacilityEvidenceRecord, registrationArchiveSha256:string){
  const registration=pair.sources.find(s=>s.kind==='registration');
  if(record.kind!=='facility'||!registration||registration.sha256!==registrationArchiveSha256)return;
  const selected=[pair.manufacturer,pair.importer].find(entity=>matchesFiledIdentity(record,entity,registration.member));
  if(!selected||pair.jurisdiction!=='US'||pair.effectiveStart!==null||pair.effectiveEnd!==null)return;
  return {pair,other: selected===pair.manufacturer?pair.importer:pair.manufacturer,registration};
}

export function additionalFdaDeclaredPairsFor(record:FacilityEvidenceRecord,registrationArchiveSha256:string){
  const registration=pair.sources.find(s=>s.kind==='registration');
  if(record.kind!=='facility'||!registration||registration.sha256!==registrationArchiveSha256||
     additional.registrationSha256!==registrationArchiveSha256||additional.jurisdiction!=='US'||
     additional.packagingDate!==pair.packagingDate)return;
  const isImporter=matchesFiledIdentity(record,pair.importer,registration.member);
  const visible=additional.pairs.filter(row=>isImporter||matchesFiledIdentity(record,row.manufacturer,registration.member));
  if(!visible.length)return;
  return {visible,isImporter,importer:pair.importer,packagingDate:additional.packagingDate,
    reviewedOn:additional.reviewedOn,receiptUrl:additional.receiptUrl,
    scopeCheck:boundary.registrationSha256===registrationArchiveSha256&&boundary.packagingDate===additional.packagingDate
      ?boundary:undefined};
}
