# K/I handoff: FT900 Medical equipment, August 2026 vintage

**Verification:** 2026-12-02 UTC. Source-only, not an app release or a company trade finding. Work authorized in [Issue #1](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7333680495).

The U.S. Census Bureau and U.S. Bureau of Economic Analysis jointly published the **August 2026** FT900 statistical issue on **October 6, 2026** (CB 26-160, BEA 26-44). [Historical PDF](https://www.census.gov/foreign-trade/Press-Release/ft900/ft900_2608.pdf#page=29), Exhibit 8 Part A, PDF page **29** (printed **10**), under **Capital goods, except automotive**: one nationwide U.S. imports-of-goods end-use row labeled **Medical equipment**. [Historical XLSX ZIP](https://www.census.gov/foreign-trade/Press-Release/ft900/ft900xlsx_2608.zip), member `exh8.xlsx`, sheet `8`, A86:G86, matches all six PDF values and headers. The workbook is another official format from the **same vintage**, not a second observation or independently estimated series.

| As published | Millions of U.S. dollars |
| --- | ---: |
| August 2026 | 5,645 |
| July 2026 (R) | 5,139 |
| Monthly Change | +507 |
| Year-to-Date 2026 | 42,265 |
| Year-to-Date 2025 | 44,973 |
| Year-to-Date Change | −2,709 |

The Year-to-Date columns cover through August in each year; their literal printed labels are retained. This is seasonally adjusted **Census-basis** detail, not balance-of-payments detail (Exhibit 8 footnote 1, workbook A154). The [notes, PDF page 5](https://www.census.gov/foreign-trade/Press-Release/ft900/ft900_2608.pdf#page=5) describe general imports and CBP-appraised merchandise value excluding import duties, freight, insurance and other import charges; the Exhibit 17a CIF exception does not apply. The July column is explicitly marked revised **in this release**; that marker does not establish a row-level comparison to a previous vintage. The two published changes are not differences calculated from the rounded cells shown. The table warns that totals may differ because of seasonal adjustment and rounding. The [BEA August release page](https://www.bea.gov/news/2026/us-international-trade-goods-and-services-august-2026) marks this vintage superseded.

## Evidence and replay

[Historical Census archive index](https://www.census.gov/foreign-trade/Press-Release/ft900_index.html) independently locates both public downloads; no account, API key, or changing “current release” URL. These are attributed published agency facts only. See [Census citation guidance](https://www.census.gov/about/policies/citation.html) and [BEA reuse FAQ](https://www.bea.gov/help/faq/147). No original reports, workbooks, worksheets, document images, logos, unrelated numbers, or a full table are redistributed.

| Original | Bytes | SHA‑256 |
| --- | ---: | --- |
| `ft900_2608.pdf` (62 PDF pages) | 1,824,760 | `77f2632c996c1545827eac6be06fc0f0f730876f8711afb4a1f001f9c1ea2826` |
| `ft900xlsx_2608.zip` | 7,113,830 | `81b496ab7bee5b548e71df83fbf7de0ec2670d1e143f64733ec9c5a3932fdb01` |
| `exh8.xlsx` member, original uncompressed bytes | 479,145 | `02270018f2c70c6188a5192c912bba92efa0419c6d2894048cb2ea6366201f6b` |

Replay requires Python with `openpyxl==3.1.5` and Poppler `pdftotext` (verified with 25.03.0). Use a scratch directory, not the repository, for originals:

```sh
set -eu
src=$(mktemp -d)
trap 'rm -rf "$src"' EXIT
base=https://www.census.gov/foreign-trade/Press-Release/ft900
curl -fsSL --retry 2 --max-time 90 "$base/ft900_2608.pdf" -o "$src/ft900_2608.pdf"
curl -fsSL --retry 2 --max-time 90 "$base/ft900xlsx_2608.zip" -o "$src/ft900xlsx_2608.zip"
lane=lanes/k-i-ft900-medical-equipment
python -B "$lane/replay.py" "$src" --check "$lane/receipt.json"
FT900_ORIGINALS="$src" python -B -m unittest discover -s "$lane" -p 'test_*.py' -v
```

Reject changed source bytes or locators, incorrect basis/units or periods, wrong export exhibit, duplicate or neighboring item, missing revision marker, and changes recomputed from the displayed integers. Counts: **one** normalized row from **two matching formats**, no other rows admitted; no app/configuration/workflow/export/release changes. The replay is intentionally outside production.

**Next bounded step:** independent exact-commit original replay and review, then consider a companion Trade context reader only. Keep it separately labeled as historical national context, suppress under incompatible scopes, and keep it outside company finding totals and exports. Do not join to Stago, a supplier, product/SKU, tariff/HTS, an origin/destination, any observed shipment, FDA line, current estimate, classification or duty/cost. This does not address inaccessible shipment details or change any inference about company activity.
