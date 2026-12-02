import evidence from '../lanes/d-e-i-k212183-letter-reader/runtime.json' with {type:'json'};
import {decisionClaim,decisionRows,decisionSource} from './decision-policy.ts';
import type {Claim,Route,Source} from './model.ts';

export type DecisionLetter = typeof evidence;
const expectedRow=decisionRows.find(r=>r.kNumber==='K212183');
const expected=expectedRow&&decisionClaim(expectedRow);

export function decisionLetterFor(route:Route,claim:Claim,source:Source):DecisionLetter|undefined{
  const row=claim.decisionScope;
  if(!expectedRow||!expected||!row||route.page!=='products'||route.record!==expected.id||
     (route.jurisdiction!==''&&route.jurisdiction!=='US'))return;
  const q=route.q.trim().toLowerCase();
  if(q&&![claim.title,claim.finding,claim.originalId,claim.grain,row.productCode,row.applicant]
      .some(v=>v.toLowerCase().includes(q)))return;
  if(claim.id!==expected.id||claim.originalId!==expected.originalId||claim.topic!==expected.topic||
     claim.title!==expected.title||claim.grain!==expected.grain||claim.date!==expected.date||
     claim.status!==expected.status||claim.jurisdiction!==expected.jurisdiction||
     claim.locator!==expected.locator||claim.sourceId!==expected.sourceId)return;
  if(source.id!==expected.sourceId||source.sha256!==decisionSource.sha256||
     source.url!==decisionSource.url||source.publisher!==decisionSource.publisher||
     source.retrievedAt!==decisionSource.retrievedAt||source.rights!==decisionSource.rights||
     source.accessMethod!==decisionSource.accessMethod)return;
  if(row.kNumber!==expectedRow.kNumber||row.recordNumber!==expectedRow.recordNumber||
     row.deviceName!==expectedRow.deviceName||row.decisionDate!==expectedRow.decisionDate||
     row.applicant!==expectedRow.applicant||row.decisionCode!==expectedRow.decisionCode||
     row.productCode!==expectedRow.productCode||row.submissionType!==expectedRow.submissionType)return;
  if(evidence.reference!==row.kNumber||evidence.pdfPage!==1||
     evidence.letterDate!==row.decisionDate||evidence.decisionDate!==row.decisionDate||
     evidence.deviceNamesAsPrinted!==row.deviceName||evidence.existingArchiveLogicalRecord!==row.recordNumber||
     evidence.decisionCode!==row.decisionCode||evidence.productCode!==row.productCode||
     evidence.publisher!=='U.S. Food and Drug Administration')return;
  return evidence;
}
