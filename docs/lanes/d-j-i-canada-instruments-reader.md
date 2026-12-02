# Products: twelve Canadian licence–device records in two evidence cohorts

[Tracker claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7349575318) · `dot/canada-mdall-cohort-reader` · base `6c5b11ac4702b898860c236abd0ae517f728bf7e`. No change to Phase 7, workflow, pins, deployments, canonical source/finding totals or downloads.

**Products & materials → Equipment records by regulator → Canada** (or `#/products?country=CA`). The existing shared navigator now counts **12 reviewed Health Canada licence–device pairs**, not 12 distinct licences, products, approved devices or currently marketed instruments. Nine distinct parent numbers span both cohorts. Different dates, repeated device labels or a shared parent are not merged. Query filtering changes the count in both the shared navigator and the Canada region; other registers and their dates/counting grains are unchanged.

- **Four original records (#69):** preserve all original display fields, capture and audit locators, nine label-identifier rows and two separate literal Max 3 probe controls. Neither a label identifier nor one of the controls adds an equipment record.
- **Eight additional instruments (#211):** show the exact internal device ID and parent licence, printed equipment label, parent-licence company and distinct licence, device and capture dates. Six parent records name company 103099 and two company 131868. A company on a licence does not establish manufacture, ownership, a site or affiliation. A device removal is separate from parent licence end; an absent date is not a status check. “CLASS 2/3” in two printed labels is not a project risk classification. No label identifiers were reviewed in this cohort, and none are inferred.

The minimal new runtime projection draws from the [accepted Health Canada source receipt](d-j-ca-mdall-other-equipment.md), only the eight accepted tuples, two filed companies, capture date and 23 referenced optional original audit URL/digest pairs. The reader displays search result and independent exact object locators; audits can be opened after investigating the facts in-app. Full receipts, open licence/guide captures, unselected results, empty queries beyond the two existing controls, contact/registry status fields, supplies, methods and materials are not bundled. No UDI, catalogue model crosswalk, legal authorization, intended use or shipments are inferred. Existing source attribution and Open Government Licence – Canada link apply.

Try `STA SATELLITE` for two separate printed-name records; `131868` for two licence-company matches; and `14329` for one record in each cohort. Exact compound searches such as `97027/812253` match only that pair. Keyboard selection, Back and Forward retain the same Canada focus and query. No new external runtime requests, URL grammar, or filters.

```sh
npm run validate && npm test && npm run build
npx playwright test tests/canada-mdall-equipment-reader.spec.ts tests/product-register-coverage.spec.ts tests/products-supporting-jurisdictions.spec.ts tests/public-procurement.spec.ts --workers=1
```

Source original sets are unchanged and available for independent replay. This draft is for a later reviewed demo, not the frozen Phase 7 package.
