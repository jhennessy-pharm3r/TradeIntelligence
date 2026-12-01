import receipt from '../lanes/d-e-decisions/decision-receipt.json' with {type:'json'};

export type DecisionScope = (typeof receipt.rows)[number];
export const decisionSource = receipt.source;
export const decisionRows = receipt.rows;
export const decisionPrefix = 'fda-decision-jpa-';
export const decisionGrain = 'FDA 510(k) decision';
export const decisionLabels:Readonly<Record<string,string>> = {SESE:'Substantially Equivalent (SESE)'};
export const decisionRecordUrl=(kNumber:string)=>'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID='+kNumber;
export function decisionClaim(row:DecisionScope){
  if(!Object.hasOwn(decisionLabels,row.decisionCode))throw Error('Unsupported exact FDA decision: '+row.kNumber);
  return {
    id:decisionPrefix+row.kNumber.toLowerCase(),title:row.deviceName,topic:'products',jurisdiction:'US',date:row.decisionDate,
    status:'documented',grain:decisionGrain,
    finding:'FDA records '+decisionLabels[row.decisionCode]+' for the named device in '+row.kNumber+'.',
    limit:'This is the dated FDA decision for the named device only. It is not premarket approval (PMA) or evidence of current status, an exact commercial REF or UDI, formulation, manufacturing site, or shipment.',
    sourceId:decisionSource.id,locator:receipt.archive.member+', record '+row.recordNumber+' (header included), '+row.kNumber,
    originalId:row.kNumber,relatedKey:'',facilityClaimId:'',decisionScope:row,
  } as const;
}
