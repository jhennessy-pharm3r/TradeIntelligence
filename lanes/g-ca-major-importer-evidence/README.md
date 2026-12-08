# Canadian Major Importers: five dated Stago Canada vintages

The original [Canadian Importers Database](https://ised-isde.canada.ca/site/ised/en/research-and-business-intelligence/canadian-importers-database) lists the Mississauga, Ontario company under its filed names. The English part is STAGO CANADA LTD. in all five vintages; the publisher changes the spelling of the second, French name from STAGO CANADA LTEE to STAGO CANADALTEE in 2024. Data source is Innovation, Science and Economic Development Canada (ISED), using Canada Border Services Agency data. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

| Source data year | Nationwide HS6 listings | Nationwide HS10 listings | HS6 × reported origin listings |
| --- | ---: | ---: | ---: |
| 2020 | 5 | 5 | 5 |
| 2021 | 3 | 4 | 6 |
| 2022 | 2 | 4 | Not available from this original |
| 2023 | 1 | 5 | 8 |
| 2024 | 2 | 3 | 7 |
| Total within each view | 13 | 21 | 26 in four parsed vintages |

These three views select different major-importer cohorts. Their counts are not additive. For example, a 2024 HS6-by-origin view separately prints 902790 for the France grouping and for Poland, while nationwide HS6 prints that code once. The publisher’s France label includes Monaco and the French Antilles. It is not narrowed to France. Germany and the United States also appear in particular dated origin views. An origin bucket is not supplier identity or a route.

ISED identifies major importers as selected businesses accounting collectively for up to 80% of categories measured and notes that the database can include both customs brokers and their clients. These lists do **not** identify individual shipment entries, each company's value or volume, the importer-of-record role, a complete set of the company's imports, company registration/ownership, an operating site, or a verified customs classification for any specific Stago product. No own-company import tariff is inferred from a broad category. The bounded name screen uses filed-company tokens STAGO, TCOAG, BIOCYTEX, HEMOSONICS (including word-space spelling), DSRV and THROMBINOSCOPE. Only the two printed Stago Canada name variants matched. Different names, aliases or roles are not ruled out.

## Exact source and replay

The official open data packages are [2020](https://open.canada.ca/data/en/dataset/5822951a-aee0-46a4-a0b5-d0ca57f722e8), [2021](https://open.canada.ca/data/en/dataset/144f24d9-b00a-429c-b074-c076a991a44e), [2022](https://open.canada.ca/data/en/dataset/2e7c5a58-986f-402c-9dec-a45e0dadf8dd), [2023](https://open.canada.ca/data/en/dataset/873cfcb0-1c9b-4a48-a366-076697069bb9) and [2024](https://open.canada.ca/data/en/dataset/e5eae1d4-687c-4db2-9273-a8d2d711144c). The [pins](pins.json) retain official resource keys, URLs, original bytes and exact SHA-256, including separately pinned annual HS6 lookup documents. Two ordinary reads matched on December 8, 2026 UTC. The official 2022 HS6-by-origin URL returned an HTTP 200 with zero bytes in both reads; this has no usable rows or denominator and is not a negative result. National HS6 and HS10 for 2022 were not affected.

A source row in the [receipt](receipt.json) is one logical CSV or worksheet row, counting the header as row 1. Source 2024 workbooks use a binary Excel container under the publisher’s .xls extension; replay checks the exact originals and CRC before decoding the single native sheet with LibreOffice using a temporary profile. Source 2023 uses Office Open XML, read without edits or formula execution. Keep original files outside Git. The receipt contains only the bounded selections, their locators, and measured source counts; no full importer file, contact address, postal code or unrelated row is redistributed.

```sh
lane=lanes/g-ca-major-importer-evidence
python -B "$lane/replay.py" ORIGINALS --check
python -B -m unittest discover -s "$lane" -v
```

This is a source-only addition. It does not alter the public app, FDA shipment/refusal totals, map, exports, or canonical findings.
