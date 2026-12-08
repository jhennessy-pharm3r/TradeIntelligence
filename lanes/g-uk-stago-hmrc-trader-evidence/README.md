# UK monthly customs-code listings: Diagnostica Stago UK Ltd, January 2025–September 2026

## What HMRC reported

[Companies House](https://find-and-update.company-information.service.gov.uk/company/05335357) prints **DIAGNOSTICA STAGO UK LTD**, company 05335357. HMRC's public trader directory independently returns the exact name at trader ID **96435** ([exact identity receipt](identity.json)). All 29 selected original bulk rows matched both the exact company name and Companies House registered postcode. No address fields are carried forward, and a postcode comparison is not proof of operating or shipping location.

The [archived originals](https://www.uktradeinfo.com/trade-data/latest-bulk-data-sets/bulk-data-sets-archive/) cover all of 2025 and January–August 2026; the [separate September release](https://www.uktradeinfo.com/trade-data/latest-bulk-data-sets) covers September 2026. All eight ZIPs were independently downloaded twice and matched exactly. Across 42 direction-month files, 3,356,872 readable company rows were screened, 13 nontarget near-name rows were excluded, and one nontarget row in importers2504.txt (row 29481) was quarantined because its month field and category codes were empty.

| Publisher months | Import category-month rows | Export category-month rows |
| --- | ---: | ---: |
| 2025 | 72 | 7 |
| January–September 2026 | 46 | 4 |

Across both periods, 118 exact import month/code observations cover 28 distinct eight-digit code strings, and 11 exact export observations cover six distinct strings. The company appears in every import month and in eight export months. The other reviewed export months contain no exact company entry, not evidence of no exports. Codes 38221900 and 90279000 appear in all 21 import months. September 2026 has one exact company row, at importers2609.txt row 11902, with five code strings.

Do not combine these counts with ISED Canadian listings or FDA product-line observations. These are monthly public listings, not shipment counts, volumes, counterparties, routes, or evidence of a particular Stago product. Matching code strings in separate countries do not link the national company records.

HMRC's [published field specification](https://www.uktradeinfo.com/trade-data/latest-bulk-data-sets/bulk-data-set-export-and-import-technical-specifications/#importer-details) identifies the monthly company/category content. The API name search returned the exact trader ID, but the direct monthly trade queries tested returned HTTP 403. This receipt uses only the independently advertised original bulk publication for month/category observations. It does not claim an API trade replay. The lists are subject to HMRC public coverage, cutoffs, revisions and suppression. Do not infer whether an exact file row records EU or non-EU movement; the source fields do not state it.

[Verified original file pins](pins.json) · [normalized locator receipt](receipt.json). Replay: python -B lanes/g-uk-stago-hmrc-trader-evidence/replay.py ORIGINAL_ZIPS_DIRECTORY. Original files are not included. This is source-only, not a new public runtime dataset.

Source: HM Revenue & Customs, UK Trade Info. Contains public sector information licensed, where applicable, under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) and [HMRC terms](https://www.uktradeinfo.com/terms-and-conditions/). Only the exact matched corporate name, month/category source fields, evidence locators and a postcode-match flag are retained.
