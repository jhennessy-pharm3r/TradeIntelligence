# G/I: Current ImportDemo archive receipt calendar

Supporting Trade context only, derived from the independently reviewed [current upstream metadata reconciliation](g-current-archive-receipt-reconciliation.md). The previous December 1 ImportDemo 67/130 is kept in a labelled historical disclosure; current December 2 ImportDemo reports whole ZIP and member receipts for 128 of 130 listed months. July 2021 and March 2025 are unknown, not zero. November and December 2026 are outside the pinned inventory. October 2026 moved from member receipt only to a reported whole ZIP hash and member receipts.

October and November 2024 each show a repeated-payload note. 556 member receipts represent 555 distinct reported payload digests. The optional count detail keeps scanned archive rows, manufacturer-FEI selections and separate name-review lines separate; the archive sums are not unique lines and not shipments. Name review is not proof of identity. No original FDA archive was independently replayed or line admitted here. The calendar cannot establish company, operational site, origin, route, partner, product, ingredients or importer role. No geographic or company filter implies coverage.

The fail-closed generator pins the current source receipt and historical runtime inputs, exposes only calendar status fields, archive-scope summaries and static audit links. Browser does not load the source receipt, original/member hashes or any raw rows; the coverage objects each have a GitHub audit link. No render-time external calls or canonical data/exports are added.

```sh
node scripts/build-current-shipment-receipt-calendar.mjs --check
node --test tests/current-shipment-receipt-calendar.test.mjs
npm run build
npm exec playwright test -- tests/trade-analytical-panels.spec.ts tests/gk-trade-coverage-batch.spec.ts
```
