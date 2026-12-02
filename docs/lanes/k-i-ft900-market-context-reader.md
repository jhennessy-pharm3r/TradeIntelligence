# K/I handoff: historical U.S. national import context in Global trade

**Entry:** Global trade → U.S. national import context, below the canonical findings. This section is separate from the FDA manufacturer refusal lines and from the optional historical USITC tariff schedule. It does not appear in the executive company totals, Evidence Library or scoped exports. It adds no canonical claim or source. No app data, release, workflow, Pages pins, staging or upstream changes.

## What can be read in-app

[September reader claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7338719874). `#/trade?country=US` opens both independently labeled historical issues, with September first and the original August below. The unfiltered Trade link opens the same independent national evidence.

The nationwide **Medical equipment** goods-import end-use category appears in two fixed U.S. Census Bureau / Bureau of Economic Analysis FT900 issues:
- Original August 2026, published October 6, 2026: August 5,645 as originally published, July marked revised, and January–August year-to-date.
- September 2026, published November 4, 2026: September 5,543, August 5,643 marked revised in this later issue, and January–September year-to-date. The displayed monthly change is the publisher’s −99, not a difference recalculated from rounded cells.

Each issue preserves all six printed values and labels, Census basis, seasonally adjusted millions of U.S. dollars, and CBP-appraised merchandise valuation. The two August values are attached to different publication vintages; neither is silently overwritten. This is historical national context, not a current estimate.

Do not link the row to Stago, any company, product/REF/SKU, individually observed customs movement, shipment, origin/destination or bilateral flow, an HTS, a tariff treatment or an estimate of duty. All and United States show exactly the same national figures. The existing Evidence jurisdiction dropdown filters canonical evidence; here it is a visibility gate, not a change to the statistic or selection of origin/destination. Any search, including “medical equipment” or “Stago,” a specific finding (even an unavailable record), or a non-US jurisdiction hides numeric data and audit links. The section gives the reason and what to clear without resetting any filters automatically. The jurisdiction gate does not depend on the FDA lines and does not make the statistic company-specific.

## Source and distribution

Uses separate source-only replays [#97 August](k-i-ft900-medical-equipment.md) and [#135 September](k-i-ft900-sept-2026-medical-equipment.md). Each runtime row keeps periods, names, issue IDs, basis, signed printed values and the minimum audit locators: PDF p29 (printed 10), Exhibit 8 Part A; ZIP member `exh8.xlsx`, sheet 8, August A86:G86 or September A108:G108. The PDF and workbook are two formats of each issue, not separate estimates. No release receipt, PDFs/XLSX bundles or unrelated source metadata in the production assets. The only source access in-app is the static optional audit links; opening source details does not cause any request.

## Verification

- Three Node tests reconcile the allowlist to the pinned source and exercise the route visibility matrix, including search/national/canonical-detail controls.
- Four Playwright production-preview tests verify both issues, all printed cells, basis/date/audit labels and exact links; at 1440px and 320px they turn the browser offline after boot, open source details via keyboard, and assert zero additional requests. At 320px they additionally test no horizontal overflow, jurisdiction-limited visibility, canonical refusal drill-through and focus restore with native Back, search suppression, and absence from the Evidence Library.
- Desktop production test verifies all four files against their actual build-manifest SHA-256s/lengths, exact unchanged canonical release hash and a runtime-bundle denylist for unprojected source metadata. It logs the build manifest SHA-256 and attaches the manifest to hosted QA. No staged or published result is implied.
- Shared `STATUS.md` intentionally untouched so the lead can add an exact receipt after review/merge without conflicting with other lanes.
