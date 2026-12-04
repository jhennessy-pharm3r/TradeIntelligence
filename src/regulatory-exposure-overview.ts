import {csvCell} from './evidence-export.ts';
import {materialEvidence} from './material-evidence.ts';
import {preparePublicMaterials,type PublicMaterialExample,type PublicMaterialSource} from './material-assessment/material-assessment.ts';
import {coverage,fields,jurisdictions,registerAsOf,registerLimit,registerVersion,sourceReceiptUrl,type SourceRow} from './regulatory-source-register.ts';
import type {Release} from './model.ts';
import {reagentRows,reagentRoles,type ReagentEvidenceRow,type ReagentRole} from './material-assessment/fda-reagent-evidence.ts';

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
/** Historical evidence is a separate reviewed cohort; roles are mutually exclusive. */
export function historicalMaterialSummary(rows:readonly ReagentEvidenceRow[]=reagentRows){
  const roles=(Object.keys(reagentRoles) as ReagentRole[]).map(id=>({id,label:reagentRoles[id],count:rows.filter(r=>r.association_role===id).length}));
  return {observations:rows.length,families:new Set(rows.map(r=>r.product_family)).size,decisions:new Set(rows.map(r=>r.decision_id)).size,roles};
}
export function exposureSummary(release:Release,sources:readonly SourceRow[],examples:readonly PublicMaterialExample[],source?:PublicMaterialSource){
  const hardware=materialEvidence(release,{page:'products',record:'',q:'',jurisdiction:''});
  const materials=preparePublicMaterials(examples,source);
  const knownMaterials=materials.filter(m=>m.evidence==='known'&&m.witness);
  return {hardware,materials,knownMaterials,historical:historicalMaterialSummary(),refs:new Set(hardware.map(r=>r.cells.ref)).size,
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

/** Recent project source reviews within the selected jurisdiction, not legal-change events. */
export function latestReviewedSources(sources:readonly SourceRow[],jurisdiction:string){
  return filterExposureSources(sources,jurisdiction,'','').filter(r=>r.reviewedOn!==null)
    .sort((a,b)=>b.reviewedOn!.localeCompare(a.reviewedOn!)||a.id.localeCompare(b.id)).slice(0,6);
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

/** Spreadsheet handoff of the same validated, selected source slices as JSON.
 * No free-text input, private data or evaluated requirements are introduced. */
export function exposureInvestigationCsv(sources:readonly SourceRow[],releaseId:string,filter:ExposureQueueFilter){
  const result=exposureInvestigationExport(sources,releaseId,filter);
  if(!result)return null;
  const metadata=['release_id','register_version','register_as_of','grain','filter_jurisdiction','filter_family','filter_coverage','filter_priority_only','filtered_row_count','regulatory_assessment','limit'];
  const columns=[...fields,'families','receipt_url'];
  const prefix=[result.release_id,result.source_register.version,result.source_register.as_of,result.grain,result.filters.jurisdiction,
    result.filters.family,result.filters.coverage,String(result.filters.priority_only),String(result.row_count),result.regulatory_assessment,result.limit];
  const records=result.rows.map(row=>{
    const values=new Map<string,unknown>(Object.entries(row));
    return [...prefix,...columns.map(key=>{
      const v=values.get(key);
      return typeof v==='string'?v:Array.isArray(v)?v.join('; '):null;
    })];
  });
  return '\ufeff'+[[...metadata,...columns],...records].map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
