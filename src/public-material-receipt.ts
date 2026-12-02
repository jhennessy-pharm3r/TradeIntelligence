// Validate the JSON boundary separately from the workspace's exact source policy.
import type {PublicMaterialExample,PublicMaterialSource} from './material-assessment/material-assessment.ts';
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const string=(x:unknown):x is string=>typeof x==='string';
const textKeys=(x:Record<string,unknown>,fields:string[])=>fields.every(key=>string(x[key]));
const example=(x:unknown):x is PublicMaterialExample=>record(x)&&
  textKeys(x,['materialId','canonicalName','packagingFamily','sourceId','sourceUpdatedDate','limit'])&&
  (x.abbreviation===null||string(x.abbreviation))&&
  (x.materialClass==='paperboard'||x.materialClass==='polymer'||x.materialClass==='glass'||x.materialClass==='metal')&&
  x.associationKind==='generic-published-example'&&x.evidenceStatus==='documented-reference'&&
  x.exactProductAssociation===null&&x.regulatoryAssessment==='not-assessed'&&
  record(x.locator)&&textKeys(x.locator,['section','anchor']);
const source=(x:unknown):x is PublicMaterialSource=>record(x)&&
  textKeys(x,['sourceId','title','publisher','publisherJurisdiction','url','sourceUpdatedDate','dateBasis'])&&
  record(x.access)&&textKeys(x.access,['kind','sha256'])&&typeof x.access.matchingBytes==='boolean'&&
  record(x.reuse)&&textKeys(x.reuse,['title','url','basis','attribution','separateLicenceOriginal']);
export function publicMaterialInputs(receipt:unknown):{examples:readonly PublicMaterialExample[];source?:PublicMaterialSource}{
  // A malformed row invalidates this whole typed receipt. Do not drop a contradictory
  // row and accidentally make its otherwise duplicate ID look independently confirmed.
  if(!record(receipt)||receipt.schema!=='ordinary-packaging-material-examples.v1'||!Array.isArray(receipt.examples)||receipt.examples.length>10||
     !receipt.examples.every(example)||!source(receipt.source))return {examples:[]};
  return {examples:receipt.examples,source:receipt.source};
}
