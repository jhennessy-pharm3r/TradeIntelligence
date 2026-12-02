import {facilityArchive,selectFacilityEvidence} from '../fda-facility-evidence.ts';
import {productRegisterCoverage} from '../product-register-coverage.ts';
import {routeHref,selectClaims,type Release,type Route} from '../model.ts';
import {mappedAddressAtlasRows,type AtlasPoint} from './mapped-address-atlas.ts';
import {ft900ContextScope} from '../ft900-context-scope.ts';
import issues2026 from '../../lanes/k-i-ft900-2026-vintage-cohort/runtime.json' with {type:'json'};
import q4Issues from '../ft900-q4-2025.runtime.json' with {type:'json'};
import janSep2025Issues from '../ft900-jan-sep-2025.runtime.json' with {type:'json'};

export const atlasLayerIds=['filed-address','mapped-business-address','market-register','reported-market-role','refusal-jurisdiction','national-context',
  'operating-site','manufacturing-site','research-site','logistics-site','external-partner','company-trade','company-export','upstream-reported','hazard'] as const;
export type AtlasLayerId=typeof atlasLayerIds[number];
type GeographyRole='filed-address'|'administrative-point'|'registration'|'reported-role'|'reporting'|'aggregate'|'operating'|'manufacturing'|'research'|'logistics'|'external-role'|'observed-import'|'observed-export'|'upstream'|'facility-exposure';
type GeometryPolicy='country'|'administrative-point'|'none';
type LayerRule={role:GeographyRole;geometry:GeometryPolicy;criterion:string};
export const atlasLayerRules={
  'filed-address':{role:'filed-address',geometry:'country',criterion:'An exact FEI and named country on the filed establishment address; no site coordinates.'},
  'mapped-business-address':{role:'administrative-point',geometry:'administrative-point',criterion:'An exact public filed or registered business address, separately matched to a rights-cleared coordinate record with a source key and CRS. It is not proof of operating activity.'},
  'market-register':{role:'registration',geometry:'country',criterion:'Exact issuer, record type, register jurisdiction and source date; not current sales or authorization.'},
  'reported-market-role':{role:'reported-role',geometry:'country',criterion:'Exact source and as-reported role within its regulatory jurisdiction; no verified independent commercial affiliation inferred.'},
  'refusal-jurisdiction':{role:'reporting',geometry:'country',criterion:'An exact original FDA refusal line identifies a reporting jurisdiction, not an origin, destination or shipment.'},
  'national-context':{role:'aggregate',geometry:'country',criterion:'Issuer, period, measure unit and national scope; no values assigned to Stago or endpoints inferred.'},
  'operating-site':{role:'operating',geometry:'none',criterion:'Exact physical location plus evidence of actual operations with a dated scope and precision, not an administrative address or a discovery lead.'},
  'manufacturing-site':{role:'manufacturing',geometry:'none',criterion:'Exact physical location with dated, site-specific manufacturing activity from an eligible source.'},
  'research-site':{role:'research',geometry:'none',criterion:'Exact physical location and dated, site-specific research or development activity; an organization or brand name alone does not qualify.'},
  'logistics-site':{role:'logistics',geometry:'none',criterion:'Exact physical location and dated evidence of a specific logistics role; a mailing address or product filing does not qualify.'},
  'external-partner':{role:'external-role',geometry:'none',criterion:'Exact legal identity, dated independent affiliation, documented commercial role and verified public location.'},
  'company-trade':{role:'observed-import',geometry:'none',criterion:'Independent original import line with exact company, time and unambiguous endpoint fields under the publisher’s definitions; no FEI or refusal proxy.'},
  'company-export':{role:'observed-export',geometry:'none',criterion:'Independent original export line with exact company, time and unambiguous endpoint fields under the publisher’s definitions; no register or sales-market proxy.'},
  'upstream-reported':{role:'upstream',geometry:'none',criterion:'Exact upstream line provenance, rights and grain plus documented endpoint meanings; archive coverage is not observed movement.'},
  'hazard':{role:'facility-exposure',geometry:'none',criterion:'Verified operating location, compatible pinned public exposure geometry, source vintage, resolution and a reproducible spatial join; no loss or compliance assessment.'},
} satisfies Record<AtlasLayerId,LayerRule>;

