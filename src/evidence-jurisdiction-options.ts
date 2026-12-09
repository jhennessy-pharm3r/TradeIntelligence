import type {Route} from './model.ts';
import {qLabsSourceJurisdictions} from './qlabs-market-source-scope.ts';
import {freeProteinSJurisdictions} from './free-protein-s-safety-evidence.ts';
import {sthemoContextRecords} from './organization-procurement/sthemo-funding-and-framework.ts';
import {quantraLabEvidence} from './quantra-laboratory-evidence.ts';
import {anvisaNotificationHistoryCountry} from './brazil-anvisa-notification-history.ts';

// Only jurisdictions with actual supporting readers. This list
// does not imply market presence or change the published release.
const supportingProductJurisdictions = [...new Set([
  'AR','BR','CA','CH','CL','CZ','ES','IT','JP','MY','NZ','TW',
  ...qLabsSourceJurisdictions,
  ...quantraLabEvidence.map(row => row.country),
  ...freeProteinSJurisdictions,
])].sort();
const supportingRegulationJurisdictions = [...new Set(['JP','MY',...qLabsSourceJurisdictions,anvisaNotificationHistoryCountry,...freeProteinSJurisdictions])].sort();
const supportingOrganizationJurisdictions = [...new Set(['AR','CL','CZ','ES','IT',
  ...sthemoContextRecords.map(row=>row.country),
])].sort();

export function evidenceJurisdictionOptions(publishedCodes: readonly (string|null)[], page: Route['page'], selected: string) {
  const published = [...new Set(publishedCodes.filter((code): code is string => !!code))].sort();
  const candidates = page === 'products' ? supportingProductJurisdictions
    : page === 'organization' ? supportingOrganizationJurisdictions
    : page === 'regulation' ? supportingRegulationJurisdictions : [];
  const supporting = candidates.filter(code => !published.includes(code));
  const retained = selected && !published.includes(selected)
    && !supporting.some(code => code === selected) ? selected : null;
  return {published,supporting,retained};
}
