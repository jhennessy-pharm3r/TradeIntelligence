import metadata from '../lanes/e-i-fda-instrument-docs/runtime.json' with {type:'json'};
import {decisionClaim,decisionRows,decisionSource} from './decision-policy.ts';
import type {Claim,Route,Source} from './model.ts';

export type InstrumentDocument = (typeof metadata.documents)[number];
export const instrumentDocumentProvenance = {publisher:metadata.publisher,reviewedOn:metadata.reviewedOn};
export const instrumentDocumentNames:Readonly<Record<string,string>> = {
  'decision-summary':'FDA instrument decision summary',
  'ode-review-memorandum':'FDA ODE review memorandum',
  'oir-decision-memorandum':'FDA OIR decision memorandum',
};

export function instrumentDocumentFor(route:Route,claim:Claim,source:Source):InstrumentDocument|undefined{
  const row=claim.decisionScope;
  if(!row||route.page!=='products'||(route.jurisdiction!==''&&route.jurisdiction!=='US')||route.record!==claim.id)return;
  const exact=decisionRows.find(item=>item.kNumber===row.kNumber);
  if(!exact||Object.keys(exact).some(key=>exact[key as keyof typeof exact]!==row[key as keyof typeof row]))return;
  const expected=decisionClaim(exact);
  if(claim.id!==expected.id||claim.originalId!==row.kNumber||claim.topic!==expected.topic||
     claim.status!==expected.status||claim.locator!==expected.locator||claim.title!==expected.title||
     claim.date!==expected.date||claim.jurisdiction!==expected.jurisdiction||claim.sourceId!==expected.sourceId)return;
  const q=route.q.trim().toLowerCase();
  if(q&&![claim.title,claim.finding,claim.originalId,claim.grain,row.productCode,row.applicant]
      .some(value=>value.toLowerCase().includes(q)))return;
  if(source.id!==decisionSource.id||source.sha256!==metadata.archiveSha256||source.sha256!==decisionSource.sha256||
     source.url!==decisionSource.url||source.publisher!==decisionSource.publisher||
     source.rights!==decisionSource.rights||source.accessMethod!==decisionSource.accessMethod)return;
  const document=metadata.documents.find(item=>item.reference===row.kNumber);
  if(!document||document.record!==row.recordNumber||document.decisionDate!==row.decisionDate||
     !Object.hasOwn(instrumentDocumentNames,document.type)||
     !/^[0-9a-f]{64}$/.test(document.pdfSha256)||document.pdfBytes<1||document.pdfPages<1)return;
  return document;
}
