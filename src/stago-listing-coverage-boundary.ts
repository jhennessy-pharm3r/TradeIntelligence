import directory from './stago-listing-directory.runtime.json' with {type:'json'};
import projection from './stago-listing-coverage-boundary.runtime.json' with {type:'json'};
import {directoryFilingName} from './stago-listing-directory-bridge.ts';

// The small projection and its receipt byte hash are reconciled against the exact source-only receipt in tests.
type AuditWitness={
  checkedOn:string;upstreamCommit:string;sourceExportDate:string;reviewedCombinationKeys:number;
  exactCombinationKeys:number;labelDifferences:number;rawExpandedOccurrences:number;distinctListingOccurrences:number;
};
const verifiedLinks=directory.rows.reduce((count,row)=>count+(directoryFilingName(row.id)?1:0),0);

export function listingCoverageBoundaryFor(releaseId:string,releaseSha256:string,audit:AuditWitness){
  const exact=projection.ordinaryProofKeys+projection.literalParityOnlyKeys;
  if(releaseId!==projection.releaseId||releaseSha256!==projection.releaseSha256||
     audit.checkedOn!==projection.checkedOn||
     audit.upstreamCommit!==projection.upstreamCommit||directory.upstream.commit!==projection.upstreamCommit||
     audit.sourceExportDate!==projection.packagedOn||directory.upstream.sourceDate!==projection.packagedOn||
     audit.reviewedCombinationKeys!==exact+projection.upstreamTextHeldKeys||
     audit.reviewedCombinationKeys!==directory.counts.distinctCombinations||
     audit.exactCombinationKeys!==exact||audit.labelDifferences!==projection.upstreamTextHeldKeys||
     audit.distinctListingOccurrences!==directory.counts.expandedObservations||
     audit.rawExpandedOccurrences-audit.distinctListingOccurrences!==projection.repeatedParityOnlyOccurrences||
     verifiedLinks!==projection.ordinaryProofKeys)return;
  return projection;
}
