import type {Claim,Topic} from './model.ts';

/** Stable metric IDs describe the counted grain, not the page/card using it.
 * This first registry covers the canonical public-claim projection only.
 * Supporting observations, candidate identities and business entities do not
 * become canonical findings by joining them to these keys. */
export const claimMetricDefinitions={
  'published-findings':{owner:'evidence',grain:'published claim',key:'claim.id',operator:'distinct',unit:'findings',tier:'canonical-public',filter:'canonical evidence search and jurisdiction',dateRole:'record date',unknown:'zero only within the published projection',additive:'only disjoint claim keys'},
  'contributing-sources':{owner:'evidence',grain:'contributing source record',key:'claim.sourceId',operator:'distinct',unit:'sources',tier:'canonical-public',filter:'canonical evidence search and jurisdiction',dateRole:'source retrieval and record date',unknown:'zero only within the published projection',additive:'nonadditive across overlapping claims'},
  'published-refusal-lines':{owner:'trade',grain:'published FDA refusal line claim',key:'claim.id',operator:'distinct',unit:'refusal lines',tier:'canonical-public',filter:'canonical evidence search and jurisdiction',dateRole:'FDA refusal date',unknown:'zero published does not establish no refusals',additive:'only disjoint refusal claim keys'},
  'catalogue-ref-strings':{owner:'products',grain:'exact catalogue REF string',key:'claim.relatedKey',operator:'distinct',unit:'REF strings',tier:'canonical-public',filter:'canonical evidence search and jurisdiction',dateRole:'catalogue edition',unknown:'no REF evidence does not establish absence of products',additive:'nonadditive across editions and sources'},
  'qualifying-external-roles':{owner:'partners',grain:'qualifying published external role claim',key:'claim.id',operator:'distinct',unit:'role observations',tier:'canonical-public',filter:'canonical evidence search and jurisdiction',dateRole:'documented role date',unknown:'zero qualifying records is not zero external companies',additive:'only disjoint role claim keys'},
} as const;
export type ClaimMetricId=keyof typeof claimMetricDefinitions;
type KeySelector=(c:Claim)=>string|null;
const keyOf:Record<ClaimMetricId,KeySelector>={
  'published-findings':c=>c.id,
  'contributing-sources':c=>c.sourceId,
  'published-refusal-lines':c=>c.grain==='FDA refusal line'?c.id:null,
  'catalogue-ref-strings':c=>c.topic==='products'&&!!c.catalogueScope&&!!c.relatedKey?c.relatedKey:null,
  'qualifying-external-roles':c=>c.topic==='partners'&&c.roleProfile?.affiliation==='external-verified'?c.id:null,
};
export function selectClaimMetric(id:ClaimMetricId,rows:readonly Claim[],topic?:Topic){
  const keys=new Set<string>(),claimIds=new Set<string>();
  for(const row of rows){
    if(topic&&row.topic!==topic)continue;
    const k=keyOf[id](row);
    if(k!==null){keys.add(k);claimIds.add(row.id);}
  }
  return {id,definition:claimMetricDefinitions[id],value:keys.size,keys:[...keys].sort(),claimIds:[...claimIds].sort()};
}
export function canonicalEvidenceCounts(rows:readonly Claim[]){
  return {claims:selectClaimMetric('published-findings',rows).value,
    sources:selectClaimMetric('contributing-sources',rows).value,
    refusalLines:selectClaimMetric('published-refusal-lines',rows).value};
}
