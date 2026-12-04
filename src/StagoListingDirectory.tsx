import {useLayoutEffect,useRef} from 'react';
import {AnalyticalTable,type AnalyticalColumn} from './analytics/AnalyticalTable';
import type {Release,Route} from './model';
import data from './stago-listing-directory.runtime.json' with {type:'json'};
import {recoveredApplicationForListing,recoveredApplicationHref} from './stago-application-gap';
import {selectListingDirectory} from './stago-listing-directory';
import {listingCoverageBoundaryFor} from './stago-listing-coverage-boundary';
import {consumeDirectoryReturnFocus,subscribeDirectoryReturnFocus} from './stago-listing-directory-bridge';

declare const __RELEASE_CONTENT_SHA256__: string;
const cols:AnalyticalColumn[]=[{key:'label',label:'Proprietary name as filed',primary:true},{key:'establishment',label:'Registration establishment'},{key:'fei',label:'Reported FEI'},{key:'country',label:'Filed facility country'},{key:'code',label:'FDA product code'},{key:'application',label:'Reported application'},{key:'registration',label:'Registration number',defaultVisible:false},{key:'created',label:'Source creation dates',defaultVisible:false},{key:'roles',label:'Reported registration roles',defaultVisible:false},{key:'source_rows',label:'Pinned listing source row ordinals',defaultVisible:false},{key:'index_row',label:'Pinned product-index row ordinal',defaultVisible:false},{key:'occurrences',label:'Expanded observations',defaultVisible:false}];
// Small, fixed-vintage disclosure only. Keep the per-record audit out of the application bundle.
const originalAudit={
 checkedOn:'2026-12-03',
 upstreamCommit:'ea81fd570c6f4cadd8531dc827f17dcda5f76f5b',
 sourceExportDate:'2026-11-30',
 reviewedCombinationKeys:386,
 originalZipCount:5,
 exactCombinationKeys:384,
 labelDifferences:2,
 rawExpandedOccurrences:465,
 distinctListingOccurrences:457,
 href:'https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/14191df63dfd57b767737b8765c679719894fbe5/lanes/d-fda-listing-parity/receipt.json',
} as const;
const facets=[{key:'fei',label:'Reported establishment FEI'},{key:'country',label:'Filed facility country'},{key:'code',label:'FDA code'}];
export function StagoListingDirectory({release,route}:{release:Release;route:Route}){
 const panel=useRef<HTMLElement>(null);
 useLayoutEffect(()=>{
  const focus=()=>{
   if(!panel.current)return;
   const directoryId=consumeDirectoryReturnFocus();
   if(!directoryId)return;
   const matches=panel.current.querySelectorAll<HTMLAnchorElement>('a[data-finding-opener="listing-directory:'+directoryId+'"]');
   if(matches.length===1)matches[0].focus();
  };
  // The verified hash signal may arrive before or after this view mounts.
  focus();
  return subscribeDirectoryReturnFocus(focus);
 },[route]);
 const rows=selectListingDirectory(route);if(!rows)return null;const c=data.counts;
 const recovered=[...new Map(rows.flatMap(row=>{const r=recoveredApplicationForListing(row.id);return r?[[r.application,r] as const]:[]})).values()];
 const sameAuditedCohort=data.upstream.commit===originalAudit.upstreamCommit
  && data.upstream.sourceDate===originalAudit.sourceExportDate
  && c.distinctCombinations===originalAudit.reviewedCombinationKeys;
 const coverage=sameAuditedCohort?listingCoverageBoundaryFor(release.releaseId,__RELEASE_CONTENT_SHA256__,originalAudit):undefined;
 return <section ref={panel} className="ledger" aria-labelledby="stago-registration-directory-title"><p className="kicker">REVIEWED UPSTREAM · FDA EXPORT</p><h2 id="stago-registration-directory-title">FDA registration and listing directory</h2>
 <p>Find reported device labels by facility FEI, FDA product code or application. The pinned source export contains <strong>{c.listingSourceRows} listing rows</strong>, {c.expandedObservations} exploded name/code observations and <strong>{c.distinctCombinations} distinct reported combinations</strong> across {c.reportedFeis} FEIs. Those fixed source counts are not summed or interpreted as unique products.</p>
 <p>FDA is the evidence jurisdiction; the filed facility country is a separate table filter. A name with verified filing evidence opens the exact archived FDA name record. Other linked names still open the independently checked facility address only. Neither link establishes a commercial product-to-site relationship, present authorization, manufacturing, import, material or ownership facts.</p>
 <AnalyticalTable id="stago-registration-directory" title="Reviewed upstream registration combinations" rows={rows} columns={cols} facets={facets} scope={{cohort:'supporting',grain:'One distinct FEI, exact proprietary name, FDA code and reported application combination',releaseId:release.releaseId,context:{evidenceTier:'reviewed-upstream',sourceCommit:data.upstream.commit,sourceExportDate:data.upstream.sourceDate,evidenceJurisdiction:'US'},limit:data.scope}}/>
 {recovered.length>0&&<details><summary>Referenced FDA decisions ({recovered.length} in page search scope)</summary>
 <p>Exact application and primary-code references from the reviewed listing combinations within the Products page search, before table-only filters. These do not establish product identity or current ownership.</p>
 <ul>{recovered.map(r=><li key={r.application}><a href={recoveredApplicationHref(r.application)}>{r.application} — {r.deviceName}</a></li>)}</ul></details>}
 <details><summary>Source vintage and reconciliation</summary><p>FDA export date <time dateTime={data.upstream.sourceDate}>{data.upstream.sourceDate}</time>. The pinned upstream export and product index share an identical set of {c.distinctCombinations} combinations; individual upstream row ordinals and index ordinals are retained in the table. Source creation dates are fields as reported, not approval dates. The independent facility-address check is separate from the listing cross-check.</p>
 {sameAuditedCohort&&<><p><strong>Original FDA archive cross-check:</strong> in the audit on <time dateTime={originalAudit.checkedOn}>{originalAudit.checkedOn}</time>, {originalAudit.originalZipCount} FDA archives reproduced <strong>{originalAudit.exactCombinationKeys} of {originalAudit.reviewedCombinationKeys} exact combination keys</strong> in the full cohort (FEI, name, FDA code and reported application). {!coverage&&<>For {originalAudit.labelDifferences} combinations, the original FDA name text differed. Those links were not confirmed. </>}The published directory remains the reviewed-upstream view; this comparison does not verify individual product identities, source dates or reported roles.</p>
 {coverage&&<>
   <ul aria-label="Full-directory coverage at this source vintage">
     <li><strong>{coverage.ordinaryProofKeys}</strong> combinations have a verified archived FDA filing link in the directory.</li>
     <li><strong>{coverage.literalParityOnlyKeys}</strong> more reproduce the filed text exactly but are outside that filing proof.</li>
     <li><strong>{coverage.upstreamTextHeldKeys}</strong> directory labels differ from the original FDA text and remain unconfirmed.</li>
   </ul>
   <p>The original archives also contain {coverage.originalTextHeldKeys} separately held keys. These are not confirmed matches to the held directory labels and are not additional directory rows.</p>
 </>}
 <p>The originals contained {originalAudit.rawExpandedOccurrences} expanded observations. Retaining repeated source name rows as evidence but counting each listing ID and exact combination once gives {originalAudit.distinctListingOccurrences}. {coverage&&<>All {coverage.repeatedParityOnlyOccurrences} repeats came from {coverage.repeatedParityOnlyKeys} of the exact-text-only combinations. </>}These audit totals describe the full source cohort, not the filtered directory rows. <a href={originalAudit.href} target="_blank" rel="noreferrer">Original FDA archive audit receipt (new tab)</a>.</p>
 {coverage&&<p><small>Coverage partition receipt SHA-256: <code style={{overflowWrap:'anywhere'}}>{coverage.receiptSha256}</code></small></p>}</>}
 <ul>{data.upstream.sources.map(s=><li key={s.path}><a href={s.url} target="_blank" rel="noreferrer">{s.path.endsWith('/registrationlisting.json')?'Pinned registration and listing export':s.path.endsWith('/product_index.json')?'Pinned product index':'Pinned upstream source'} (new tab)</a></li>)}</ul></details></section>;
}
