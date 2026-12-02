# K: January–September 2025 national FT900 reader

[Issue #1 scope](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7349528524) · [verified source originals and replay](k-i-ft900-jan-sep-2025-originals.md). Uses landed source-only #207; no original files ship.

In Global Trade → **U.S. national import context**, the same offline **Earlier published issue** control now offers 20 companions to fixed September 2026: 21 as-issued statistical months overall, spanning January 2025 through September 2026. This completes availability of the calendar 2025 original issue vintages, **not** a revised time series. The default comparison, September 2026 vs original August 2026, is unchanged. December 2025 retains its distinct Annual labels and direct workbook; the 2026 issues retain their original ZIP audit behavior.

The nine new issues show the exact statistical period, official issue publication dates/identifiers, signs, printed revision markers and source locators. January’s December 2024 and January YTD 2024 comparison markings stay separate. April’s March comparator is unmarked and prints 5,722, while the separate March issue prints 5,666; April’s primary notice is visible in-app with secondary audit at PDF p5. The app does not treat the absence of a revision marker as no change, recompute printed deltas, or replace one issue's values with another's. September 2025 retains printed −275 even where subtraction of rounded values would yield −276.

This one broad Medical equipment end-use row remains U.S. national, seasonally adjusted, Census-basis in millions of dollars. Query and jurisdiction behavior do not change: other evidence jurisdictions, an active finding, and an active evidence search hide figures/source links; All and United States show the same unfiltered national reference and do not select an origin or destination. Earlier issue selection does not create route/history entries. No distribution/country attribution, company/SKU/material joins, HTS, duty, shipment or current estimates. Canonical evidence/exports, workflow, staging and live stay unchanged; this is separate from the already staged Phase 7 package.

```sh
node scripts/build-ft900-jan-sep-2025-runtime.mjs --check
node --test tests/ft900-vintage-cohort-integration.test.mjs
npm run validate && npm run build
npx playwright test tests/ft900-jan-sep-2025.spec.ts tests/ft900-q4-2025.spec.ts tests/ft900-market-context.spec.ts tests/gk-trade-coverage-batch.spec.ts
```

The static projection is generated from the pinned reviewed receipt, exposes only fields needed to interpret/audit the historical issue, and adds no runtime request. Viewport checks cover 1440px and 320px, the native selector and keyboard, independent original/revised values, Back/search/jurisdiction and no new requests in offline preview. These scoped browser checks are not physical-device or human acceptance.
