# Canadian market context: Statistics Canada CIMT

This standalone Trade companion depends on the reviewed [#258 source-only receipt](k-i-ca-cimt-bilateral-equipment.md). It is not company trade or part of canonical findings, source counts, or Evidence Library exports.

- Two independent read-only tables share the application’s AnalyticalTable: eight year × reported origin × category slots and 96 month × reported origin × category slots in the 2024 and 2025 archive snapshots. Annual values require 12 observed months. The France-origin 2024-11 electrocardiograph cell and its 2024 annual value stay null in JSON and blank in CSV; the other 95 monthly values are observed sums, not direct publisher-printed national totals. No value is inferred for any other origin, category or period.
- Exact published CIMT HS6 codes and descriptions are auditable in app. Nominal CAD, unscaled, customs basis, FOB at the place of direct shipment. Archive response Last-Modified, printed dictionary date and project capture date identify source vintage, not the period of reported trade or first publication. Reported origin is not country of export or shipping, and province or territory of clearance is not final destination. No route, shipment count, importer, company, device identity, tariff, or forecast. The U.S. FT900 and Eurostat series are separate, without comparative scaling or alignment.
- Global published-evidence search, evidence jurisdiction and selected finding hide both Canadian tables and their audits with explicit reasons. Atlas geography does not filter these values. Separate month/year table filter and export state use the existing URL history and privacy rules. The coverage count and unknown value are visible above the annual table. An initially closed “How to read these figures” disclosure preserves the full interpretation limits; source provenance is a separate disclosure. Original and methodology audit links are optional; no runtime requests are added.
- In-app Statistics Canada credit and Open Government Licence – Canada; exact archive and member locators, archive byte sizes and archive/member digests retained; member byte sizes stay in the full source receipt. The HS10 control is in the same archive, not independent market evidence. The projection is pinned to the reviewed source JSON SHA-256. It does not bundle underlying clearance rows, province/territory IDs, HS10 codes, or the full original receipt.

## Local reproduction

After #258 is on the application base, run:

```sh
node scripts/build-cimt-equipment-context.mjs --check
node --test tests/cimt-equipment-context.test.mjs
npm run build
npm exec playwright test -- tests/cimt-equipment-context.spec.ts tests/eurostat-equipment-context.spec.ts
```

The parallel 1440×900 and 320×900 regression checks exercise exact independent equipment/year/origin tables, keyboard selection, native Back, offline exports and nonmatching scopes. They are viewport tests, not physical-device, assistive technology or participant acceptance. No change to release data, Pages pins or workflow.
