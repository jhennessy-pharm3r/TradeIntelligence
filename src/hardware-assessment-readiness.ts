import {materialEvidence,materialColumns,materialFacets,materialTableId} from './material-evidence.ts';
import {analyticalFacets,analyticalSelection,parseAnalysisView} from './analytics/analytical-table.ts';
import {regulatorySourceRows} from './regulatory-source-register-data.ts';
import {jurisdictions,topics,coverage,registerVersion,registerAsOf,type SourceRow} from './regulatory-source-register.ts';
import type {Release,Route} from './model.ts';

export const readinessVersion='hardware-readiness-v1';
export const missingHardwareInputs=[
  'Original product document with verified issue or revision date',
  'Exact substance identity, grade and complete composition at the component grain',
  'Documented intended use and activity',
  'Confirmed destination and relevant assessment date',
  'Reviewed applicable legal provision, conditions and exclusions',
  'Qualified applicability review',
] as const;
export function hardwareReadiness(release:Release,route:Route,rowId:string,jurisdiction:string,topic:string,hash=''){
  const allRows=materialEvidence(release,route);
  const view=parseAnalysisView(hash,materialTableId,materialColumns,analyticalFacets(allRows,materialFacets));
  const rows=analyticalSelection(allRows,materialColumns,view).filtered;
  const selected=rows.find(r=>r.id===rowId);
  const question=Object.hasOwn(jurisdictions,jurisdiction)&&Object.hasOwn(topics,topic)?
    {jurisdiction:jurisdiction as SourceRow['jurisdiction'],topic:topic as SourceRow['topic']}:null;
  const context=question?regulatorySourceRows.filter(r=>r.jurisdiction===question.jurisdiction&&r.topic===question.topic):[];
  return {rows,selected,question,context};
}
export function hardwareReadinessExport(release:Release,route:Route,rowId:string,jurisdiction:string,topic:string,hash=''){
  const {selected,question,context}=hardwareReadiness(release,route,rowId,jurisdiction,topic,hash);
  if(!selected||!question)return null;
  return {
    schema:readinessVersion,release_id:release.releaseId,
    scope:'Indexed accessory observation and separately selected source research context; no product-to-rule or market association.',
    indexed_observation:{id:selected.id,product:selected.cells.product,ref:selected.cells.ref,part:selected.cells.component,
      material:selected.cells.material,source_locator:selected.cells.locator,source_access:selected.cells.source_class,
      evidence_jurisdiction:'VN',grade:null,verified_document_date:null},
    source_register:{version:registerVersion,as_of:registerAsOf},
    research_question:question,regulatory_assessment:'not-assessed',verified_requirement_link:null,
    missing_inputs:[...missingHardwareInputs],
    independent_source_context:context.map(r=>({id:r.id,title:r.title,jurisdiction:r.jurisdiction,topic:r.topic,
      authority:r.authority,coverage:coverage[r.coverage],source_url:r.source,locator:r.locator,scope:r.scope,gap:r.gap,
      reviewed_on:r.reviewedOn,receipt_path:r.receipt,effective_from:r.effectiveFrom,effective_through:r.effectiveThrough})),
  };
}
