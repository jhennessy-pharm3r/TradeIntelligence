import {routeHref,selectClaims,type Claim,type Release,type Route} from './model.ts';
import {brazilEquipmentEvidence} from './brazil-anvisa-equipment.ts';
import {administrativeRegisterView} from './administrative-instrument-register.ts';
import {italyProductRegister as italy} from './product-register-coverage.ts';
import {tfdaInstrumentEvidence} from './tfda-instrument-evidence.ts';
import {udiRegister,type RegisterRow} from './udi-equipment-register.ts';
import {fdaHistoricalEvidence} from './fda-historical-decisions.ts';
import {selectRecoveredApplications} from './stago-application-gap.ts';
import {selectFdaDeNovoEvidence} from './fda-denovo-evidence.ts';
import reviews from '../lanes/e-i-fda-instrument-docs/runtime.json' with {type:'json'};
import sds from './sds-coverage-public.json' with {type:'json'};

export type ProductObservationKind='catalogue'|'primary-di'|'decision'|'supporting-decision'|'denovo'|'supporting-di'|'canada'|'brazil'|'italy'|'taiwan';
export type ProductReviewCohort='canonical'|'supporting';
type DateRole='Device publication'|'FDA decision'|'Device added to licence'|'Registration publication'|'Initial notification completed'|'Licence issued';
type PartyRole='Labeler as filed'|'FDA applicant as filed'|'FDA requester as printed'|'Company ID on parent licence; name from company record'|'Registration holder as filed'|'Manufacturer as filed';

export type ProductObservation={
  id:string;
  kind:ProductObservationKind;
  cohort:ProductReviewCohort;
  title:string;
  sourceIdentifier:string;
  identityContext:string|null;
  /** A catalogue field means only the number printed in this row's source. */
  catalogueNumberAsFiled:string|null;
  asFiledRole:PartyRole|null;
  asFiledParty:string|null;
  evidenceJurisdiction:string|null;
  eventDate:string|null;
  eventDateRole:DateRole|null;
  publisher:string;
  captureDate:string;
  locator:string;
  detailHref:string;
  canonicalClaimId?:string;
  manufacturerReportedInstrumentWitness?:true;
};

const safeCatalogueRefs=new Set([
  '00760','00797','00801','58832','58833','58104','59022','86177','86785','87506','87507','87508',
  '87509','87510','87511','87512','87513','89377','89451'
]);

export const productCohorts=[
  {id:'catalogue',title:'Catalogue editions',cohort:'canonical',grain:'One exact REF in one published edition',
   limits:'Region and language describe a publication, not sale, registration or country approval.'},
  {id:'primary-di',title:'Published U.S. device IDs',cohort:'canonical',grain:'One exact AccessGUDID primary DI',
   limits:'Model, brand, DI and any catalogue field are separate. A labeler string is not a manufacturer or ownership finding.'},
  {id:'decision',title:'Historical FDA decisions',cohort:'canonical',grain:'One exact reviewed instrument 510(k) number',
   limits:'A historical FDA decision is not a current status, approval, REF or UDI match.'},
  {id:'supporting-decision',title:'Additional FDA 510(k) decisions',cohort:'supporting',grain:'One exact additional FDA 510(k) decision key',
   limits:'Archive and individual FDA page evidence concern the same decision, not additional decisions. No current authorization, REF, DI, site or shipment is inferred.'},
  {id:'denovo',title:'FDA De Novo decisions',cohort:'supporting',grain:'One exact historical FDA De Novo decision key',
   limits:'Separate FDA pathway, not a 510(k). Historical decision does not establish current authorization, ownership or material composition.'},
  {id:'supporting-di',title:'Additional U.S. device IDs',cohort:'supporting',grain:'One exact AccessGUDID primary DI',
   limits:'Separately reviewed label records, excluded from canonical findings. No link between models, brands or other markets is inferred.'},
  {id:'canada',title:'Canada · MDALL',cohort:'canonical',grain:'One exact parent licence and internal device ID',
   limits:'Licence, device, removal and capture dates are distinct. A company on a licence does not prove manufacturing or ownership.'},
  {id:'brazil',title:'Brazil · ANVISA',cohort:'supporting',grain:'One exact reviewed registration row',
   limits:'Family labels are kept as filed without resolving exact models or current authorization.'},
  {id:'italy',title:'Italy · Ministry of Health',cohort:'supporting',grain:'One register type and identifier',
   limits:'Date denotes completed initial notification, not licence issue, authorization or availability.'},
  {id:'taiwan',title:'Taiwan · FDA',cohort:'supporting',grain:'One full printed licence identifier',
   limits:'The issue date does not establish current authorization; the two source locators per ID are not two licences.'},
] as const satisfies readonly {id:ProductObservationKind;title:string;cohort:ProductReviewCohort;grain:string;limits:string}[];

type KindData=(typeof productCohorts)[number];
type Shown=KindData & {rows:ProductObservation[];reviewed:number};

