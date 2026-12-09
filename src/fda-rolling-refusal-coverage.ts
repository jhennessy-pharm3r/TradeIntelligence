import type {Route} from './model.ts';
import evidence from '../lanes/g-fda-2024-nov2026-rolling-refusals/receipt.json' with {type:'json'};
import totals from '../lanes/g-fda-2024-nov2026-rolling-refusals/independent-sql-proof.json' with {type:'json'};

export const rollingRefusalCoverage={
  rows:totals.uniqueOriginalLines,
  through:totals.through,
  november:totals.novemberOnly,
  earlierNetChange:totals.changeThroughOldCutoff,
  selectedCount:evidence.cohort.selectedFeiCount,
  candidateCount:evidence.cohort.unverifiedCandidateFeiCount,
  existing:evidence.matched[0],
  originalUrl:evidence.archive.url,
} as const;

export function selectRollingRefusalCoverage(route:Route){
  if(route.page!=='trade'||route.record||(route.jurisdiction!==''&&route.jurisdiction!=='US'))return;
  return rollingRefusalCoverage;
}
