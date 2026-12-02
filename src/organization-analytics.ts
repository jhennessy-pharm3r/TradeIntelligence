import {routeHref,selectClaims,type Claim,type Release,type Route} from './model.ts';
import {corporateKinds,type CorporateKind} from './partner-policy.ts';

export type DatePrecision='day'|'month'|'year'|'not stated';
export type ObservationDate={value:string|null;through:string|null;precision:DatePrecision;meaning:string};

const exactDateMeanings:Readonly<Record<string,string>>={
  'stago-former-us-name':'Company-reported historical name years',
  'org-stago-us':'Company-reported formation year',
  'org-tcoag-ie':'Company-reported formation year',
  'org-trinity-coagulation-assets':'Seller-reported transaction month',
  'org-stago-instruments-merger':'Court-recorded merger day',
  'org-stago-ownership-negotiations-2025':'Negotiation announcement day',
  'org-stago-ownership-authorization-2026':'Competition authorization day',
  'org-stago-ownership-purchase-reported-2026':'Published purchase announcement day',
  'org-stago-ownership-shareholders-2026':'Company-reported ownership-change year',
  'org-tr-direct-operations-2016':'Company-reported operating-change year',
  'org-tr-albio-subsidiary-2017':'Month of company subsidiary statement',
};

const precision=(date:string|null):DatePrecision=>date===null?'not stated':
  /^\d{4}-\d{2}-\d{2}$/.test(date)?'day':/^\d{4}-\d{2}$/.test(date)?'month':/^\d{4}$/.test(date)?'year':'not stated';
const observationDate=(claim:Claim):ObservationDate=>{
  const value=claim.corporateProfile?.date??null;
  const grain=precision(value);
  const through=claim.corporateProfile?.through??null;
  return {value:grain==='not stated'?null:value,through:precision(through)==='not stated'?null:through,precision:grain,
    meaning:grain==='not stated'?'Timing not stated in selected evidence':exactDateMeanings[claim.id]??'Source-reported timing'};
};

export type OrganizationSource={id:string;publisher:string;title:string;locator:string};
export type OrganizationReference={
  claimId:string;title:string;href:string;outsideFilter:boolean;source:OrganizationSource;
};
export type ReciprocalEvidenceLink=OrganizationReference&{assertion:'affiliation witness'|'reported address witness'};
export type CorporateObservation=OrganizationReference&{
  kind:CorporateKind;typeLabel:string;date:ObservationDate;finding:string;limit:string;jurisdiction:string|null;
};
export type BusinessAddressObservation=OrganizationReference&{
  kind:'company-reported-address';jurisdiction:string|null;finding:string;limit:string;
};
export type GroupRoleObservation=OrganizationReference&{
  kind:'group-role-observation';actor:string;roleLabel:string;observed:ObservationDate;jurisdiction:string|null;
  affiliation:OrganizationReference;address:OrganizationReference|null;finding:string;limit:string;
};

const affiliateKinds=new Set<CorporateKind>(['subsidiary','group-affiliation']);
const isAddress=(c:Claim)=>c.topic==='organization'&&c.grain==='Company-reported site';
const exactAddressAnchor=(c:Claim|undefined)=>c&&isAddress(c)?c:undefined;
const exactAffiliationAnchor=(c:Claim|undefined)=>c?.topic==='organization'&&c.corporateProfile&&
  affiliateKinds.has(c.corporateProfile.kind)?c:undefined;

// These tuples pin the two already published, explicitly linked filing records.
// This is navigation over checked evidence, not a new relationship discovery rule.
const reciprocalWitnesses=[
  {id:'partner-tcoag-makes-00801',actor:'Tcoag Deutschland GmbH',roleLocator:'Manufacturing establishment and product fields',
    grain:'Manufacturing establishment named in device declaration',
    affiliation:{id:'org-tcoag-de',source:'tcoag-subsidiaries',kind:'subsidiary'},
    address:{id:'stago-lemgo-site',source:'stago-rd'}},
  {id:'partner-stago-owns-device-00801',actor:'Diagnostica Stago S.A.S.',roleLocator:'Device owner and product fields',
    grain:'Device owner named in device declaration',
    affiliation:{id:'org-stago-fr',source:'stago-group',kind:'group-affiliation'},address:null},
] as const;

