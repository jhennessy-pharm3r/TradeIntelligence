import {csvCell} from '../evidence-export.ts';
import {filterReagentEvidence,reagentRows,reagentEvidenceVersion,type ReagentFilter} from './fda-reagent-evidence.ts';
import {filterExposureSources,regulatoryFamilies,sourceFamilies} from '../regulatory-exposure-overview.ts';
import {regulatorySourceRows} from '../regulatory-source-register-data.ts';
import {jurisdictions,registerVersion,registerAsOf,sourceReceiptUrl,registerLimit} from '../regulatory-source-register.ts';

export const historicalInvestigationVersion='historical-reagent-investigation-v1';

// Both inputs are independent public selections, not a material-to-rule join.
// Restrict the evidence ID to the existing filtered historical cohort.
export function historicalReagentInvestigation(filter:ReagentFilter,evidenceId:string,jurisdiction:string,family:string){
  if(!Object.hasOwn(jurisdictions,jurisdiction)||!regulatoryFamilies.some(([key])=>key===family))return null;
  const evidence=filterReagentEvidence(reagentRows,filter).find(row=>row.id===evidenceId);
  if(!evidence)return null;
  const sources=filterExposureSources(regulatorySourceRows,jurisdiction,family,'',false);
  return {
    schema:historicalInvestigationVersion,
    evidence_version:reagentEvidenceVersion,
    source_register:{version:registerVersion,as_of:registerAsOf},
    historical_evidence:evidence,
    selected_research_context:{source_jurisdiction:jurisdiction,regulatory_family:family,selection_basis:'analyst-selected independently of historical evidence'},
    source_context_count:sources.length,
    source_context_status:sources.length?'selected-reference-context':'no-reviewed-source-slice-in-selected-context',
    source_context:sources.map(r=>({...r,families:sourceFamilies(r),receipt_url:sourceReceiptUrl(r.receipt)})),
    regulatory_assessment:'not-assessed',
    applicability_inputs_missing:[
      'Current exact marketed variant and original SDS/IFU or equivalent component evidence',
      'Exact substance identity, composition, grade and origin where relevant',
      'Documented intended use, activity, destination and assessment date',
      'Verified legal provision, conditions, exceptions and effective interval'
    ],
    limit:'Historical component, analyte and test-sample roles remain separate. The selected regulatory context is not evidence of a relationship, current formulation, destination, requirement, permit or compliance. '+registerLimit
  };
}

/** One row per independently selected public source slice, or one explicitly
 * gap-only row if none exist. Evidence and source context use separate columns.
 * Recompute the same validated selection as JSON; never export free-text input. */
export function historicalInvestigationCsv(filter:ReagentFilter,evidenceId:string,jurisdiction:string,family:string){
  const result=historicalReagentInvestigation(filter,evidenceId,jurisdiction,family);
  if(!result)return null;
  const e=result.historical_evidence;
  const header=['schema','evidence_version','register_version','register_as_of','row_grain',
    'evidence_id','historical_product_family','historical_material_id','historical_material_name','historical_association_role',
    'historical_biological_origin','historical_exact_ref','historical_udi_di','historical_cas','historical_unii',
    'historical_decision_id','historical_decision_date','historical_source_locator','historical_source_url','historical_source_sha256',
    'historical_acquisition_run','historical_evidence_limit','research_source_jurisdiction','research_regulatory_family','selection_basis',
    'source_context_count','source_context_status','regulatory_assessment','missing_applicability_inputs','investigation_limit',
    'context_source_id','context_title','context_authority','context_jurisdiction','context_topic','context_families','context_coverage',
    'context_scope','context_gap','context_next','context_rights','context_effective_from','context_effective_through','context_source_url','context_receipt_url'];
  const prefix=[result.schema,result.evidence_version,result.source_register.version,result.source_register.as_of];
  const evidence=[e.id,e.product_family,e.material_id,e.material_name,e.association_role,e.biological_origin,e.exact_ref,e.udi_di,e.cas,e.unii,
    e.decision_id,e.decision_date,e.source_locator,e.source_url,e.source_sha256,e.source_acquisition_run,e.limit,
    result.selected_research_context.source_jurisdiction,result.selected_research_context.regulatory_family,result.selected_research_context.selection_basis,
    String(result.source_context_count),result.source_context_status,result.regulatory_assessment,
    result.applicability_inputs_missing.join('; '),result.limit];
  const rows=result.source_context.length?result.source_context.map(r=>[
    ...prefix,'one independent public reference-source slice',...evidence,
    r.id,r.title,r.authority,r.jurisdiction,r.topic,r.families.join('; '),r.coverage,r.scope,r.gap,r.next,r.rights,
    r.effectiveFrom,r.effectiveThrough,r.source,r.receipt_url
  ]):[[...prefix,'coverage gap only; no source record',...evidence,...Array<null>(15).fill(null)]];
  return '\ufeff'+[header,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
