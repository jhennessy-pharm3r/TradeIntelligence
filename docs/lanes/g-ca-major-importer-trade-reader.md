# Canada: named major-importer listings in Trade

Trade's Canadian supporting reader presents one original Stago Canada source row at a time across the 2012–2024 data years. It does not add canonical findings, coverage estimates, shipment or refusal counts. The reports use overlapping views and their counts cannot be added:

| ISED view | Exact listed rows |
| --- | ---: |
| National, six-digit category | 35 |
| National, ten-digit category | 37 |
| Six-digit category by reported origin group | 61 |
| All categories by reported country group | 19 |
| All categories by listed city | 0 |

The separate city lists include no exact Stago Canada match. This narrow examined zero is not a zero in trade or operations. The separate all-category country reports have no HS code; a country listing cannot identify a product or substitute for a missing HS file. The publisher returned two empty original files, not verified zeros: national six-digit 2015 and by-origin 2022. The 2015 ten-digit and by-origin files are independent; their two and four exact rows do not fill the unavailable national six-digit cell. Origins use the publisher's group names; a group name does not identify a shipment's origin, route or destination. City is a filed text value, not evidence of a site or relocation. An HS category in a list is not a product-level tariff ruling.

- [2020–2024 originals and receipts](../../lanes/g-ca-major-importer-evidence/README.md)
- [2012–2019 originals and receipts](../../lanes/g-ca-major-importer-history/README.md)
- [Geography originals and receipts](../../lanes/g-ca-major-importer-geography/README.md)
- Publisher: Innovation, Science and Economic Development Canada, Canadian Importers Database; [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

Build from the reviewed receipts with `node scripts/build-ca-major-importer-view.mjs . src/ca-major-importer-view.json`. Add `--check` to compare bytes without rewriting. The list view does not fetch raw source files at runtime. Links open the original publisher file; the displayed sheet and row show where to verify the fact. The Trade semantic registry fixes the report grain and source-row keys. Test as a separate report from the FDA role, refusal and historical archive scopes.

[Exact annual category-dictionary audit](../../lanes/g-ca-major-importer-descriptions/README.md): 98 exact labels and three unavailable labels. The reader matches only the same code, width and year and preserves the publisher's exact text and locator. A category name is not a Stago product identification.
