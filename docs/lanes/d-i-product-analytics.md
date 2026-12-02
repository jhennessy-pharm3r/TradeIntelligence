# Products dashboard: bounded identity and registration analytics

[Dashboard workstream claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7350903034) · coordinated dashboard shell and shared AnalyticalTable (no main/router, package, acquisition, canonical data or Pages changes in this lane).

The analytical model projects only existing reviewed ordinary equipment, non-technical catalogue accessory/software identity and historical administrative evidence. The dashboard counts each cohort in its own explicit source grain:

| Cohort | Count at the unfiltered current public release | Grain |
|---|---:|---|
| Catalogue editions | 39 observations; 19 distinct exact REF strings | One REF in one source edition, not a product-model grouping. This is a narrower slice than the complete published catalogue evidence. |
| Published U.S. device IDs | 11 | One exact AccessGUDID primary DI, with filed brand/model, nullable catalogue and labeler separate. |
| Historical FDA decisions | 8 | One exact instrument JPA 510(k) decision, not a current authorization determination. |
| Additional U.S. device IDs | 6 | Reviewed supporting AccessGUDID entries, no repeated canonical DI. |
| Canada · MDALL | 12 | Parent licence × internal device ID (nine parent licences). |
| Brazil · ANVISA | 3 | One reviewed registration row, including literal family labels where filed. |
| Italy · Ministry of Health | 10 | Register type × RDM ID, date is completed notification. |
| Taiwan · FDA | 6 | Full prefixed licence ID as filed, not a count of two original locators. |

No cross-market identity inference, approvals, ownership, technical methods, material association or family unification by string. Unreported fields remain null, not zero. Catalogue regions are not regulatory or evidence countries. Date columns are explicitly typed per source. The eight canonical instrument decisions have seven verified agency review-document audits (shown separately and scoped to in-view decisions). The separate unfiltered SDS check records two original indexes and 118 pointer rows across 73 distinct strings but **zero individually verified SDS originals in that check**. Index strings or access outcomes do not prove individual product documents, materials, approval or worldwide coverage. Remaining findings and prior evidence readers are unchanged; the new view excludes unverified, material or unrelated cohorts.

Eight keyboard-accessible cohort controls compare matches with fixed reviewed denominators independently, never summing unlike grains. The chart and REF distinct total follow both applicable global filters and the cohort’s table search/facets. A zero means no matches in the reviewed slice, not absence. The table sorts, pages, chooses columns and exports only matching allowed fields. Canonical and supporting scopes export separately; the Evidence Library export contract is unchanged. Canonical links use existing exact evidence IDs and shared opener focus. Supporting source detail uses namespaced application states and displays publisher, date and exact original locator, with optional continuation to the existing full country reader. Exported free-text search is excluded; export rows retain the exact public source identifier independent of link query state.

Tests:
```sh
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/product-analytics.test.mjs
npm run validate && npm run build
# Requires the coordinated Products shell mount and the shared AnalyticalTable.
npx playwright test tests/product-analytics.spec.ts --workers=1
```
