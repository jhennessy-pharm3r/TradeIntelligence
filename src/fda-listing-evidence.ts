import type {FacilityEvidenceRecord} from './fda-facility-evidence.ts';
import baseline from '../lanes/d-fda-listings/receipt.json' with {type:'json'};
import identity from '../lanes/c-fda-identity/registration-identity-receipt.json' with {type:'json'};
import cohort from '../lanes/d-ordinary-equipment-cohort/receipt.json' with {type:'json'};

const weekly=cohort.weekly;
const registrationSource=weekly.archive_sources.find(s=>s.kind==='registration');
type Label = {id:string; text:string; archiveRecord:number};
type Listing = {id:string; fileId:string; productCode:string; listingRecord:number; codeRecord:number; labels:Label[]};

function reconciledSnapshot(){
  return Boolean(registrationSource &&
    weekly.original_capture_date===baseline.retrieved_on &&
    weekly.archive_sources.length===4 && baseline.sources.length===4 &&
    weekly.archive_sources.every(source=>baseline.sources.some(legacy=>
      legacy.kind===source.kind && legacy.sha256===source.sha256 && legacy.member===source.member &&
      legacy.member_packaging_timestamp_unzoned.join(',')===source.member_packaging_timestamp_unzoned.join(',')
    )));
}

export function selectFdaListingEvidence(record:FacilityEvidenceRecord, archiveSha256:string){
  if(record.kind!=='facility'||!registrationSource||archiveSha256!==registrationSource.sha256||!reconciledSnapshot())return;
  if(identity.primary.sha256!==archiveSha256||identity.primary.member!==registrationSource.member)return;
  const filed=identity.projection.rows.find(row=>
    row.address_type_as_filed==='F'&&row.fei===record.fei&&row.establishment_name_as_filed===record.name&&
    row.country===record.address.country&&row.registration_number===record.registration&&
    record.locator===`${registrationSource.member}, record ${row.logical_record_including_header} (header included)`
  );
  if(!filed)return;
  const anchor=weekly.facilities.find(f=>
    f.fei===filed.fei && f.registration_key===filed.registration_key &&
    f.registration_logical_record_including_header===filed.logical_record_including_header &&
    f.filed_establishment_name===filed.establishment_name_as_filed && f.filed_address_country===filed.country
  );
  if(!anchor)return;
  const legacy=anchor.fei===baseline.scope.fei;
  const selected=weekly.new_listings.filter(row=>row.fei===anchor.fei&&row.registration_key===anchor.registration_key);
  const rows:Listing[]=legacy?baseline.listings.map(row=>({
    id:row.listing_id,fileId:row.file_id,productCode:row.product_code,listingRecord:row.listing_record,codeRecord:row.code_record,
    labels:row.proprietary_names.map(label=>({id:label.proprietary_name_id,text:label.name_as_filed,archiveRecord:label.record}))
  })):selected.map(row=>({
    id:row.listing_id,fileId:row.file_id,productCode:row.product_code,
    listingRecord:row.listing_logical_record_including_header,codeRecord:row.code_logical_record_including_header,
    labels:row.labels.map(label=>({id:label.proprietary_name_id,text:label.name_as_filed,archiveRecord:label.logical_record_including_header}))
  }));
  if(!rows.length||rows.some(row=>!row.labels.length||row.productCode!==baseline.scope.product_code))return;
  const coverage=anchor.coverage;
  if(legacy?(baseline.scope.registration_key!==anchor.registration_key||
    baseline.scope.facility_address_record!==anchor.registration_logical_record_including_header||
    baseline.scope.establishment_name_as_filed!==anchor.filed_establishment_name||
    rows.length!==coverage.previously_admitted||
    baseline.coverage.facility_listing_links!==anchor.total_links):rows.length!==coverage.admitted_new)return;
  const labels=rows.flatMap(row=>row.labels);
  const [year,month,day]=registrationSource.member_packaging_timestamp_unzoned;
  const packagedOn=[year,month,day].map(n=>String(n).padStart(2,'0')).join('-');
  return {
    rows,fei:anchor.fei,registrationKey:anchor.registration_key,anchorRecord:anchor.registration_logical_record_including_header,
    totalLinks:anchor.total_links,productCode:baseline.scope.product_code,
    labelRows:labels.length,labelStrings:new Set(labels.map(label=>label.text)).size,
    otherClassNotAssessed:coverage.other_classification_not_assessed??0,
    mixedOutsideScope:coverage.mixed_jpa_outside_scope??0,
    soleScopeUnresolved:coverage.sole_jpa_scope_unresolved??0,
    unprojectedLabelRows:selected.reduce((n,row)=>n+row.other_label_rows_not_projected,0),
    legacyCodeRows:legacy?baseline.coverage.fda_product_code_rows:null,
    publisher:weekly.publisher, layoutUrl:weekly.layout_url,
    archives:weekly.archive_sources,packagedOn,retrievedOn:weekly.original_capture_date
  };
}
