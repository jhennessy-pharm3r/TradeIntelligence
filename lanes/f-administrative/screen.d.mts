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
type Fingerprint = Readonly<{byteCount:number; sha256:string; file:string}>;
type EditorialObservation = Fingerprint & Readonly<{observedOn:string; auditUrl:string; originalUrl:string}>;
type AnnualEdition = Fingerprint & Readonly<{editionDate:string; publisher:string; locator:string; url:string}>;
type Issuance = Fingerprint & Readonly<{publisher:string; publishedOn:string; statedEffectiveOn:string; dateLocator:string; url:string}>;
type IssuanceSection = Readonly<{sectionLocator:string}>;
type EffectiveBounds = Readonly<{effectiveFrom:null; effectiveThrough:null}>;
export type DateVersion = Readonly<{date:string; capturedOn:string}> & EffectiveBounds & (
  Readonly<{kind:'editorial-observation'; observation:EditorialObservation; annualEdition?:AnnualEdition; sourceId:string}>
  | Readonly<{kind:'agency-capture'}>);
export const datedReference: Readonly<{
  schemaVersion:string; capturedOn:string; fdaOriginalIssuance:Issuance & Readonly<{sections:Readonly<Record<string,IssuanceSection>>}>; records:readonly (EffectiveBounds & Readonly<{
    topicId:string; sourceId:string; annualEdition:AnnualEdition; observations:readonly EditorialObservation[];
  }>)[];
}>;
export function administrativeOriginalIssuance(topicId:unknown):(Issuance & IssuanceSection)|undefined;
export function administrativeDateCoverage(topicId:unknown):readonly DateVersion[];
export const dataset: Readonly<{
  schemaVersion:string; sources:readonly Source[]; topics:readonly Topic[];
  referrals: readonly Readonly<{id:string; label:string; sourceId:string; locator:string; status:'specialist-only'; effectiveInterval:null}>[];
}>;
export function screenAdministrative(input:unknown): {
  status:Status; topicId:string|null; missing:string[]; outside:string[]; checks:{id:string; state:EvidenceState}[]; version:DateVersion|null;
};
