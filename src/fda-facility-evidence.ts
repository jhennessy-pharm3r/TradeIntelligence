import type {Route} from './model.ts';
import receipt from '../lanes/c-fda-identity/registration-identity-receipt.json' with {type:'json'};

const archive=receipt.primary;
const projections=receipt.projection;
const date=archive.member_packaging_timestamp_unzoned.slice(0,3).map(n=>String(n).padStart(2,'0')).join('-');
export const facilityArchive=Object.freeze({
  url:archive.url, sha256:archive.sha256, member:archive.member, memberDate:date,
  retrievedOn:receipt.retrieved_on, sourceRows:projections.source_data_records,
  checkedFeis:projections.candidates, admittedFeis:projections.admitted_distinct_feis,
  unresolvedFeis:projections.unresolved_feis.length, excludedAgentRows:projections.matching_U_rows_excluded
});
const id=(fei:string)=>'fda-facility-'+fei;
const facilities=projections.rows.filter(r=>r.address_type_as_filed==='F').map(r=>({
  kind:'facility' as const, id:id(r.fei), fei:r.fei, name:r.establishment_name_as_filed,
  registration:r.registration_number, registrationKey:r.registration_key, archiveRecord:r.logical_record_including_header, expiryYear:r.registration_expiry_year_as_filed,
  address:{line1:r.address_line_1,line2:r.address_line_2,locality:r.locality_as_filed,state:r.state_as_filed,
    country:r.country,zip:r.zip_as_filed,postal:r.postal_code_as_filed},
  locator:`${archive.member}, record ${r.logical_record_including_header} (header included)`,
  corroborationDate:receipt.secondary.find(q=>q.fei===r.fei&&q.result==='matches_only_reviewed_identity_fields')?.last_updated
}));
const unresolved=projections.unresolved_feis.map(fei=>({kind:'unresolved' as const,id:id(fei),fei}));
const records=[...facilities,...unresolved];
if(facilities.length!==facilityArchive.admittedFeis||records.length!==facilityArchive.checkedFeis||
   new Set(records.map(r=>r.fei)).size!==records.length||facilities.some(r=>!r.corroborationDate)){
  throw Error('FDA facility evidence receipt does not reconcile');
}
export type FacilityEvidenceRecord=(typeof records)[number];

export function selectFacilityEvidence(route:Route):FacilityEvidenceRecord[]{
  if(route.page!=='organization'||(route.jurisdiction!==''&&route.jurisdiction!=='US'))return [];
  const q=route.q.trim().toLowerCase();
  return records.filter(r=>!q||[r.id,r.fei,...(r.kind==='facility'?[r.name,r.registration,r.address.line1,r.address.line2,r.address.locality]:[])]
    .some(s=>s.toLowerCase().includes(q)));
}

export function selectedFacilityEvidence(route:Route){
  return route.record?selectFacilityEvidence(route).find(r=>r.id===route.record):undefined;
}
