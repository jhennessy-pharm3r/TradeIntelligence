export type EvidenceState = 'reported-present' | 'unknown' | 'different-record' | 'conflicting';
export type Status = 'not-assessed' | 'evidence-conflict' | 'evidence-incomplete' | 'reported-complete-for-review' | 'specialist-only';
type Source = Readonly<{
  id:string; title:string; url:string; publisher:string; sourceType:string; snapshotDate:string|null;
  displayedVintage:string|null; capturedOn:string; captureSha256:string; captureBytes:number; displayRights:string;
}>;
export type Citation = Readonly<{sourceId:string; locator:string; summary:string}>;
type Check = Readonly<{id:string; label:string; boundary:string; citations:readonly Citation[]}>;
type Topic = Readonly<{
  id:string; authority:string; label:string; dateKind:string; asOf:string; effectiveInterval:null; scope:string; checks:readonly Check[];
}>;
export const dataset: Readonly<{
  schemaVersion:string; sources:readonly Source[]; topics:readonly Topic[];
  referrals: readonly Readonly<{id:string; label:string; sourceId:string; locator:string; status:'specialist-only'; effectiveInterval:null}>[];
}>;
export function screenAdministrative(input:unknown): {
  status:Status; topicId:string|null; missing:string[]; outside:string[]; checks:{id:string; state:EvidenceState}[];
};