const within=(route:Route,jurisdiction:string)=>!route.jurisdiction||route.jurisdiction===jurisdiction;
const selectRoute=(route:Route,jurisdiction:string)=>({...route,jurisdiction,record:''});
const supportingHref=(jurisdiction:string,q:string)=>routeHref({page:'products',q,jurisdiction,record:''});
const claimHref=(route:Route,c:Claim)=>routeHref({...route,page:'products',record:c.id});

function canonicalProductObservations(release:Release,route:Route,udiRows:readonly RegisterRow[]){
  const sources=new Map(release.sources.map(s=>[s.id,s]));
  const selected=new Set(selectClaims(release,{...route,page:'products'}).map(c=>c.id));
  const diIds=new Set(udiRows.flatMap(row=>row.publishedClaimId?[row.publishedClaimId]:[]));
  return release.claims.flatMap((c): ProductObservation[]=>{
    if(c.udiScope?!diIds.has(c.id):!selected.has(c.id))return [];
    const s=sources.get(c.sourceId);
    if(!s)return [];
    // A label can match a filed date or issuer in the audited UDI register
    // without matching generic findings search. Its drill must still resolve.
    const target=c.udiScope&&!selected.has(c.id)?{...route,q:c.originalId}:route;
    const base={id:c.id,cohort:'canonical' as const,title:c.title,
      evidenceJurisdiction:c.jurisdiction,eventDate:c.date,publisher:s.publisher,
      captureDate:s.retrievedAt.slice(0,10),locator:c.locator,detailHref:claimHref(target,c),canonicalClaimId:c.id};
    if(c.mdallScope)return [{...base,kind:'canada',sourceIdentifier:c.originalId,identityContext:null,
      catalogueNumberAsFiled:null,asFiledRole:'Company ID on parent licence; name from company record',asFiledParty:c.mdallScope.filedCompanyName,
      eventDateRole:'Device added to licence'}];
    if(c.catalogueScope&&safeCatalogueRefs.has(c.relatedKey)&&c.relatedKey===c.originalId&&s.accessMethod==='original-bytes'){
      const {edition,language,publicationRegion}=c.catalogueScope;
      return [{...base,kind:'catalogue',sourceIdentifier:c.originalId,
        identityContext:[edition,language,publicationRegion].filter(Boolean).join(' · '),
        catalogueNumberAsFiled:c.relatedKey,asFiledParty:null,asFiledRole:null,eventDateRole:null}];
    }
    if(c.udiScope&&diIds.has(c.id))return [{...base,kind:'primary-di',sourceIdentifier:c.originalId,
      identityContext:c.udiScope.model,catalogueNumberAsFiled:c.udiScope.catalogNumber,
      asFiledParty:c.udiScope.labeler,asFiledRole:'Labeler as filed',eventDateRole:'Device publication'}];
    if(c.decisionScope&&c.decisionScope.productCode==='JPA'&&c.decisionScope.kNumber===c.originalId)return [{
      ...base,kind:'decision',sourceIdentifier:c.originalId,identityContext:c.decisionScope.productCode,catalogueNumberAsFiled:null,
      asFiledParty:c.decisionScope.applicant,asFiledRole:'FDA applicant as filed',eventDateRole:'FDA decision'
    }];
    return [];
  });
}

