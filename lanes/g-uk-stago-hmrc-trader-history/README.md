# Earlier HMRC Stago UK commodity listings, 2016–2024

This historical source receipt screens the public [HMRC archive of named importers and exporters](https://www.uktradeinfo.com/trade-data/latest-bulk-data-sets/bulk-data-sets-archive/) for the independently identified **DIAGNOSTICA STAGO UK LTD** (Companies House 05335357, HMRC trader 96435). It retains only exact company rows (which also match the registered postcode in the checked sources), original month members and row locators. The 2025–2026 snapshot is separate; combine only like-grained non-overlapping direction/month periods and keep the publisher coverage breaks visible.

| Data year | Import month-and-category listings | Export month-and-category listings |
| --- | ---: | ---: |
| 2016 | 0 | 0 |
| 2017 | 1, plus a shorter unresolved code token | 0 |
| 2018 | 3 | 0 |
| 2019 | 3 | 1 |
| 2020 | 1 | 0 |
| 2021 | 0 | 6 |
| 2022 | 81 | 12 |
| 2023 | 70 | 14 |
| 2024 | 81 | 16 |

**Measure:** 240 exact eight-digit import category-month pairs (54 distinct code strings; 44 months with supplied rows) and 49 export pairs (25 distinct code strings; 26 months with supplied rows). Not shipments, routes, values, quantities, counterparties, confirmed product identities, or evidence of no trade in months with no matching public row.

**Coverage change:** The archive describes import files through 2021 and export files through 2020 as covering trade with non-EU countries only. From 2022 for importers and 2021 for exporters it also includes Great Britain traders in EU goods. The 2022 jump is not comparable across that coverage break; it cannot measure trade growth. Individual named rows do not reveal EU/non-EU route or counterparty.

**Original checks.** Twenty-one ZIP archives were retrieved twice and matched, with 216 direction-month members reviewed. Of 11,646,466 raw company rows, six nontarget source rows were quarantined (invalid or missing dates); 11,646,460 valid-dated source rows were screened, and 19 unrelated substring hits were excluded without treating a name resemblance as corporate evidence. The 2017 December Stago company row (importers1712.txt row 5436) lists both eight-digit 90278099 and the shorter token 30; only the eight-digit value is counted above. The short token is retained as unresolved and is not interpreted as a tariff classification. Certain 2016–18 filenames include an extra dot; the original filename is preserved and rows are read against their specific month.

See [archive pins](pins.json) and each annual receipt in this directory. Replay with python -B lanes/g-uk-stago-hmrc-trader-history/replay.py ORIGINAL_ZIP_DIRECTORY. No raw ZIP, unrelated company names or street addresses are included. Source only, no public app change.

Source: HM Revenue & Customs, UK Trade Info. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) and [HMRC terms](https://www.uktradeinfo.com/terms-and-conditions/).