export function selectOrganizationAnalytics(release:Release,route:Route,visible:readonly Claim[]=selectClaims(release,route),
  hrefFor:(target:Route)=>string=routeHref){
  if(route.page!=='organization'||route.record)return;
  const allowed=new Set(visible.map(c=>c.id));
  // The supplied view can narrow the canonical filter, not inject a look-alike claim or widen it.
  const claims=selectClaims(release,route).filter(c=>allowed.has(c.id));
  const inScope=new Set(claims.map(c=>c.id));
  const byId=new Map(release.claims.map(c=>[c.id,c]));
  const bySource=new Map(release.sources.map(s=>[s.id,s]));
  const ref=(claim:Claim):OrganizationReference|undefined=>{
    const src=bySource.get(claim.sourceId);
    if(!src)return;
    const outsideFilter=!inScope.has(claim.id);
    return {claimId:claim.id,title:claim.title,outsideFilter,
      href:hrefFor(outsideFilter?{page:'organization',q:'',jurisdiction:claim.jurisdiction??'',record:claim.id}:{...route,record:claim.id}),
      source:{id:src.id,publisher:src.publisher,title:src.title,locator:claim.locator}};
  };
  const corporate:CorporateObservation[]=[];
  const addresses:BusinessAddressObservation[]=[];
  const roles:GroupRoleObservation[]=[];
  for(const claim of claims){
    const reference=ref(claim);
    if(!reference)continue;
    const {finding,limit,jurisdiction}=claim;
    const kind=claim.corporateProfile?.kind;
    if(kind&&Object.hasOwn(corporateKinds,kind)){
      corporate.push({...reference,kind,typeLabel:corporateKinds[kind],date:observationDate(claim),finding,limit,jurisdiction});
      continue;
    }
    if(isAddress(claim)){
      addresses.push({...reference,kind:'company-reported-address',finding,limit,jurisdiction});
      continue;
    }
    const role=claim.roleProfile;
    if(role?.affiliation!=='stago-group'||!role.affiliationClaimId||role.affiliationSubject!==role.actor)continue;
    const affiliationTarget=exactAffiliationAnchor(byId.get(role.affiliationClaimId));
    const affiliation=affiliationTarget&&ref(affiliationTarget);
    if(!affiliation)continue;
    const addressTarget=exactAddressAnchor(byId.get(claim.facilityClaimId));
    const observedPrecision=precision(role.observedOn);
    roles.push({...reference,kind:'group-role-observation',actor:role.actor,roleLabel:claim.grain,
      observed:{value:observedPrecision==='not stated'?null:role.observedOn,through:null,precision:observedPrecision,
        meaning:role.observedAs==='filing'?'Filing date as recorded':role.observedAs==='letter'?'Letter date':'Source page update date'},
      affiliation,address:addressTarget?ref(addressTarget)??null:null,finding,limit,jurisdiction});
  }
  corporate.sort((a,b)=>(a.date.value??'~').localeCompare(b.date.value??'~')||a.claimId.localeCompare(b.claimId));
  const dated=corporate.filter(row=>row.date.value!==null);
  const undated=corporate.filter(row=>row.date.value===null);
  const bands=Object.entries(corporateKinds).flatMap(([kind,label])=>{
    const count=corporate.filter(row=>row.kind===kind).length;
    return count?[{kind:kind as CorporateKind,label,count}]:[];
  });
  const affiliationObservations=corporate.filter(row=>affiliateKinds.has(row.kind));
  const reciprocal=new Map<string,ReciprocalEvidenceLink[]>();
  const register=(anchor:Claim,claim:Claim,assertion:ReciprocalEvidenceLink['assertion'])=>{
    if(!inScope.has(anchor.id)||!bySource.has(anchor.sourceId))return;
    const reference=ref(claim);
    if(!reference)return;
    const href=hrefFor({page:'organization',q:'',jurisdiction:'VN',record:claim.id});
    const row={...reference,href,assertion};
    reciprocal.set(anchor.id,[...(reciprocal.get(anchor.id)??[]),row]);
  };
  const declaration=bySource.get('vn-declaration-632785');
  if(declaration?.accessMethod==='official-index'){
    for(const witness of reciprocalWitnesses){
      const claim=byId.get(witness.id),role=claim?.roleProfile;
      if(!claim||claim.topic!=='organization'||claim.sourceId!==declaration.id||claim.originalId!=='632785'||
         claim.jurisdiction!=='VN'||claim.locator!==witness.roleLocator||claim.grain!==witness.grain||
         role?.actor!==witness.actor||role.affiliationSubject!==witness.actor||role.affiliation!=='stago-group'||
         role.affiliationClaimId!==witness.affiliation.id||role.observedOn!=='2026-04-29'||role.observedAs!=='filing'||
         role.validFrom!==null||role.validUntil!==null)continue;
      const anchor=exactAffiliationAnchor(byId.get(witness.affiliation.id));
      if(anchor?.sourceId!==witness.affiliation.source||anchor.corporateProfile?.kind!==witness.affiliation.kind)continue;
      register(anchor,claim,'affiliation witness');
      if(witness.address&&claim.facilityClaimId===witness.address.id){
        const address=exactAddressAnchor(byId.get(witness.address.id));
        if(address?.sourceId===witness.address.source)register(address,claim,'reported address witness');
      }
    }
  }
  return {dated,undated,bands,affiliationObservations,addresses,roles,reciprocal,
    currentDirectLegalParent:{status:'not established' as const},
    physicalSiteCount:{status:'not measured' as const}};
}