function supportingProductObservations(route:Route,udiRows:readonly RegisterRow[]):ProductObservation[]{
  const base={cohort:'supporting' as const,catalogueNumberAsFiled:null,identityContext:null};
  const results:ProductObservation[]=[];
  for(const r of udiRows.filter(item=>!item.publishedClaimId)){
    const i=r.identity;
    results.push({...base,id:'supporting-di:'+i.primaryDi,kind:'supporting-di',title:i.brand,sourceIdentifier:i.primaryDi,
      identityContext:i.versionModelNumber,catalogueNumberAsFiled:i.catalogNumber,
      asFiledParty:i.reportedLabeler,asFiledRole:'Labeler as filed',evidenceJurisdiction:'US',
      eventDate:i.devicePublishDate,eventDateRole:'Device publication',publisher:r.publisher,captureDate:r.observedOn.slice(0,10),
      locator:r.access.locator,detailHref:supportingHref('US',i.primaryDi),
      ...(r.instrumentWitness?{manufacturerReportedInstrumentWitness:true as const}:{})});
  }
  if(within(route,'US')){
    const historical=fdaHistoricalEvidence(selectRoute(route,'US'));
    if(historical)for(const r of historical.rows){
      results.push({...base,id:'supporting-510k:'+r.kNumber,kind:'supporting-decision',title:r.deviceNameAsFiled,
        sourceIdentifier:r.kNumber,identityContext:r.productCode,asFiledParty:r.applicantAsFiled,asFiledRole:'FDA applicant as filed',
        evidenceJurisdiction:'US',eventDate:r.decisionDate,eventDateRole:'FDA decision',publisher:historical.publisher,
        captureDate:historical.capturedOn,locator:'FDA archive logical record '+r.archiveRecordNumber,
        detailHref:supportingHref('US',r.kNumber)});
    }
    for(const {row:r,archive} of selectRecoveredApplications(selectRoute(route,'US'))){
      results.push({...base,id:'supporting-510k:'+r.application,kind:'supporting-decision',title:r.deviceName,
        sourceIdentifier:r.application,identityContext:r.productCode,asFiledParty:r.applicant,asFiledRole:'FDA applicant as filed',
        evidenceJurisdiction:'US',eventDate:r.decisionDate,eventDateRole:'FDA decision',publisher:'U.S. Food and Drug Administration',
        captureDate:archive.capturedOn,locator:archive.member+', logical record '+r.recordNumber,
        detailHref:supportingHref('US',r.application)});
    }
    const denovo=selectFdaDeNovoEvidence(selectRoute(route,'US'));
    if(denovo){const d=denovo.decision;
      results.push({...base,id:'supporting-denovo:'+d.decisionKey,kind:'denovo',title:d.deviceNameAsPrinted,
        sourceIdentifier:d.decisionKey,identityContext:d.productCodeAsPrinted,asFiledParty:d.requesterAsPrinted,
        asFiledRole:'FDA requester as printed',evidenceJurisdiction:'US',eventDate:d.decisionDate,eventDateRole:'FDA decision',
        publisher:denovo.publisher,captureDate:denovo.retrievedOn,locator:denovo.source.locator,
        detailHref:supportingHref('US',d.decisionKey)});
    }
  }
  if(within(route,'BR')){
    const v=brazilEquipmentEvidence(selectRoute(route,'BR'));
    if(v)for(const r of v.rows){
      const key=r.registrationNumberAsShown;
      results.push({...base,id:'anvisa:'+key,kind:'brazil',title:r.commercialLabelAsShown,sourceIdentifier:key,
        asFiledParty:r.registrationHolderAsShown,asFiledRole:'Registration holder as filed',evidenceJurisdiction:'BR',
        eventDate:r.registrationPublicationDate,eventDateRole:'Registration publication',publisher:v.publisher,
        captureDate:r.csvCaptureDate,locator:`CSV physical line ${r.physicalLineIncludingHeader}, counting the header; capture ${r.csvCaptureDate} UTC`,
        detailHref:supportingHref('BR',key)});
    }
  }
  if(within(route,'IT')){
    const v=administrativeRegisterView(italy,selectRoute(route,'IT'),route.jurisdiction);
    if(v.mode==='supporting')for(const r of v.rows){
      results.push({...base,id:'italy-rdm:'+r.registerKey,kind:'italy',title:r.labelAsFiled,sourceIdentifier:r.registerKey,
        asFiledParty:r.partyAsFiled,asFiledRole:'Manufacturer as filed',evidenceJurisdiction:'IT',
        eventDate:r.reportedDate,eventDateRole:'Initial notification completed',publisher:italy.publisher,
        captureDate:italy.retrievedOn,locator:r.locator,detailHref:supportingHref('IT',r.registerKey)});
    }
  }
  if(within(route,'TW')){
    const v=tfdaInstrumentEvidence(selectRoute(route,'TW'));
    if(v)for(const r of v.rows){
      const key=r.licenceIdAsFiled;
      results.push({...base,id:'tfda:'+key,kind:'taiwan',title:r.englishLabelAsFiled,sourceIdentifier:key,
        asFiledParty:r.manufacturerAsFiled,asFiledRole:'Manufacturer as filed',evidenceJurisdiction:'TW',
        eventDate:r.issueDate,eventDateRole:'Licence issued',publisher:v.publisher,captureDate:v.retrievedOn,
        locator:v.member+', logical records '+r.locators.map(x=>x.logicalRecordIncludingHeader).join(' and '),
        detailHref:supportingHref('TW',key)});
    }
  }
  return results;
}

export function productAnalytics(release:Release,route:Route){
  if(route.page!=='products'||route.record)return;
  const all=(r:Route)=>{
    const udiRows=within(r,'US')?udiRegister(release,selectRoute(r,'US')).rows:[];
    return [...canonicalProductObservations(release,r,udiRows),...supportingProductObservations(r,udiRows)];
  };
  const selected=all(route), baseline=all({...route,q:'',jurisdiction:''});
  const cohorts:Shown[]=productCohorts.filter(def=>!route.jurisdiction||
    baseline.some(row=>row.kind===def.id&&row.evidenceJurisdiction===route.jurisdiction))
    .map(def=>({...def,rows:selected.filter(r=>r.kind===def.id),reviewed:baseline.filter(r=>r.kind===def.id).length}));
  const exactRefCount=new Set(selected.filter(row=>row.kind==='catalogue').map(row=>row.sourceIdentifier)).size;
  const decisionById=new Set(selected.filter(row=>row.kind==='decision').map(row=>row.sourceIdentifier));
  return {cohorts,exactRefCount,
    documentContext:{
      auditedDecisionReferences:reviews.documents.filter(d=>decisionById.has(d.reference)).map(d=>d.reference),
      decisionAuditDate:reviews.reviewedOn,
      showSds:!route.jurisdiction&&!route.q,
      sdsIndexFiles:sds.indexes.length,sdsPointers:sds.pointerRows,sdsRefStrings:sds.uniqueRefStrings,
      sdsOriginals:sds.individualOriginalsVerified,sdsCheckedOn:sds.observedOn
    }};
}
