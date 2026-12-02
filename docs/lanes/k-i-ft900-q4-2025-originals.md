# K: October–December 2025 FT900 historical originals

Priority 4 supplemental source receipt, [scope claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7347184100). No UI, canonical release, export, upstream or Pages change.

## What is new

Three previously unadmitted historical monthly issue vintages. The fixed [January–September 2026 cohort](gk-trade-coverage-batch.md) is unchanged: its January issue's revised December 2025 comparison column is not the December 2025 original issue. The [USITC publisher's announcement archive](https://www.usitc.gov/harmonized_tariff_information/announcement_archive) still lists 2026 Revision 23 (November 10), which is already independently replayed and visible as a distinct tariff reference. Census and BEA list [December 8, 2026](https://www.census.gov/foreign-trade/schedule.html) for the October 2026 FT900 release; this receipt does not advance that current cutoff.

All six dated files are linked from the joint-release pages hosted by the Bureau of Economic Analysis. These are direct official publisher formats, not archive mirrors and not necessarily byte-identical to Census's separately packaged PDF and ZIPs. Attempts against the Census archive or selected Census file URLs returned HTTP 403 in this environment; the BEA publication provided independently linked files by ordinary unauthenticated GET, all HTTP 200. This is one national observation per historical issue in two formats, never two observations. The six original files verified; three scoped rows and 18 printed cells matched; zero disagreements or unavailable files among these BEA originals. Raw files, the rest of each workbook/table and all other rows are excluded.

| Period / source issue | Publication date | Exhibit 8 Part A PDF page | XLSX sheet 8 range |
|---|---|---:|---|
| [October 2025](https://www.bea.gov/news/2026/us-international-trade-goods-and-services-october-2025) | January 8, 2026 | 23 | A111:G111 |
| [November 2025](https://www.bea.gov/news/2026/us-international-trade-goods-and-services-november-2025) | January 29, 2026 | 22 | A89:G89 |
| [December and Annual 2025](https://www.bea.gov/news/2026/us-international-trade-goods-and-services-december-and-annual-2025) | February 19, 2026 | 25 | A87:G87 |

The row is **Medical equipment**, under **Capital goods, except automotive**: U.S. national seasonally adjusted Census-basis imports, in millions of U.S. dollars, using CBP-appraised merchandise value excluding duties, freight, insurance and other import charges. None of these vintages is a product-specific statistic, company trade or shipment evidence, route, country-of-origin finding, HTS mapping, payable duty or current estimate.

October and November print year-to-date columns; December's same slots are annual columns, not generically labeled YTD. Every issue marks its previous month as revised. October 2025 reads 5,102 in its own issue and 5,095 as the prior month in the November issue; November reads 5,194 in its own issue and 5,189 as the prior month in December. Never replace one vintage with another. Keep the printed signs and the published changes: rounding means, for example, 5,102 minus 5,191 is not the printed −90. Do not reconstruct a series by combining issues. Reuse is confined to that factual row and source metadata, with attribution to Census and BEA under [BEA reuse guidance](https://www.bea.gov/help/faq/147) and [Census citation guidance](https://www.census.gov/about/policies/citation.html); no source document, contact data or unrelated statistics are redistributed.

## Replay

Download the exact PDF and XLSX file links shown in [receipt.json](../../lanes/k-i-ft900-q4-2025/receipt.json) into one local directory using their original filenames. The offline parser checks size and SHA-256 before parsing, cover publication identity, exhibit/group/row, vintage labels and revised marker, notes/valuation, exact normalized printed integer cells and matching workbook cells. It emits only the narrow receipt. It cannot silently recover from wrong, duplicate or conflicting scope. Uses already approved tooling (Python 3.12, Poppler pdftotext, openpyxl 3.1.5); no new dependency or runtime fetch.

```sh
lane=lanes/k-i-ft900-q4-2025
python -B "$lane/replay.py" "$ORIGINALS" --check "$lane/receipt.json"
FT900_Q4_2025_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```

Next: independently replay all six originals before deciding whether to extend the existing national companion selector as a separate in-app vintage group, keeping annual headings and metadata distinct from year-to-date. Keep all trade/company paths and deployment separate.
