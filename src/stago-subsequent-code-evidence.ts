import source from './stago-subsequent-code-evidence.runtime.json' with {type:'json'};

export type SubsequentCodeLinkEvidence={
  application:string;reportedCode:string;primaryCode:string;decisionDate:string;
  sourceUrl:string;sourceSha256:string;observedOn:string;sourceLine:number;summary:string;locator:string;
};
type ListingKey={id:string;fei:string;code:string;application:string|null};
const byListing=new Map(source.rows.flatMap(row=>row.references.map(ref=>[ref.id,{row,ref}] as const)));

/** Accept only the exact reviewed listing, original decision and expressly
 * declared subsequent code. A shared name or code alone never admits a link. */
export function subsequentCodeEvidence(listing:ListingKey,primaryCode:string|undefined,decisionDate:string|null|undefined):SubsequentCodeLinkEvidence|null{
  const hit=byListing.get(listing.id);
  if(!hit)return null;
  const {row,ref}=hit;
  if(listing.application!==row.application||listing.fei!==ref.fei||listing.code!==ref.code||
    primaryCode!==row.primaryCode||decisionDate!==row.decisionDate||listing.code===row.primaryCode||
    !row.subsequentCodes.includes(listing.code))return null;
  return {application:row.application,reportedCode:listing.code,primaryCode:row.primaryCode,decisionDate:row.decisionDate,
    sourceUrl:row.sourceUrl,sourceSha256:row.sourceSha256,observedOn:row.observedOn,sourceLine:row.sourceLine,
    summary:'FDA lists '+listing.code+' as an additional product code for '+row.application+
      ' (primary code '+row.primaryCode+', decision '+row.decisionDate+'). This listing reports '+listing.code+' and the same application number.',
    locator:'FDA 510(k) detail · Subsequent Product Code field · checked '+row.observedOn};
}
