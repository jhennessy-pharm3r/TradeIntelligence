# K/I: FT900 Medical equipment, September 2026 issue

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7338529389) · `dot/ft900-sept-2026-medical-equipment` · source-only.

One exact nationwide U.S. goods-import **Medical equipment** end-use observation in the fixed U.S. Census Bureau / U.S. Bureau of Economic Analysis **September 2026** issue, published **November 4, 2026**, CB 26-178 / BEA 26-47. It is **seasonally adjusted, Census basis, in millions of U.S. dollars**, not balance-of-payments detail. The fixed [historical PDF](https://www.census.gov/foreign-trade/Press-Release/ft900/ft900_2609.pdf#page=29) is Exhibit 8, Part A, PDF p. 29 / printed p. 10, under Capital goods, except automotive. [Historical XLSX ZIP](https://www.census.gov/foreign-trade/Press-Release/ft900/ft900xlsx_2609.zip), member `exh8.xlsx`, sheet 8, A108:G108, matches the six cells. The earlier August issue's row locator A86 is not reused.

| Published field | Millions of U.S. dollars |
| --- | ---: |
| September 2026 | 5,543 |
| August 2026 (R) | 5,643 |
| Monthly Change | −99 |
| Year-to-Date 2026 | 47,805 |
| Year-to-Date 2025 | 50,293 |
| Year-to-Date Change | −2,488 |

The two YTD columns run through September of their respective years. Use the exact printed change cells; do not recalculate from displayed rounded integers. In particular, the September vintage prints revised August as 5,643, while the separate [historical August issue](k-i-ft900-medical-equipment.md) reported 5,645. No previous issue or in-app value is silently replaced. PDF p. 5 gives CBP-appraised merchandise value excluding duties, freight, insurance and other import charges; the Exhibit 17a CIF exception does not apply here. Do not join this nationwide aggregate to a company, FEI, SKU, customs entry, shipment, direction-of-trade lane, HTS, tariffs, duties or any geography beyond this U.S. national source scope. No present estimate.

The [Census historical index](https://www.census.gov/foreign-trade/Press-Release/ft900_index.html) and [BEA issue page](https://www.bea.gov/news/2026/us-international-trade-goods-and-services-september-2026) identify the date and issue. Two independent captures of each document on 2026-12-02 returned 4/4 HTTP 200 and matching bytes per format. Both formats are one release, not independent statistics. Attribute selected statistical facts to Census and BEA per [Census citation guidance](https://www.census.gov/about/policies/citation.html) and [BEA reuse FAQ](https://www.bea.gov/help/faq/147). No originals, images, unrelated figures or full tables redistributed; no broader rights assertion.

## Replay

Download the exact two original filenames in the [receipt](../../lanes/k-i-ft900-sept-2026-medical-equipment/receipt.json) privately. The receipt pins both original sizes/SHA-256 and the uncompressed XLSX member separately. Use Python with openpyxl 3.1.5 and Poppler pdftotext 25.03.0, or independently check semantic rendering.

    lane=lanes/k-i-ft900-sept-2026-medical-equipment
    python -B "$lane/replay.py" "$ORIGINALS" | cmp - "$lane/receipt.json"
    FT900_SEPT_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v

Five focused tests check exact originals, unique and edition-specific locator, unit/basis, period headers/revision, prior-issue substitution and rounded calculation. One accepted aggregate row, zero app/state/export changes. Independent source review before any later Trade context projection; no repin, workflow, stage or Pages action.
