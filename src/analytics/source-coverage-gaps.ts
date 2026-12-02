import type {AnalyticalRow} from './analytical-table.ts';

export const sourceCoverageGapIds=['sg-hsa-2026-12-02','hk-mdacs-2026-12-02','kr-mfds-2026-12-02'] as const;
type GapId=typeof sourceCoverageGapIds[number];
type Gap={
  id:GapId; jurisdiction:string; publisher:string; reviewedOn:string; receipt:string; disposition:string;
  recordsAssessed:number|null; admitted:number; recordGrain:string; scope:string; locator:string;
  result:string; rights:string; reopen:string; audit:readonly {label:string;href:string}[];
};
export const sourceCoverageGaps:readonly Gap[]=[
  {
    id:'sg-hsa-2026-12-02',jurisdiction:'Singapore',publisher:'Health Sciences Authority (HSA)',reviewedOn:'2026-12-02',receipt:'7351981522',
    disposition:'Snapshot replayed; no standalone matches admitted',recordsAssessed:20860,admitted:0,recordGrain:'Logical register CSV rows',
    scope:'Replayed one HSA register CSV against the fixed ordinary-equipment identity set.',
    locator:'Listing of Registered Medical Devices – Apr 2026; dataset d_8cfe111e0a5a5cf5b598e78851e58ad4; logical rows 2–20,861; Device Name versus Model Name columns.',
    result:'No exact target name was found in the parent Device Name field. 39 rows had an exact token only in a nested Model Name field; that does not verify a standalone registration. The catalogue was updated on 2026-06-08; 71 rows have printed registration dates after the advertised April endpoint. The latest printed registration date was 2026-05-20, not a verified snapshot end date.',
    rights:'Catalogue identifies Singapore Open Data Licence v1.0. This view is limited to attributed source metadata and aggregate analysis; no source rows reproduced.',
    reopen:'A separately licensed original record identifying a standalone instrument under the exact target identity.',
    audit:[{label:'HSA dataset catalogue',href:'https://data.gov.sg/datasets/d_8cfe111e0a5a5cf5b598e78851e58ad4/view'},
      {label:'Singapore Open Data Licence',href:'https://data.gov.sg/open-data-licence'}],
  },
  {
    id:'hk-mdacs-2026-12-02',jurisdiction:'Hong Kong',publisher:'Medical Device Division (MDD)',reviewedOn:'2026-12-02',receipt:'7353198856',
    disposition:'Held: redistribution rights',recordsAssessed:null,admitted:0,recordGrain:'Device listing result bodies, not evaluated',
    scope:'Reviewed the official listing search landing page and its publication terms; no model-result search was run.',
    locator:'MDACS List of Medical Devices search landing page; MDD Important Notices copyright section.',
    result:'The original search page had an unpopulated result area, not a zero-hit search. Device model coverage was not assessed. The separately published open annual statistics do not contain model registration rows.',
    rights:'Official notice allows attributed noncommercial reproduction and reserves commercial adaptation or redistribution for prior written authorization. The open annual statistics terms do not transfer to individual results.',
    reopen:'A separately licensed original device listing, or documented rights for the applicable original records.',
    audit:[{label:'MDD listing search landing page',href:'https://www.mdd.gov.hk/en/mdacs/search-database/list-md/index.html'},
      {label:'MDD Important Notices',href:'https://www.mdd.gov.hk/en/important-notices/index.html'}],
  },
  {
    id:'kr-mfds-2026-12-02',jurisdiction:'South Korea',publisher:'Ministry of Food and Drug Safety (MFDS)',reviewedOn:'2026-12-02',receipt:'7351593603',
    disposition:'Held: original access and reuse',recordsAssessed:null,admitted:0,recordGrain:'Device record bodies, not evaluated',
    scope:'Reviewed official catalogue entries and public-system terms; no device data API queries were sent.',
    locator:'Public Data Portal entries 15057456, 15073875 and 15138675; integrated-system terms, Article 19.',
    result:'All three catalogue services describe otherwise suitable administrative fields, but each requires a portal-issued key. The eligible monthly file is category-summary grain, not device-record grain. Actual model coverage was not assessed.',
    rights:'Catalogue reuse and anonymous access are separate. The human lookup is not a substitute redistribution licence, and its integrated-system terms reserve commercial or distribution use without express permission.',
    reopen:'An explicitly licensed original device snapshot retrievable without a key, or an authorized original under project rules.',
    audit:[{label:'Device permit catalogue',href:'https://www.data.go.kr/data/15057456/openapi.do'},
      {label:'UDI by product catalogue',href:'https://www.data.go.kr/data/15073875/openapi.do'},
      {label:'UDI/EDI catalogue',href:'https://www.data.go.kr/data/15138675/openapi.do'}],
  },
];
export const sourceCoverageGapLimit='This is a fixed review ledger, not a market registry. It is independent of page search and issuer filters; use this table’s controls to narrow the reviewed cohorts. “Admitted” is a project decision, not a product count or a finding of absence, authorization or current status. Blank or Not reported means the result count was not assessed.';
export function isSourceCoverageGapId(value:string):value is GapId{
  return sourceCoverageGapIds.some(id=>id===value);
}
export function readSelectedCoverageGap(hash:string){
  const matches=new URLSearchParams(hash.split('?',2)[1]).getAll('at-coverage-gap');
  return matches.length===1&&isSourceCoverageGapId(matches[0])?matches[0]:'';
}
export function sourceCoverageGapRows(hrefFor:(id:GapId)=>string):AnalyticalRow[]{
  return sourceCoverageGaps.map(gap=>({
    id:gap.id,
    cells:{jurisdiction:gap.jurisdiction,publisher:gap.publisher,reviewed_on:gap.reviewedOn,
      disposition:gap.disposition,records_assessed:gap.recordsAssessed,admitted:gap.admitted,
      scope:gap.scope,record_grain:gap.recordGrain,locator:gap.locator,rights:gap.rights,reopen:gap.reopen},
    detail:{href:hrefFor(gap.id),label:'Read source coverage review for '+gap.jurisdiction},
  }));
}