export type AtlasRow={
  id:string;country:string|null;label:string;role:string;grain:string;publisher:string;
  date:string|null;dateLabel:string;limit:string;href:string;locator:string;
  point?:AtlasPoint;searchAliases?:string[];
  measure?:{matching:number;reviewed:number;unit:string};
};
export type AtlasLayer={
  id:AtlasLayerId;label:string;note:string;state:'available'|'outside-filter'|'not-assessed';
  rows:AtlasRow[];inCountry:AtlasRow[];rule:LayerRule;
};
export const atlasPages=['overview','organization','trade'] as const;
const regions=new Intl.DisplayNames(['en'],{type:'region'});
export const geographyName=(code:string|null)=>code?regions.of(code)??code:'Unassigned';
export const defaultAtlasLayer=(page:Route['page']):AtlasLayerId=>page==='trade'?'refusal-jurisdiction':'filed-address';
const ftLatest=issues2026.at(-1)!;
const us='US';

export function selectAtlasCohort(release:Release,route:Route,country:string,releaseHash=''):AtlasLayer[]{
  if(!atlasPages.some(p=>p===route.page)||route.record)return [];
  const allowed=(code:string)=>!route.jurisdiction||route.jurisdiction===code;
  const as=(page:Route['page'],jurisdiction=route.jurisdiction):Route=>({...route,page,jurisdiction,record:''});
  const sources=new Map(release.sources.map(s=>[s.id,s]));
  const addresses=selectFacilityEvidence(as('organization')).map((row):AtlasRow=>({
    id:row.id,label:row.kind==='facility'?row.name:'FEI '+row.fei+' — unresolved in this snapshot',
    country:row.kind==='facility'?row.address.country:null,
    role:row.kind==='facility'?'Address country as filed':'No address country admitted',
    grain:row.kind==='facility'?'One weekly FDA filed establishment address per exact FEI':'One unresolved candidate FEI',
    publisher:'U.S. Food and Drug Administration',date:facilityArchive.memberDate,dateLabel:'Weekly file packaging date (no time zone)',
    limit:'Not a verified operating site, activity, current registration status or trade observation.',
    href:routeHref({...as('organization',us),record:row.id}),
    locator:row.kind==='facility'?row.locator:facilityArchive.member+' and exact openFDA query; no matching record in this review',
  }));
  const registers=productRegisterCoverage(as('products')).filter(row=>row.inView>0).map((row):AtlasRow=>({
    id:'filed-market-'+row.jurisdiction,label:row.dataset,country:row.jurisdiction,
    role:'Register jurisdiction',grain:row.grain,publisher:row.source,date:row.stamps[0]?.value??null,
    dateLabel:row.stamps[0]?.label??'Date not supplied',limit:row.limit,
    href:routeHref(row.target),locator:row.dataset,
    measure:{matching:row.inView,reviewed:row.reviewed,unit:row.plural},
  }));
  const sa=selectClaims(release,as('evidence')).flatMap((claim):AtlasRow[]=>{
    const publisher=sources.get(claim.sourceId)?.publisher;
    if(!publisher||!allowed('SA')||claim.jurisdiction!=='SA'||claim.marketEvidence?.kind!=='sfda-combined-role')return [];
    return [{id:claim.id,label:claim.marketEvidence.entityAsListed,country:'SA',role:'Regulatory notice jurisdiction',
      grain:'One SFDA notice with a combined representative/importer column',publisher,
      date:claim.marketEvidence.publishedOn,dateLabel:'Notice publication date',limit:claim.limit,locator:claim.locator,
      href:routeHref({...as('evidence','SA'),record:claim.id})}];
  });
  const refusals=selectClaims(release,as('trade')).flatMap((claim):AtlasRow[]=>{
    const source=sources.get(claim.sourceId);
    if(!source||source.accessMethod!=='original-bytes'||claim.grain!=='FDA refusal line'||claim.jurisdiction!==us)return [];
    return [{id:claim.id,label:claim.title,country:us,role:'Evidence/reporting jurisdiction only',
      grain:'One documented FDA refusal line',publisher:source.publisher,date:claim.date,dateLabel:'Refusal date',
      limit:'No origin, destination, shipment, importer, route or refusal rate established.',
      locator:claim.locator,href:routeHref({...as('trade',us),record:claim.id})}];
  });
  const ftScope=ft900ContextScope(as('trade'));
  const context:AtlasRow[] = ftScope==='visible'?[{
    id:'ft900-national-issues',label:'National medical equipment import context',country:us,role:'National statistic geography',
    grain:'One issue series; one fixed publication per saved vintage',publisher:ftLatest.publishers.join(' and '),
    date:ftLatest.releaseDate,dateLabel:'Latest saved issue publication date',
    limit:'National end-use statistics only, not company imports, origins, destination markets or routes.',
    locator:'FT900 Exhibit '+ftLatest.pdf.exhibit+', Part '+ftLatest.pdf.part+' · preserved as-issued issues',
    href:routeHref(as('trade',us)),
    measure:{matching:issues2026.length+q4Issues.length+janSep2025Issues.length,
      reviewed:issues2026.length+q4Issues.length+janSep2025Issues.length,unit:'as-issued national publications'},
  }]:[];
  const layer=(id:AtlasLayerId,label:string,note:string,state:AtlasLayer['state'],candidates:AtlasRow[]=[]):AtlasLayer=>{
    const rule=atlasLayerRules[id];
    const rows=state!=='available'||rule.geometry==='none'?[]:candidates.filter(row=>
      rule.geometry==='administrative-point'?row.point?.id===row.id:row.point===undefined);
    return {id,label,note,state,rule,rows,inCountry:country?rows.filter(row=>row.country===country):rows};
  };
  return [
    layer('filed-address','FDA filed addresses','Colors show countries on FDA-filed addresses, not site positions. Unassigned FEIs are table-only.',
      allowed(us)?'available':'outside-filter',addresses),
    layer('mapped-business-address','Mapped business addresses',
      'Civic address points matched to exact filed or registry records. Country is physical address geography; evidence jurisdiction is the issuing source. Neither establishes an operating site, occupancy or hazard.',
      (allowed(us)||allowed('FR'))?'available':'outside-filter',mappedAddressAtlasRows(route,releaseHash)),
    layer('market-register','Market register observations','Separate filing/register observations; row units differ by authority and are never added together. Not current sales or authorization.',
      !route.jurisdiction||['CA','BR','IT','TW'].includes(route.jurisdiction)?'available':'outside-filter',registers),
    layer('reported-market-role','Reported market roles','Saudi SFDA notice jurisdiction only; combined roles do not establish actual distribution, trade or a verified external partner.',
      allowed('SA')?'available':'outside-filter',sa),
    layer('refusal-jurisdiction','FDA refusal reporting','The United States is the reporting jurisdiction, not an origin, destination or location of the manufacturer.',
      allowed(us)?'available':'outside-filter',refusals),
    layer('national-context','National trade context','As-issued, national aggregate publications; no company values or routes. Independent national statistics do not support a company search.',
      ftScope==='visible'?'available':'outside-filter',context),
    layer('operating-site','Verified operating sites','No eligible operating-site coordinates admitted. A public address does not prove occupancy or onsite activity.','not-assessed'),
    layer('manufacturing-site','Verified manufacturing sites','No manufacturing location qualifies for point display in this release.','not-assessed'),
    layer('research-site','Verified R&D sites','No research or development location qualifies for point display in this release.','not-assessed'),
    layer('logistics-site','Verified logistics sites','No logistics location qualifies for point display in this release.','not-assessed'),
    layer('external-partner','Verified external partners','A point requires exact legal identity, dated independent affiliation, documented commercial role, and verified public location. No point qualifies.','not-assessed'),
    layer('company-trade','Observed company imports','No independently admitted company import observations with verified endpoints; unknown is not no trade.','not-assessed'),
    layer('company-export','Observed company exports','No independently admitted company export observations with verified endpoints; unknown is not no trade.','not-assessed'),
    layer('upstream-reported','Upstream-reported trade','The archive calendar records upstream availability, not eligible country flows or endpoints.','not-assessed'),
    layer('hazard','Facility hazard evidence','No verified site-to-hazard linkage in this atlas; absence of a layer is not absence of exposure.','not-assessed'),
  ];
}
