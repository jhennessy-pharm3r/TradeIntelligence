import type {Candidate} from './organization-candidate-roster';
import checked from './tcoag-us-historical-fei.runtime.json' with {type:'json'};

export type ReviewedHistoricalFdaFirm=typeof checked;

export function historicalFdaFirmEvidenceFor(candidate?:Candidate){
  if(candidate?.candidateId!==checked.candidateId||
     candidate.basis!=='historical_recall_lead_not_replayed'||
     candidate.inventoryEvidenceClass!=='historical_fda_recall'||
     candidate.disposition!=='held_or_unavailable'||
     !/^\d{10}$/.test(checked.fei)||!/^\d+$/.test(checked.cdrhRecordId)||
     !(checked.firmInitiatedOn<=checked.fdaPostedOn&&checked.fdaPostedOn<=checked.apiVintage))return;
  return checked;
}
