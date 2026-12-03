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
