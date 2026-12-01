import projection from '../lanes/b-h-market/observations.json' with {type:'json'};
export type MarketEvidence =
  {kind:'corporate-history';subject:string;date:string|null;dateMeaning:string} |
  {kind:'sfda-combined-role';report:string;publishedOn:string;alertNumber:number;
    entityAsListed:string;manufacturerAsListed:string;productAsListed:string;
    combinedRole:'Authorized Representative / Importer';affiliation:'unverified'};
export const marketSources=projection.sources;
export const marketClaims=projection.claims;
export const marketClaimIds=new Set(marketClaims.map(c=>c.id));
// Compare exact reviewed shapes and values without depending on JSON key order.
export function sameProjection(expected:unknown,actual:unknown):boolean{
  if(expected===actual)return true;
  if(!expected||!actual||typeof expected!=='object'||typeof actual!=='object'||
    Array.isArray(expected)!==Array.isArray(actual))return false;
  const left=Object.entries(expected), right=Object.keys(actual);
  return left.length===right.length&&left.every(([key,value])=>Object.hasOwn(actual,key)&&sameProjection(value,(actual as Record<string,unknown>)[key]));
}
