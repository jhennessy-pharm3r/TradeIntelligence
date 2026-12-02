# K: Q4 2025 original issue vintages in Trade

[Issue #1 scope](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7347479237) · [#193 source review](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/193#pullrequestreview-6152017930) · [official source and exact input receipt](k-i-ft900-q4-2025-originals.md).

In Trade, **U.S. national import context** still opens on fixed September 2026 with original August 2026 beside it. The same offline **Earlier published issue** selector now covers twelve fixed issues from October 2025 to September 2026. The three new options use the separately verified October, November, and December 2025 original releases. December uses the source’s `Annual 2025`, `Annual 2024`, and `Annual Change`, not YTD. Published negative changes are kept as printed; November's October revised comparator does not replace the original October issue, and December's November revised comparator does not replace the original November issue. January 2026’s revised December comparator is not the original December issue.

As-published national seasonally adjusted Census-basis data, in millions of dollars, not a single recomputed series. Exact issue date, workbook/row, PDF page and source digests are visible without a request; the new audit links go to BEA's directly published PDF and XLSX, not a Census ZIP. Legacy 2026 format and audit details remain unchanged. Other evidence jurisdictions, active evidence search and selected findings still suppress the figures. Selector changes do not create browser history; native Back to compatible scope restores the companion selection in the same Trade session. No change to canonical findings, sources, download exports, tariff reference, company or shipment data, or Pages.

Rebuild from the pinned reviewed source receipt and test on the exact production build:

```sh
node scripts/build-ft900-q4-2025-runtime.mjs --check
node --test tests/ft900-vintage-cohort-integration.test.mjs
npm run validate && npm run build
npx playwright test tests/ft900-q4-2025.spec.ts tests/ft900-market-context.spec.ts tests/gk-trade-coverage-batch.spec.ts tests/italian-administrative-instrument-register.spec.ts
```

The new 1440px and 320px tests exercise all three dates, signed printed values, original/revised and Annual/YTD boundaries, keyboard selection and source disclosure offline, native Back after scope changes and no new requests. These are browser viewport checks, not physical-device or human acceptance. Do not stage or deploy this feature alone; review alongside the authorized retained app deployment batch.
