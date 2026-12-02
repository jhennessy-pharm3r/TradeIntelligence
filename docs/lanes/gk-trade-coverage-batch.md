# G/K/I: Trade coverage and fixed historical market vintages

[Master issue scope](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7344304438) · `dot/trade-coverage-market-v1`.

This one batch answers three different Trade questions without adding the answers together:

| What is being counted? | What this batch verifies | What remains unknown or separate? |
| --- | --- | --- |
| Public FDA refusal findings and source access | **2** unchanged canonical original refusal lines; all **4** already reviewed original group screens remain optional and independent. The distinct France/Ireland (240 selected country-months), and Germany (two separate 60-month scopes) report checks stay outside the country-neutral original screens. | The two missing national originals, 2014–2018 and 2019–2023, are not recovered. A refusal line is not a shipment, rate or company-wide total. |
| Shipment Details upstream archive receipts | **130** listed archive filenames, **66** with an upstream whole-ZIP hash and member receipts, **1** members-only (October 2026), **63** unknown, **291** upstream member receipts. The frozen listed period is January 2016–October 2026. | **0 independent Shipment Details archive replays/admissions** here. This was an offline receipt audit, not a retry of the blocked originals. Unknown months and dates outside the pinned inventory are not zero. Calendar labels identify archive filenames, not dates of company activity. |
| Published U.S. national market context | **9 fixed historical FT900 issues** for January–September 2026, **one** Medical equipment broad end-use import observation per issue in Exhibit 8 Part A. **7 new** issues and **42** matching printed row cells, plus the prior **2** issues and **12** comparison control cells; same-vintage PDF and workbook are two formats, not two statistics. | These are seasonally adjusted Census-basis U.S. national values in millions of dollars, not current estimates, a combined revised series, an HTS code, country attribution, Stago/SKU evidence, trade routes, legal duty treatment or shipments. October is outside the verified cohort. |

## Coverage metadata and parity

Replay the shipment calendar from pinned ImportDemo `d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf`, using only the exact Git object for `data/stago/historical/coverage.json` (SHA-256 `523b911ed7246feed527dd28ad0c5488a11e3fd47e0f3355492634f5ae9b39a8`). The script compares the 130-row universe, distinct per-month source receipt markers, member CRC and compressed/uncompressed hash field presence, the verified/missing membership lists and aggregate receipt counts. It does **not** download/verify ZIP bytes for Shipment Details or promote upstream company rows. The public projection contains only month, receipt class, member receipt count (null when unknown), tally and comparator provenance. Raw comparator fields, member names/digests and company/role/line assumptions are not republished. Distribute no originals.

```sh
node scripts/build-shipment-receipt-calendar.mjs --check /path/to/pinned/ImportDemo
node --test tests/shipment-receipt-calendar.test.mjs
```

The calendar inside **What the FDA records cover** works offline and changes only local year selection. The frozen four refusal period readers, country-selected reports and unchanged two canonical observations remain separate. The public Evidence Library exports are unchanged. Use the [living machine-readable 34-path ledger](../parity/importdemo-parity-ledger.json) for exact path scope/status and checkpoints; the [historical table and immutable source lock](../parity/importdemo-path-disposition.md) are not rewritten and do not imply current full parity.

## Market context

The existing **U.S. national import context** opens on September beside original August, with any earlier verified issue selectable in the same companion slot. Two issue vintages stay distinct; no arithmetic recomputes printed changes from rounded cells. Preserve each visible “(R)” marker and what it actually labels; January also marks prior-year YTD, and April's lack of a prior-month marker does not mean the March number was unchanged. Read [Census historical releases](https://www.census.gov/foreign-trade/Press-Release/ft900_index.html) and the issue's exact source locators for independent audit; this in-app panel requires no requests. Values are CBP-appraised merchandise value, excluding duties, freight, insurance and other import charges. The existing separate USITC historical reference remains a 94-code, five-edition reference and supplies no assignment, tariff rate or model/SKU mapping for these market figures.

The national panel stays hidden at incompatible company searches, selected findings and non-US evidence jurisdictions. Selectors do not alter shareable routes or history. Check `npm run validate && npm run build`, then production `npx playwright test tests/gk-trade-coverage-batch.spec.ts tests/ft900-market-context.spec.ts tests/original-fda-refusal-archive-audit.spec.ts tests/de-refusal-report.spec.ts`. The real offline 1440px/320px test covers both selectors, cutoff, revision markers, exact provenance, Back, independent source grains, canonical exclusions and zero added requests. This is not a change to the workflow, stage, live demo, or client release.

## Source replay and regeneration

The pinned Census historical PDF and workbook ZIP bytes are required for the K parser; see the [cohort receipt](../../lanes/k-i-ft900-2026-vintage-cohort/receipt.json). Use Python with openpyxl 3.1.5 and Poppler pdftotext 25.03.0 to check both the receipt and minimal runtime array. Attribute only selected factual statistics and links to Census and BEA under the [Census citation guidance](https://www.census.gov/about/policies/citation.html) and [BEA reuse FAQ](https://www.bea.gov/help/faq/147); no original images or tables are redistributed.

```sh
lane=lanes/k-i-ft900-2026-vintage-cohort
python -B "$lane/replay.py" "$ORIGINALS" --check "$lane/receipt.json"
python -B "$lane/replay.py" "$ORIGINALS" --runtime --check "$lane/runtime.json"
FT900_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
node scripts/build-importdemo-parity-ledger.mjs --check
node scripts/build-importdemo-parity-ledger.mjs --verify-decisions /path/to/pinned/ImportDemo
```

Each future batch should explicitly re-review the overlay before regenerating and repinning its checkpoint. Source receipt evidence cannot be promoted to a claim or collapsed into site, partner or product parity. If official original FDA access changes with authorization, start by replaying one exact archive and full key before considering any independent observation; this batch did not probe access.
