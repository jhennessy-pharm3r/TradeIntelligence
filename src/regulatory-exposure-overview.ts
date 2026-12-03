import {materialEvidence} from './material-evidence.ts';
import {preparePublicMaterials,type PublicMaterialExample,type PublicMaterialSource} from './material-assessment/material-assessment.ts';
import {coverage,fields,jurisdictions,registerAsOf,registerLimit,registerVersion,sourceReceiptUrl,type SourceRow} from './regulatory-source-register.ts';
import type {Release} from './model.ts';

export const regulatoryFamilies=[
 ['controlled','Controlled substances'],['precursors','Chemical precursors'],['animal','Animal-origin materials'],
 ['wildlife','Wildlife and protected species'],['human','Human-origin biological materials'],['chemical','Chemical restrictions'],
 ['devices','Medical devices'],['pharma','Pharmaceuticals'],['dangerous','Dangerous goods'],
 ['customs','Customs and tariffs'],['trade','Sanctions and trade restrictions'],['environment','Environmental requirements'],
] as const;
export type RegulatoryFamily=typeof regulatoryFamilies[number][0];
export function sourceFamilies(r:SourceRow):RegulatoryFamily[]{
  // Exact, deliberately conservative source-scope classification. A general authority
  // pointer is not a controlled list or an evaluated regulatory provision.
  if(r.id==='us-dea')return ['controlled'];
  if(r.id==='us-dea-listed-chemical-catalogue')return ['precursors'];
  if(r.id==='us-fda-cber-import-context'||r.id==='us-fda-hctp-context')return ['human'];
  if(r.topic==='pharma')return ['pharma'];
  if(r.id==='us-aphis')return ['animal'];
  if(r.id==='us-fws')return ['wildlife'];
  if(r.id==='us-epa')return ['chemical','environment'];
  if(r.id==='us-phmsa')return ['dangerous'];
  if(r.id==='gb-mhra-alert-index')return ['devices','pharma'];
  if(r.topic==='restriction')return ['trade'];
  if(r.topic==='customs')return ['customs'];
  if(['device','establishment','safety'].includes(r.topic))return ['devices'];
  return [];
}
export function exposureSummary(release:Release,sources:readonly SourceRow[],examples:readonly PublicMaterialExample[],source?:PublicMaterialSource){
  const hardware=materialEvidence(release,{page:'products',record:'',q:'',jurisdiction:''});
  const materials=preparePublicMaterials(examples,source);
  const knownMaterials=materials.filter(m=>m.evidence==='known'&&m.witness);
  return {hardware,materials,knownMaterials,refs:new Set(hardware.map(r=>r.cells.ref)).size,
    jurisdictions:new Set(sources.map(r=>r.jurisdiction)).size,
    families:regulatoryFamilies.filter(([key])=>sources.some(r=>sourceFamilies(r).includes(key))).length,
    originalChecked:sources.filter(r=>r.coverage==='replayed'),gaps:sources.filter(r=>r.coverage!=='replayed'),
    priority:sources.filter(r=>r.priority==='P0'),
    // Canonical release has no admitted product-specific material-to-rule assessment table.
    applicabilityState:'not-assessed' as const};
}
export function coverageFamilyMatrix(sources:readonly SourceRow[]){
  return regulatoryFamilies.map(([id,label])=>{
    const rows=sources.filter(r=>sourceFamilies(r).includes(id));
    const counts=Object.fromEntries(Object.keys(coverage).map(status=>[status,rows.filter(r=>r.coverage===status).length])) as Record<keyof typeof coverage,number>;
    return {id,label,rows,counts};
  });
}
export function filterExposureSources(sources:readonly SourceRow[],jurisdiction:string,family:string,status:string,priorityOnly=false){
  return sources.filter(r=>(!jurisdiction||r.jurisdiction===jurisdiction)&&
    (!family||(family==='other'?sourceFamilies(r).length===0:sourceFamilies(r).some(f=>f===family)))&&
    (!status||(status==='gap'?r.coverage!=='replayed':r.coverage===status))&&(!priorityOnly||r.priority==='P0'));
}

export type ExposureQueueFilter={jurisdiction:string;family:string;status:string;priorityOnly:boolean};
// Recompute from the validated public catalogue rather than trusting displayed row IDs.
export function exposureInvestigationExport(sources:readonly SourceRow[],releaseId:string,filter:ExposureQueueFilter){
  const {jurisdiction,family,status,priorityOnly}=filter;
  if((jurisdiction&&!Object.hasOwn(jurisdictions,jurisdiction))||
     (family&&family!=='other'&&!regulatoryFamilies.some(([key])=>key===family))||
     (status&&status!=='gap'&&!Object.hasOwn(coverage,status))||typeof priorityOnly!=='boolean')return null;
  const selected=filterExposureSources(sources,jurisdiction,family,status,priorityOnly);
  return {schema:'public-regulatory-investigation-v1',release_id:releaseId,
    source_register:{version:registerVersion,as_of:registerAsOf},grain:'one selected public reference-source slice',
    filters:{jurisdiction:jurisdiction||null,family:family||null,coverage:status||null,priority_only:priorityOnly},
    row_count:selected.length,regulatory_assessment:'not-assessed',limit:registerLimit,
    rows:selected.map(r=>({...Object.fromEntries(fields.map(k=>[k,r[k]])),families:sourceFamilies(r),receipt_url:sourceReceiptUrl(r.receipt)}))};
}
