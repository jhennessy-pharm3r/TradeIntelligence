import {HardwareAssessmentReadiness} from './HardwareAssessmentReadiness';
import {AnalyticalTable} from './analytics/AnalyticalTable';
import {materialColumns,materialEvidence,materialFacets,materialTableId} from './material-evidence';
import {insertSource} from './vn-equipment-insert-policy';
import type {Release,Route} from './model';
import {HistoricalReagentProductEvidence} from './HistoricalReagentProductEvidence';

export function MaterialEvidence({release,route}:{release:Release;route:Route}){
  const rows=materialEvidence(release,route);
  if(!rows.length)return <HistoricalReagentProductEvidence route={route}/>;
  return <div data-hardware-material-register>
    <p><a href="#/regulation?country=US">Read the U.S. administrative evidence checklist</a>. General comparison only.
      These Vietnam-indexed hardware descriptions do not establish U.S. applicability, an exact device match, complete composition, or an invoice. No evidence is carried into the checklist.</p>
    <AnalyticalTable id={materialTableId} title="Documented hardware materials"
    rows={rows} columns={materialColumns} facets={materialFacets}
    scope={{cohort:'supporting',grain:'One exact accessory REF × documented material × indexed source page',
      releaseId:release.releaseId,context:{evidenceJurisdiction:'VN',publisher:insertSource.publisher,
        sourceAccess:'official-index',sourceRetrieved:insertSource.retrievedAt,
        originalFingerprint:null,verifiedIssueOrRevisionDate:null,qualifiedRequirementLink:null},
      limit:'A separate view of already published findings, not additional findings. General material names only; exact grades and complete composition are unknown. The official index is not a retrieved original or catalogue edition. No qualified product-specific requirement link; not assessed.'}}/><HardwareAssessmentReadiness release={release} route={route}/></div>;
}
