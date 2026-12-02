import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {parseRoute,routeHref,selectClaims,validateRelease} from '../../src/model.ts';

export const inventory=JSON.parse(readFileSync(new URL('../fixtures/canonical-evidence-paths.json',import.meta.url)));
export const releaseBytes=readFileSync(new URL('../../public/data/release.json',import.meta.url));
export const release=validateRelease(JSON.parse(releaseBytes));
const fail=message=>{throw Error('Canonical evidence path inventory: '+message);};
const nonempty=value=>typeof value==='string'&&value.trim().length>0;
const validId=value=>nonempty(value)&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);

// Test-only adapter. Nothing in src/ imports this file or the inventory.
export function buildEvidencePathCases(spec,pack,{sha256}={}){
  const byId=new Map(pack.sources.map(source=>[source.id,source]));
  const byClaim=new Map(pack.claims.map(claim=>[claim.id,claim]));
  if(byId.size!==pack.sources.length||byClaim.size!==pack.claims.length)fail('duplicate canonical source or claim');
  if(spec.schemaVersion!==1||spec.releaseId!==pack.releaseId||spec.rightsPolicy!=='link-only'||
     spec.sourceCount!==pack.sources.length||spec.claimCount!==pack.claims.length||
     !Array.isArray(spec.classes)||!spec.classes.length)fail('release identity, size or inventory policy changed');
  if(sha256&&sha256!==spec.releaseSha256)fail('release byte fingerprint changed; re-review the inventory');
  const classIds=new Set(), sourceClaims=new Map();
  for(const claim of pack.claims){
    const entries=sourceClaims.get(claim.sourceId)??[];
    entries.push(claim.id); sourceClaims.set(claim.sourceId,entries);
  }
  const classified=new Set();
  const cases=spec.classes.map(group=>{
    const {id,label,accessMethod,sourceIds,representative:p}=group;
    if(!validId(id)||!nonempty(label)||classIds.has(id))fail('invalid or duplicate class '+id);
    classIds.add(id);
    if(!['original-bytes','official-index','first-party-record'].includes(accessMethod)||
       !Array.isArray(sourceIds)||!sourceIds.length||!p)fail('invalid source class '+id);
    for(const sourceId of sourceIds){
      const source=byId.get(sourceId);
      if(!source||!sourceClaims.has(sourceId))fail('unknown or orphan source '+sourceId);
      if(classified.has(sourceId))fail('duplicate classification for '+sourceId);
      if(source.accessMethod!==accessMethod||source.rights!==spec.rightsPolicy)fail('access or rights mismatch for '+sourceId);
      classified.add(sourceId);
    }
    const claim=byClaim.get(p.claimId),source=byId.get(p.sourceId);
    if(!sourceIds.includes(p.sourceId)||!claim||claim.sourceId!==p.sourceId)fail('foreign representative '+id);
    const entered=parseRoute(p.entryRoute),opened=parseRoute(p.recordRoute);
    if(routeHref(entered)!==p.entryRoute||routeHref(opened)!==p.recordRoute||entered.record||
       opened.record!==claim.id||entered.page!==claim.topic||
       entered.jurisdiction!==(claim.jurisdiction??'')||!entered.q||
       entered.q!==opened.q||entered.page!==opened.page||entered.jurisdiction!==opened.jurisdiction||
       !selectClaims(pack,entered).some(c=>c.id===claim.id))fail('representative not in pinned route scope '+id);
    if(!nonempty(p.dateField)||!nonempty(p.dateValue)||(p.readerHeading!==null&&!nonempty(p.readerHeading)))
      fail('empty date/scope or reader expectation for '+id);
    if(!nonempty(source.publisher)||!nonempty(claim.locator)||!nonempty(claim.limit))fail('missing reader evidence fields '+id);
    return {id,label,source,claim,...p};
  });
  const missing=[...byId.keys()].filter(id=>!classified.has(id));
  if(missing.length)fail('unclassified canonical sources: '+missing.join(', '));
  return cases;
}

export const representativePaths=buildEvidencePathCases(inventory,release,{
  sha256:createHash('sha256').update(releaseBytes).digest('hex'),
});
