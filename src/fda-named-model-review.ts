import review from '../lanes/d-e-fda-model-compatibility/runtime.json' with {type:'json'};
import {decisionClaim,decisionRows,decisionSource} from './decision-policy.ts';
import type {Claim,Source} from './model.ts';

export type NamedModelReview = typeof review;
const anchorRow=decisionRows.find(r=>r.kNumber==='K212183');
const anchor=anchorRow&&decisionClaim(anchorRow);
const [reviewEntry,analyzerEntry]=review.decisionEntries;
const exactlyTwoEntries=review.analyzerDecision==='K212183'&&review.reviewDecision==='K260214'&&
  review.page===1&&review.item==='II, item 3'&&review.decisionEntries.length===2&&
  reviewEntry?.decision===review.reviewDecision&&analyzerEntry?.decision===review.analyzerDecision&&
  analyzerEntry?.asFiledNames.length===2&&analyzerEntry.asFiledNames[0]===review.namedAnalyzer&&
  analyzerEntry.asFiledNames[1]===review.notNamedAnalyzer&&
  anchorRow?.decisionDate===analyzerEntry?.date&&anchorRow?.deviceName===analyzerEntry.asFiledNames.join(', ');

export function modelReviewForDecision(claim:Claim,source:Source):NamedModelReview|undefined{
  const row=claim.decisionScope;
  if(!anchor||!exactlyTwoEntries||!row||row.kNumber!==anchor.originalId||claim.originalId!==anchor.originalId||
     claim.id!==anchor.id||claim.topic!==anchor.topic||claim.jurisdiction!==anchor.jurisdiction||
     claim.date!==anchor.date||claim.grain!==anchor.grain||claim.locator!==anchor.locator||
     claim.title!==anchor.title||claim.sourceId!==anchor.sourceId||source.id!==claim.sourceId||
     source.sha256!==decisionSource.sha256||source.url!==decisionSource.url||
     source.publisher!==decisionSource.publisher||source.accessMethod!==decisionSource.accessMethod||
     source.rights!==decisionSource.rights||source.retrievedAt!==decisionSource.retrievedAt)return;
  if(row.deviceName!==anchor.decisionScope.deviceName||row.recordNumber!==anchor.decisionScope.recordNumber||
     row.decisionDate!==anchor.decisionScope.decisionDate||row.applicant!==anchor.decisionScope.applicant||
     row.decisionCode!==anchor.decisionScope.decisionCode||row.productCode!==anchor.decisionScope.productCode||
     row.submissionType!==anchor.decisionScope.submissionType)return;
  return review;
}
