import {canonicalEvidenceCounts} from './intelligence-metrics.ts';
import {mdallClaims,mdallSources,mdallPrefix,mdallSourcePrefix,mdallGrain,mdallReceiptPins,type MdallScope} from './mdall-policy.ts';
import {insertSource,insertRows,insertClaim,insertPrefix,type InsertScope} from './vn-equipment-insert-policy.ts';
import {orderCatalogueClaims,orderCataloguePrefix,orderCatalogueSource2024,orderCatalogueSource2025} from './catalogue-order-policy.ts';
import {decisionSource,decisionRows,decisionClaim,decisionPrefix,type DecisionScope} from './decision-policy.ts';
import {udiReceiptPins,udiRecords,udiClaim,udiSource,udiPrefix,type UdiScope} from './udi-policy.ts';
import {sourcePolicy} from './source-policy.ts';
import {catalogueDesignations,catalogueEditions, type CatalogueScope} from './catalogue-policy.ts';
import {corporatePolicy,roleActors,rolePolicy,roleTopic,type RoleProfile,type CorporateProfile} from './partner-policy.ts';
import {marketClaims,marketSources,marketClaimIds,sameProjection,type MarketEvidence} from './market-evidence.ts';
import {ownershipClaims,ownershipSources,ownershipSourceIds,ownershipClaimIds,ownershipPrefix} from './ownership-history.ts';
export const topics = ['organization','products','trade','partners','regulation','evidence'] as const;
export type Topic = typeof topics[number];
export type Route = { page: 'overview' | Topic; q: string; jurisdiction: string; record: string; twRegister?: 'snapshot' };
export type Source = { id: string; title: string; publisher: string; url: string; retrievedAt: string; sha256: string | null; rights: 'link-only'; accessMethod: 'original-bytes' | 'first-party-record' | 'official-index' };
export type Claim = { id: string; title: string; topic: Topic; jurisdiction: string | null; date: string | null; status: 'documented'; grain: string; finding: string; limit: string; sourceId: string; locator: string; originalId: string; relatedKey: string; facilityClaimId:string; catalogueScope?:CatalogueScope; roleProfile?:RoleProfile; corporateProfile?:CorporateProfile; marketEvidence?:MarketEvidence; udiScope?:UdiScope; decisionScope?:DecisionScope; insertScope?:InsertScope; mdallScope?:MdallScope };
export type Coverage = { topic: Exclude<Topic,'evidence'>; status: 'pilot' | 'not_assessed'; scope: string };
export type Release = { schemaVersion: '0.12'; releaseId: string; organizationId: string; asOf: string; sources: Source[]; claims: Claim[]; coverage: Coverage[]; tradeCoverage: {refusalGroupsAttempted:number;refusalGroupsReplayed:number;refusalMissing:string[];shipmentMonthsListed:number;shipmentMonthsWithUpstreamReceipts:number;shipmentRowsInRelease:0;scopedRefusalReport:{firstMonth:string;lastMonth:string;countries:string[];attempted:number;reconciled:number;linesScreened:number;exactMatches:0;controls:number;identities:{fei:string;name:string;country:string;linesScreened:number}[]}}; inputs: {commit:string;path:string;sha256:string}[]; receipt: { sourceRecords:number; downloaded: number; parsed: number; rejected: number; published: number; command: string } };
const safeHttps = (u: unknown) => typeof u === 'string' && /^https:\/\//.test(u) && (()=>{try {const x=new URL(u);return !x.username&&!x.password&&!!x.hostname;}catch{return false;}})();
const date = (v: unknown) => typeof v==='string' && /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v;
const filled = (...values: unknown[]) => values.every(v=>typeof v==='string'&&v.trim().length>0);
const onlyKeys = (v: object, keys: string[]) => Object.keys(v).every(k => keys.includes(k));
const hex = (v:unknown,n=64)=>typeof v==='string'&&v.length===n&&/^[0-9a-f]+$/.test(v);
const slug = (s: unknown) => typeof s === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(s);
export function validateRelease(value: unknown): Release {
  if (!value || typeof value !== 'object') throw Error('Missing public release');
  const r=value as Release;
  if (!onlyKeys(r,['schemaVersion','releaseId','organizationId','asOf','claims','sources','coverage','receipt','inputs','tradeCoverage'])) throw Error('Unexpected fields in public release');
  if(r.schemaVersion!=='0.12'||!slug(r.releaseId)||r.organizationId!=='stago-group'||!date(r.asOf)||!Array.isArray(r.claims)||!Array.isArray(r.sources)||!Array.isArray(r.coverage)||!r.receipt) throw Error('Unsupported or incomplete public release');
  const sourceIds=new Set(r.sources.map(s=>s.id));
  if(sourceIds.size!==r.sources.length||r.sources.some(s=>!onlyKeys(s,['id','title','publisher','url','retrievedAt','sha256','rights','accessMethod'])||sourcePolicy.get(s.id)!==s.url||!slug(s.id)||!filled(s.title,s.publisher)||!safeHttps(s.url)||s.rights!=='link-only'||!['original-bytes','first-party-record','official-index'].includes(s.accessMethod)||(s.accessMethod==='original-bytes'?!hex(s.sha256):s.sha256!==null)||!Number.isFinite(Date.parse(s.retrievedAt))||s.retrievedAt.slice(0,10)>r.asOf)) throw Error('Invalid or duplicate public source');
  if(new Set(r.claims.map(c=>c.id)).size!==r.claims.length||r.claims.some(c=>!onlyKeys(c,['id','title','topic','jurisdiction','date','status','grain','finding','limit','sourceId','locator','originalId','relatedKey','facilityClaimId','catalogueScope','roleProfile','corporateProfile','marketEvidence','udiScope','decisionScope','insertScope','mdallScope'])||!slug(c.id)||!sourceIds.has(c.sourceId)||c.status!=='documented'||(c.date!==null&&(!date(c.date)||c.date>r.asOf))||!topics.includes(c.topic)||(c.jurisdiction!==null&&!(/^[A-Z]{2}$/.test(c.jurisdiction)))||typeof c.facilityClaimId!=='string'||(c.facilityClaimId!==''&&(c.roleProfile?.affiliation!=='stago-group'||!r.claims.some(target=>target.id===c.facilityClaimId&&target.topic==='organization'&&target.grain==='Company-reported site')))||typeof c.relatedKey!=='string'||(c.relatedKey!==''&&!/^\d{5}$/.test(c.relatedKey))||!filled(c.title,c.grain,c.finding,c.limit,c.locator,c.originalId))) throw Error('Invalid, duplicate or unsupported claim');
  const mdallRows=r.claims.filter(c=>c.mdallScope!==undefined||c.id.startsWith(mdallPrefix)||c.sourceId.startsWith(mdallSourcePrefix)||c.grain===mdallGrain);
  const mdallOriginals=r.sources.filter(s=>s.id.startsWith(mdallSourcePrefix));
  if(mdallRows.length!==mdallClaims.length||mdallOriginals.length!==mdallSources.length||
     mdallClaims.some(row=>!mdallRows.some(actual=>actual.id===row.id&&sameProjection(row,actual)))||
     mdallSources.some(row=>!mdallOriginals.some(actual=>actual.id===row.id&&sameProjection(row,actual))))
    throw Error('Invalid exact Canadian MDALL licence–device scope');
  const projectedDecisions=decisionRows.map(decisionClaim);
  const actualDecisions=r.claims.filter(c=>c.decisionScope!==undefined||c.sourceId===decisionSource.id||c.id.startsWith(decisionPrefix));
  if(!r.sources.some(s=>s.id===decisionSource.id&&sameProjection(decisionSource,s))||actualDecisions.length!==projectedDecisions.length||
     projectedDecisions.some(c=>!actualDecisions.some(actual=>actual.id===c.id&&sameProjection(c,actual))))throw Error('Invalid FDA decision scope or source');
  if(marketSources.some(s=>!r.sources.some(actual=>actual.id===s.id&&sameProjection(s,actual)))||
     marketClaims.some(c=>!r.claims.some(actual=>actual.id===c.id&&sameProjection(c,actual))))
     throw Error('Market evidence or source differs from reviewed projection');
  const ownershipRows=r.claims.filter(c=>c.id.startsWith(ownershipPrefix)||ownershipSourceIds.has(c.sourceId)||c.corporateProfile?.kind==='ownership-history');
  if(ownershipRows.length!==ownershipClaims.length||
     ownershipClaims.some(row=>!ownershipRows.some(actual=>actual.id===row.id&&sameProjection(row,actual)))||
     ownershipSources.some(s=>!r.sources.some(actual=>actual.id===s.id&&sameProjection(s,actual))))
     throw Error('Invalid Stago Group ownership evidence or source');
  if(r.claims.some(c=>{
    if(ownershipClaimIds.has(c.id))return false; // complete reviewed source + claim compared above
    if(marketClaimIds.has(c.id))return false; // complete row was compared above
    if(c.marketEvidence!==undefined)return true;
    const policy=rolePolicy[c.id as keyof typeof rolePolicy];
    const corporateRule=corporatePolicy[c.id as keyof typeof corporatePolicy];
    const rp=c.roleProfile;
    const cp=c.corporateProfile;
    if(corporateRule){
      if(!cp||!onlyKeys(cp,['kind','date','through'])||c.topic!=='organization'||c.date!==null||rp||
         c.sourceId!==corporateRule.sourceId||('locator' in corporateRule&&(c.locator!==corporateRule.locator||c.jurisdiction!==corporateRule.jurisdiction))||
         cp.kind!==corporateRule.kind||cp.date!==corporateRule.date||cp.through!==corporateRule.through||
         [cp.date,cp.through].some(d=>d!==null&&d>r.asOf)) return true;
    }else if(cp!==undefined)return true;
    if(c.catalogueScope&&(cp||rp))return true;
    if(!policy)return rp!==undefined||c.topic==='partners'||c.topic==='evidence';
    return !rp||!onlyKeys(rp,['actor','counterparty','affiliation','affiliationSubject','affiliationClaimId','observedOn','observedAs','validFrom','validUntil'])||
      rp.actor!==roleActors[policy.actorId]||rp.counterparty!==(policy.counterpartyId?roleActors[policy.counterpartyId]:null)||
      rp.affiliation!==policy.affiliation||rp.affiliationSubject!==roleActors[policy.affiliationEntityId]||rp.affiliationClaimId!==policy.affiliationClaimId||c.topic!==roleTopic(rp.affiliation)||
      c.sourceId!==policy.sourceId||c.relatedKey!==policy.ref||c.jurisdiction!==policy.jurisdiction||
      rp.observedOn!==c.date||rp.observedOn!==policy.observedOn||rp.observedAs!==policy.observedAs||
      rp.validFrom!==policy.validFrom||rp.validUntil!==policy.validUntil||
      (rp.affiliationClaimId!==null&&!r.claims.some(target=>target.id===rp.affiliationClaimId&&target.topic==='organization'&&!!target.corporateProfile));
  })||[...Object.keys(rolePolicy),...Object.keys(corporatePolicy)].some(id=>!r.claims.some(c=>c.id===id)))throw Error('Invalid corporate or functional role scope');
  const udis=r.claims.filter(c=>c.udiScope!==undefined||c.grain==='AccessGUDID primary DI'||
    c.id.startsWith(udiPrefix)||c.sourceId.startsWith(udiPrefix));
  const udiSources=r.sources.filter(s=>s.id.startsWith(udiPrefix));
  if(udis.length!==udiRecords.length||udiSources.length!==udiRecords.length||
     udiRecords.some(p=>{
       const claim=udiClaim(p),source=udiSource(p);
       return !udis.some(c=>c.id===claim.id&&sameProjection(claim,c))||
         !udiSources.some(s=>s.id===source.id&&sameProjection(source,s));
     })) throw Error('Invalid public AccessGUDID identifier scope');
  const orders=r.claims.filter(c=>c.id.startsWith(orderCataloguePrefix)||c.sourceId===orderCatalogueSource2024.id);
  const currentNA=r.sources.find(s=>s.id===orderCatalogueSource2025.id);
  if(!sameProjection(orderCatalogueSource2024,r.sources.find(s=>s.id===orderCatalogueSource2024.id))||
     currentNA?.url!==orderCatalogueSource2025.url||currentNA.sha256!==orderCatalogueSource2025.sha256||
     orders.length!==orderCatalogueClaims.length||orderCatalogueClaims.some(row=>!orders.some(actual=>row.id===actual.id&&sameProjection(row,actual))))
    throw Error('Invalid exact order catalogue scope');
  const inserts=r.claims.filter(c=>c.insertScope!==undefined||c.sourceId===insertSource.id||c.id.startsWith(insertPrefix));
  if(!sameProjection(insertSource,r.sources.find(s=>s.id===insertSource.id))||inserts.length!==insertRows.length||
    insertRows.some(row=>!inserts.some(c=>c.id===insertPrefix+row.ref&&sameProjection(insertClaim(row),c))))
    throw Error('Invalid official-indexed product insert scope');
  const catalogue=r.claims.filter(c=>c.topic==='products'&&c.relatedKey!==''&&!c.udiScope&&!c.insertScope&&!c.id.startsWith(orderCataloguePrefix));
  if(r.claims.some(c=>c.catalogueScope!==undefined&&(c.topic!=='products'||c.relatedKey===''))||
    catalogue.length!==Object.values(catalogueEditions).reduce((n,s)=>n+s.refs.length,0)||
    Object.entries(catalogueEditions).some(([key,scope])=>{
      const rows=catalogue.filter(c=>c.sourceId==='doc-de-'+key);
      return rows.length!==scope.refs.length||scope.refs.some(ref=>rows.filter(c=>c.relatedKey===ref).length!==1)||
        rows.some(c=>!c.catalogueScope||!onlyKeys(c.catalogueScope,['edition','language','publicationRegion','designation','pdfPages'])||
          c.catalogueScope.edition!==scope.edition||c.catalogueScope.language!==scope.language||
          c.catalogueScope.publicationRegion!==scope.publicationRegion||c.originalId!==c.relatedKey||c.jurisdiction!==null||
          c.grain!=='Catalogue observation'||c.date!==null||c.facilityClaimId!==''||
          c.catalogueScope.designation!==catalogueDesignations[c.relatedKey as keyof typeof catalogueDesignations]||
          !Array.isArray(c.catalogueScope.pdfPages)||!c.catalogueScope.pdfPages.length||
          c.catalogueScope.pdfPages.some((n,i,pages)=>!Number.isSafeInteger(n)||n<1||(i>0&&n<=pages[i-1]))||
          c.locator!=='PDF page(s) '+c.catalogueScope.pdfPages.join(', ')||
          r.sources.find(s=>s.id===c.sourceId)?.accessMethod!=='original-bytes');
    })) throw Error('Invalid public catalogue scope');
  const coverage=r.coverage;
  if(coverage.length!==5||topics.slice(0,5).some(t=>coverage.filter(c=>c.topic===t).length!==1)||coverage.some(c=>!onlyKeys(c,['topic','status','scope'])||!filled(c.scope)||!['pilot','not_assessed'].includes(c.status)||((c.status==='pilot')!==r.claims.some(x=>x.topic===c.topic)))) throw Error('Invalid coverage ledger');
  const x=r.receipt;
  if(!onlyKeys(x,['sourceRecords','downloaded','parsed','rejected','published','command'])||![x.downloaded,x.parsed,x.rejected,x.published].every(n=>Number.isSafeInteger(n)&&n>=0)||x.sourceRecords!==r.sources.length||x.downloaded!==r.sources.filter(s=>s.accessMethod==='original-bytes').length||x.parsed!==x.rejected+x.published||x.published!==r.claims.length||!filled(x.command)) throw Error('Release counts do not reconcile');
  const inputPaths=['lanes/b-c-h/observations.json','lanes/d-e/release.json','lanes/g/release.json','lanes/g/refusal-gap-probe.json',...[...udiReceiptPins,...mdallReceiptPins].map(pin=>pin.path)];
  if(!Array.isArray(r.inputs)||r.inputs.length!==inputPaths.length||
     new Set(r.inputs.map(x=>x.path)).size!==inputPaths.length||
     r.inputs.some(x=>!onlyKeys(x,['commit','path','sha256'])||!hex(x.commit,40)||!hex(x.sha256)||!inputPaths.includes(x.path))||
     [...udiReceiptPins,...mdallReceiptPins].some(pin=>!r.inputs.some(x=>sameProjection(pin,x)))) throw Error('Invalid pinned inputs');
  const t=r.tradeCoverage;
  if(!t||!onlyKeys(t,['refusalGroupsAttempted','refusalGroupsReplayed','refusalMissing','shipmentMonthsListed','shipmentMonthsWithUpstreamReceipts','shipmentRowsInRelease','scopedRefusalReport'])||
    ![t.refusalGroupsAttempted,t.refusalGroupsReplayed,t.shipmentMonthsListed,t.shipmentMonthsWithUpstreamReceipts].every(n=>Number.isSafeInteger(n)&&n>=0)||
    !Array.isArray(t.refusalMissing)||new Set(t.refusalMissing).size!==t.refusalMissing.length||t.refusalMissing.some(p=>!/^\d{4}-\d{4}$/.test(p))||
    t.refusalGroupsAttempted!==t.refusalGroupsReplayed+t.refusalMissing.length||t.shipmentMonthsWithUpstreamReceipts>t.shipmentMonthsListed||t.shipmentRowsInRelease!==0||
    !r.claims.filter(c=>c.topic==='trade').every(c=>c.grain==='FDA refusal line'&&c.jurisdiction==='US'&&c.sourceId.startsWith('fda-refusal-archive-')&&!c.relatedKey)) throw Error('Invalid trade coverage ledger');
  const g=t.scopedRefusalReport;
  if(!g||!onlyKeys(g,['firstMonth','lastMonth','countries','attempted','reconciled','linesScreened','exactMatches','controls','identities'])||
    g.firstMonth!=='2014-01'||g.lastMonth!=='2023-12'||!Array.isArray(g.countries)||g.countries.join(',')!=='FR,IE'||
    g.attempted!==240||g.reconciled!==g.attempted||!Number.isSafeInteger(g.linesScreened)||g.linesScreened<0||g.exactMatches!==0||
    !Array.isArray(g.identities)||g.controls!==2||g.identities.length!==g.controls||new Set(g.identities.map(i=>i.fei)).size!==g.controls||
    g.identities.map(i=>i.country).join(',')!==g.countries.join(',')||g.identities.reduce((n,i)=>n+i.linesScreened,0)!==g.linesScreened||g.identities.some(i=>!onlyKeys(i,['fei','name','country','linesScreened'])||!Number.isSafeInteger(i.linesScreened)||i.linesScreened<0||!/^\d{10}$/.test(i.fei)||!r.claims.some(c=>c.topic==='trade'&&c.originalId===i.fei&&c.title===i.name))) throw Error('Invalid scoped FDA refusal report receipt');
  return r;
}
export function parseRoute(hash: string): Route {
  const [raw, query] = hash.replace(/^#\/?/,'').split('?',2);
  const p = new URLSearchParams(query);
  const page = topics.includes(raw as Topic) ? raw as Topic : 'overview';
  const jurisdiction = p.get('country') || '';
  const record = p.get('record') || '';
  const tw=p.getAll('tw-register');
  const route:Route={page,q:(p.get('q')||'').trim().slice(0,160),jurisdiction:/^[A-Z]{2}$/.test(jurisdiction)?jurisdiction:'',record:slug(record)?record:''};
  if(route.page==='products'&&route.jurisdiction==='TW'&&!route.record&&tw.length===1&&tw[0]==='snapshot')route.twRegister='snapshot';
  return route;
}
export function routeHref(r: Route): string {
  const p=new URLSearchParams();
  if(r.q.trim())p.set('q',r.q.trim());
  if(r.jurisdiction)p.set('country',r.jurisdiction);
  if(r.record)p.set('record',r.record);
  if(r.page==='products'&&r.jurisdiction==='TW'&&!r.record&&r.twRegister==='snapshot')p.set('tw-register','snapshot');
  return '#/'+r.page+(p.size?'?'+p:'');
}
export function selectClaims(r: Release, route: Route): Claim[] {
  const q=route.q.toLowerCase();
  return r.claims.filter(c=>(!q.includes('/')||!c.mdallScope||q===c.originalId)&&(route.page==='overview'||route.page==='evidence'||route.page===c.topic)&&(!route.jurisdiction||route.jurisdiction===c.jurisdiction)&&(!q || [c.title,c.finding,c.originalId,c.grain,c.relatedKey,c.catalogueScope?.edition??'',c.catalogueScope?.language??'',c.catalogueScope?.publicationRegion??'',c.roleProfile?.actor??'',c.roleProfile?.counterparty??'',c.corporateProfile?.date??'',c.decisionScope?.productCode??'',c.decisionScope?.applicant??'',c.udiScope?.publicRecordKey??'',c.marketEvidence?.kind==='sfda-combined-role'?c.marketEvidence.productAsListed:''].some(s=>s.toLowerCase().includes(q))));
}

export function summarizeEvidence(claims: Claim[]) {
  return canonicalEvidenceCounts(claims);
}

export type CatalogueClaim = Claim & {catalogueScope:CatalogueScope};
export function catalogueFileClaims(release: Release, sourceId: string): CatalogueClaim[] {
  return release.claims.filter((c):c is CatalogueClaim=>c.sourceId===sourceId&&!!c.catalogueScope)
    .sort((a,b)=>a.relatedKey.localeCompare(b.relatedKey,'en'));
}
