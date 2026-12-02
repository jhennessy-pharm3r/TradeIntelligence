import runtime from '../lanes/l-nrw-building-address-reader/runtime.json' with {type:'json'};
import {selectFacilityEvidence,type FacilityEvidenceRecord} from './fda-facility-evidence.ts';
import type {Route} from './model.ts';

// The downstream MDALL-only release preserves the exact company witness and its source.
// The original address receipt remains pinned to its original release; no wildcard accepted.
export const mdallReleaseWithSameCompanyWitness='ce78d4e9a1db6e8b9040de3550693e6165c41e178059b5b5f9d94bc148d990d9';


export function selectMappedBusinessAddress(route:Route,record:FacilityEvidenceRecord,
  registrationArchiveSha256:string,canonicalReleaseSha256:string){
  const {scope,point,source}=runtime;
  const expected=scope.expectedFda;
  const id='fda-facility-'+expected.fei;
  if(route.page!=='organization'||route.record!==id||
     (route.jurisdiction!==''&&route.jurisdiction!=='US')||
     record.kind!=='facility'||record.id!==id||record.fei!==expected.fei||
     registrationArchiveSha256!==expected.archiveSha256||
     (canonicalReleaseSha256!==scope.companyWitnessReleaseSha&&canonicalReleaseSha256!==mdallReleaseWithSameCompanyWitness)||
     !selectFacilityEvidence(route).some(r=>r.kind==='facility'&&r.id===id))return;
  if(record.name!==expected.registeredName||record.registration!==expected.registration||
     record.locator!==expected.locator||record.address.line1!==expected.line1||
     record.address.line2!==expected.line2||record.address.locality!==expected.locality||
     record.address.country!==expected.country||record.address.postal!==expected.postal||
     record.address.state!==''||record.address.zip!==''||
     scope.country!==expected.country||point.placementCode!=='A'||
     point.crs!=='EPSG:25832'||point.horizontalAccuracyMetres!==null)return;
  const companyRoute:Route={page:'organization',record:scope.separateCompanyRecordId,jurisdiction:scope.country,q:''};
  return {point,source,municipality:scope.municipality,street:scope.street,houseNumber:scope.houseNumber,
    companyRoute,sourceCountry:scope.country};
}

export type MappedBusinessAddress=NonNullable<ReturnType<typeof selectMappedBusinessAddress>>;
