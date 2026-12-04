import type {readDirectoryFilingTarget} from './stago-listing-directory-bridge.ts';

type FilingTarget=NonNullable<ReturnType<typeof readDirectoryFilingTarget>>;

// Minimal projection of #412's positive dispositions only. Exact directory,
// listing and name identifiers are already public in this bounded reader.
// The pinned proof, locator and canonical-date parity are checked offline.
const links=[
  ["registration-index-0010","882060","4706602","K130090","2013-02-12"],
  ["registration-index-0011","882059","4706601","K093167","2009-12-22"],
  ["registration-index-0015","882053","4706588","K151867","2015-08-07"],
  ["registration-index-0020","882057","4706595","K082248","2008-12-12"],
  ["registration-index-0022","882058","4706596","K093001","2009-12-18"],
  ["registration-index-0023","882056","4706594","K082675","2008-10-10"],
  ["registration-index-0249","722097","3033574","K130090","2013-02-12"],
  ["registration-index-0250","722097","3033575","K130090","2013-02-12"],
  ["registration-index-0251","847001","4428687","K212183","2023-06-07"],
  ["registration-index-0253","722093","3033550","K093001","2009-12-18"],
  ["registration-index-0254","722082","3033528","K151867","2015-08-07"],
  ["registration-index-0255","722091","3033538","K082675","2008-10-10"],
  ["registration-index-0257","722093","3033549","K093001","2009-12-18"],
  ["registration-index-0258","722091","3033541","K082675","2008-10-10"],
  ["registration-index-0260","847001","4428686","K212183","2023-06-07"],
  ["registration-index-0262","721892","3032807","K082248","2008-12-12"],
  ["registration-index-0272","722093","3033547","K093001","2009-12-18"],
  ["registration-index-0273","722091","3033540","K082675","2008-10-10"],
  ["registration-index-0274","722093","3033548","K093001","2009-12-18"],
  ["registration-index-0275","722091","3033539","K082675","2008-10-10"],
] as const;
const vintage='2026-11-30';

export function filedApplicationReference(target:FilingTarget,filingPackagedOn:string){
  if(filingPackagedOn!==vintage||target.row.productCode!=='JPA')return;
  const matches=links.filter(([directoryId,listingId,proprietaryId])=>
    directoryId===target.directoryId&&listingId===target.row.id&&proprietaryId===target.label.id);
  if(matches.length!==1)return;
  const [,,,application,decisionDate]=matches[0];
  const claimId='fda-decision-jpa-'+application.toLowerCase();
  return {application,decisionDate,claimId,hash:'#/products?country=US&record='+claimId};
}

// A hash-only URL would inherit an outer query string when copied or opened
// in another tab. Use the clean absolute path only if that query exists.
export function filedApplicationHref(hash:string,current:Pick<Location,'origin'|'pathname'|'search'>){
  return current.search?current.origin+current.pathname+hash:hash;
}
