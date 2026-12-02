import type {Route} from './model.ts';

// Only jurisdictions with an actual Products supporting reader. This list
// does not imply market presence or change the published release.
const supportingProductJurisdictions = ['BR','CA','IT','NZ','TW'] as const;

export function evidenceJurisdictionOptions(publishedCodes: readonly (string|null)[], page: Route['page'], selected: string) {
  const published = [...new Set(publishedCodes.filter((code): code is string => !!code))].sort();
  const supporting = page === 'products'
    ? supportingProductJurisdictions.filter(code => !published.includes(code))
    : [];
  const retained = selected && !published.includes(selected)
    && !supporting.some(code => code === selected) ? selected : null;
  return {published,supporting,retained};
}
