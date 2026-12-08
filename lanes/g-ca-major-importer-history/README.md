# Earlier Canadian major-importer listings, 2012–2019

This extends the verified official Canadian Major Importers coverage to earlier years without modifying the later five-year receipt. The three source views are distinct: nationwide HS6, nationwide HS10 and HS6 by reported origin. The same company or category can qualify in more than one view; the counts cannot be added. These are not shipments. See the [2020–2024 scope and limits](../g-ca-major-importer-evidence/README.md).

| Data year | Nationwide HS6 | Nationwide HS10 | HS6 by reported origin | City as printed |
| --- | ---: | ---: | ---: | --- |
| [2012](https://open.canada.ca/data/en/dataset/62499fc7-2160-42e0-8d0b-7efd298f0a0f) | 3 | 2 | 6 | Toronto |
| [2013](https://open.canada.ca/data/en/dataset/2a9639e7-adee-47ae-a3cf-c3c9b526da79) | 2 | 2 | 3 | Toronto |
| [2014](https://open.canada.ca/data/en/dataset/59a3fbac-5c1b-4d6a-ba68-a597b4292fef) | 3 | 2 | 4 | North York |
| [2015](https://open.canada.ca/data/en/dataset/eb3ed541-db9c-4d2-896f-58d5e48045f4) | Original unavailable | 2 | 4 | Toronto |
| [2016](https://open.canada.ca/data/en/dataset/9d81bb46-de89-41be-b7a4-b76c08f96cff) | 3 | 2 | 4 | Mississauga |
| [2017](https://open.canada.ca/data/en/dataset/084cc8af-144a-4fd8-a781-39feec551b6b) | 4 | 2 | 4 | Mississauga |
| [2018](https://open.canada.ca/data/en/dataset/557ccb8d-d035-420d-bfd7-47dfbe0cd18b) | 4 | 2 | 6 | Mississauga |
| [2019](https://open.canada.ca/data/en/dataset/53f8ab93-ab62-486a-b563-1381224fcbc7) | 3 | 2 | 4 | Mississauga |
| Total within each view | 22 | 16 | 35 | |

All matching source records print the same company string **STAGO CANADA LTD./STAGO CANADA LTEE**, in Ontario. Changes in the cities as shown do not establish a move, legal registration address, operating sites or dates. The official 2015 nationwide HS6 endpoint returned HTTP 200 with a zero-byte body twice. This vintage has no observed row count, not evidence that no goods were imported in 2015. The separate 2015 nationwide HS10 original did parse and listed 2 matching rows. The separate 2015 HS6-by-origin original did parse and listed 4 matching rows, three under the publisher’s France group (including Monaco and the French Antilles) and one under Taiwan. The two views are independent selections; neither backfills the missing nationwide HS6 source. Across these vintages the source prints the France group, Taiwan and the Netherlands as origin categories, not shipment routes.

All 24 original year-and-grain files were checked independently at their exact source URLs on December 8, 2026 UTC (23 usable originals and the empty 2015 nationwide HS6 body). The pinned 2018 native spreadsheet is read without edits. Legacy CSV bytes use strict UTF-8 when possible and Windows-1252 otherwise, applying the same exact-scope search and row counting as the 2020–2024 evidence. Only normalized target matches and row counts are retained. [Originals and SHA-256](pins.json) and [replayed receipt](receipt.json) are separate.

Source: Innovation, Science and Economic Development Canada, Canadian Importers Database. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

```sh
python -B lanes/g-ca-major-importer-history/replay-history.py ORIGINALS --check
```

A [supplementary name screen](alternate-name-screen.md) rejects the Québec company AGRO-BIO CONTROLE INC as a match for the French Stago subsidiary. It admits no additional Stago listings.

Source-only. This does not change application exports, findings, maps or shipment counts.
