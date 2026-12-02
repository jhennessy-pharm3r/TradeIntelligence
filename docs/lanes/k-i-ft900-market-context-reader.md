# K/I handoff: historical U.S. national import context in Global trade

**Entry:** Global trade → U.S. national import context, below the canonical findings. This section is separate from the FDA manufacturer refusal lines and from the optional historical USITC tariff schedule. It does not appear in the executive company totals, Evidence Library or scoped exports. It adds no canonical claim or source. No app data, release, workflow, Pages pins, staging or upstream changes.

## What can be read in-app

One nationwide **Medical equipment** goods-import end-use category from the fixed U.S. Census Bureau and Bureau of Economic Analysis August 2026 FT900 issue, published October 6, 2026. Show all six printed values and labels (July marked revised in that issue, signed published changes, January–August year-to-date periods), Census basis, seasonally adjusted millions of U.S. dollars and CBP-appraised goods valuation. Preserve the changes as published; differences computed from already-rounded displays are not the publisher’s numbers. Historic context is not a current estimate.

Do not link the row to Stago, any company, product/REF/SKU, individually observed customs movement, shipment, origin/destination or bilateral flow, an HTS, a tariff treatment or an estimate of duty. All and United States show exactly the same national aggregate. The existing Evidence jurisdiction dropdown filters canonical evidence; here it is a visibility gate, not a change to the statistic or selection of origin/destination. Any search, including “medical equipment” or “Stago,” a specific finding (even an unavailable record), or a non-US jurisdiction hides numeric data and audit links. The section gives the reason and what to clear without resetting any filters automatically. The jurisdiction gate does not depend on the FDA lines and does not make the statistic company-specific.

## Source and distribution

Uses the [source-only replay in #97](k-i-ft900-medical-equipment.md). The public runtime allowlist contains exactly one row, its source periods, names, IDs, basis, signed values and the minimum locator/digests for optional audit: PDF p29 (printed 10), Exhibit 8 Part A and authorized original ZIP member `exh8.xlsx`, sheet 8, A86:G86. Both are first-party formats of the same issue, not two observations. No release receipt, PDFs/XLSX bundles or unrelated source metadata in the production assets. The only source access in-app is the static optional audit links; opening source details does not cause any request.

## Verification

- Two Node tests reconcile the allowlist to the pinned source and exercise the route visibility matrix, including search/national/canonical-detail controls.
- Two Playwright production-preview tests verify all six printed cells, basis/date/audit labels and exact links; at 1440px and 320px they turn the browser offline after boot, open source details via keyboard, and assert zero additional requests. At 320px they additionally test no horizontal overflow, jurisdiction-limited visibility, canonical refusal drill-through and focus restore with native Back, search suppression, and absence from the Evidence Library.
- Desktop production test verifies all four files against their actual build-manifest SHA-256s/lengths, exact unchanged canonical release hash and a runtime-bundle denylist for unprojected source metadata. It logs the build manifest SHA-256 and attaches the manifest to hosted QA. No staged or published result is implied.
- Shared `STATUS.md` intentionally untouched so the lead can add an exact receipt after review/merge without conflicting with #98.
