# K: January–September 2025 FT900 source vintages

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7349142104) · [exact receipt](../../lanes/k-i-ft900-jan-sep-2025/receipt.json). Source-only; no app, canonical release, export, upstream or Pages changes.

**New:** nine January–September 2025 monthly prints, one U.S. national **Medical equipment** imports row per issue, and 54 printed cells reconciled across 18 distinct, fixed originals. All nine linked PDF and nine direct XLSX files were acquired from the BEA's own archived joint Census/BEA release pages by ordinary HTTPS 200, discovered in the [BEA 2025 release archive](https://www.bea.gov/news/schedule/full-2025). Nothing is inferred or filled: zero missing original files or disagreements in this bounded cohort. The existing [October–December 2025 cohort](k-i-ft900-q4-2025-originals.md) and [January–September 2026 cohort](gk-trade-coverage-batch.md) are unchanged. The two formats describe the same issue, not two observations.

| Statistical issue | As-issued publication date | Exhibit 8A PDF page | XLSX sheet 8 range |
|---|---|---:|---|
| January 2025 | March 6, 2025 | 24 | A108:G108 |
| February 2025 | April 3, 2025 | 23 | A83:G83 |
| March 2025 | May 6, 2025 | 23 | A113:G113 |
| April 2025 | June 5, 2025 | 24 | A96:G96 |
| May 2025 | July 3, 2025 | 22 | A88:G88 |
| June 2025 | August 5, 2025 | 22 | A94:G94 |
| July 2025 | September 4, 2025 | 23 | A91:G91 |
| August 2025 | November 19, 2025 | 22 | A84:G84 |
| September 2025 | December 11, 2025 | 22 | A87:G87 |

Scope is Exhibit 8 Part A, Capital goods, except automotive: U.S. national seasonally adjusted Census-basis values in millions of U.S. dollars; CBP-appraised merchandise value excludes duties, freight, insurance and other import charges. Original signed changes are retained even when rounded displayed cells cannot be subtracted to reproduce them. These rows are not a continuous revised time series, company/import or supply-chain evidence, shipment counts, country of origin/destination, device/HTS evidence, payable duty or current estimate. No new company trade or FDA source is asserted.

All nine issues label the last three columns YTD, distinct from the separate December 2025 issue's Annual columns. January has two different markings for 2024: December 2024 (R) and Year-to-Date 2024 (R) through January. April displays its March comparator without (R), but reports 5,722 versus 5,666 in March's own issue. The April original's annual revision notice is verified at PDF page 5; absence of the table marker never means the value stayed unchanged. June's original URLs use the publisher-linked `trad0625_0` filenames; do not substitute another file. September's printed monthly change is −275, not a recomputed −276.

Credit the U.S. Census Bureau and the U.S. Bureau of Economic Analysis. See [BEA reuse](https://www.bea.gov/help/faq/147) and [Census citation](https://www.census.gov/about/policies/citation.html). Only independently reconciled facts, byte pins and source locators are included here, not full tables, workbooks, PDFs, logos or contacts.

## Offline replay

Obtain the exact six-per-quarter links as listed per issue in `receipt.json`, preserving original filenames in one local directory. Python 3.12, OpenPyXL 3.1.5 and Poppler `pdftotext` are already used by the other FT900 lanes. The parser refuses wrong-sized or changed originals, validates exact cover publication identity, source notes and equivalent format/row/units/period grain, and refuses duplicate/missing target rows or any discrepant value. The checked file is generated from the original bytes; no browser or API needed for the replay itself.

```sh
lane=lanes/k-i-ft900-jan-sep-2025
python -B "$lane/replay.py" "$ORIGINALS" --check "$lane/receipt.json"
FT900_JAN_SEP_2025_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```

Receipt SHA-256 `c6c988fd2a657d1e959dad36f2feee418ad78b5d9102bf8213466ae3b4829638`. Next: independently obtain/replay these originals before deciding separately how to present older original issues in the existing Trade national reference selector.
