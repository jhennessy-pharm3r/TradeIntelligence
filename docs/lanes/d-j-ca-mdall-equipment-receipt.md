# D/J — Health Canada MDALL equipment receipt

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7330826270) · `dot/ca-mdall-equipment-receipt` · main `17f7f537b2870c7c96292714d0dc1a11df0b1b7f`. Source-only; no app, source register, search, projections/pins, stage or deployment edits.

## Authorities, scope and outcomes

Sources: Health Canada's [MDALL API Guide](https://health-products.canada.ca/api/documentation/mdall-documentation-en.html), [Open Government dataset record](https://open.canada.ca/data/en/dataset/c801a084-210b-4cd2-8513-26a00b66eb6f) and [Open Government Licence – Canada](https://open.canada.ca/open-government-licence-canada). Health Canada — Medical Devices Active Licence Listing. **Contains information licensed under the Open Government Licence – Canada.** Product and company names are factual source identifiers as filed, not endorsement or marks transferred for reuse. Personal/company address or contact fields, unrelated candidate names, full biographies, device-use details and raw response files are not redistributed.

The two exact-phrase MDALL device-name queries for `STA R MAX 3` and `STA Compact Max 3` each returned a valid **empty JSON array**. MDALL defines a substring name search, so this is only a captured negative for those requests, not proof the products are absent, unlicensed, unavailable or incompatible. For a positive cohort, used **STA R MAX** and **STA COMPACT MAX**, previously seen exact equipment names, as discovery tokens only. No other market supplied an identifier or crosswalk.

The exact company endpoint identifies **103099 · DIAGNOSTICA STAGO SAS**. All four exact parent licences cite that same MDALL company identifier. This is the company in the regulator's licence-company field, not independent observation of a physical manufacturer, production site, ownership or another company's authorization. The two positive name queries returned **seven rows**; **four exact tuple rows** were accepted and **three** near-name rows excluded. The independently retrieved archived name result is corroboration, not a fifth observation. Every selected result is traced with its exact raw URL/hash, zero-based result row or root object locator, and separate corroboration. [Receipt JSON](../../lanes/d-j-ca-mdall/receipt.json) pins **16** response files captured **2026-12-02 00:40:49–00:42:59 UTC**, including all original byte sizes and SHA-256. Device dates below are as filed, not the collection timestamps.

| MDALL parent licence | Internal device ID | Device name as filed | Device added | Device removed | Identifier rows |
| ---: | ---: | --- | --- | --- | --- | ---: |
| 14320 | 1007616 | STA COMPACT MAX | 2019-01-04 | Not shown | 2 |
| 14329 | 591477 | STA COMPACT MAX | 2013-07-31 | Not shown | 3 |
| 69138 | 812253 | STA R MAX | 2015-12-31 | 2017-03-29 | 2 |
| 97027 | 812253 | STA R MAX | 2020-01-06 | Not shown | 2 |

Four licence–device records, three distinct internal device IDs, nine separate identifier rows, seven distinct literal identifier strings. The two `STA COMPACT MAX` rows share two identifier strings but differ by exact licence and device ID; do not collapse them or infer identifier provenance outside MDALL. The two `STA R MAX` observations share device ID `812253` but have different parents/dates. The single-object device ID response corroborates `97027` only. The older `69138` observation is independently corroborated by the archive-filtered name request plus its exact licence, separately dated identifier rows and the originating name row. A removal or missing removal on the device or identifier is not a licence cancellation or a current company-wide conclusion. No continuity, substitution, transfer or reuse is inferred across parents.

## Exact replay and field boundary

The allowlist retains the company's ID/name, licence number/name and dates, device trade name/internal ID and dates, and each exact licence–device–label-identifier/date tuple. `first_licence_status_dt` is first issue at licence grain, `first_licence_dt` is separate device or identifier addition, and each `end_date` belongs only to the source row it appears on. All four captured licence records have MDALL `last_refresh_dt` **2026-11-30**; that is neither capture date nor a status conclusion. A null date is missing as returned, not proof of continuing permission. Individual licence status/risk class, business/personal addresses, raw results and near-match details are not included. A label identifier here is not a proven FDA/National UDI, external commercial REF, import clearance or equipment shipment.

```sh
python -B lanes/d-j-ca-mdall/replay.py
python -B lanes/d-j-ca-mdall/replay.py --originals /path/to/captured/json
python -B -m unittest discover -s lanes/d-j-ca-mdall -v
node --test tests/ca-mdall-equipment-receipt.test.mjs
```

Fresh and cached checks replay the exact projected facts; mutable endpoints must fail on a changed digest, even if a matching name remains. Offline tests exercise company/licence mismatch, missing/near-name and Max 3 negative control drift, crossing the archive and single ID responses, wrong pair/duplicate identifier, dates, field allowlist and byte drift. No product materials, procedures, treatment, device operation, legal availability/authorization, shipment, site or cross-market identity is assessed. Any later reader or intentionally wider name/incidence check is separate; do not use this result as portfolio coverage.
