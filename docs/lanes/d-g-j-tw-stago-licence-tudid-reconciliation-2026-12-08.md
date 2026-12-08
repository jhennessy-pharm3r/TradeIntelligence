# Taiwan FDA licence and device register reconciliation for Stago

The [TFDA licence export](https://data.gov.tw/dataset/9576) and [Taiwan UDI export](https://data.gov.tw/dataset/151955) serve different purposes. This bounded snapshot selects the two exact manufacturer-name strings **DIAGNOSTICA STAGO** and **DIAGNOSTICA STAGO S.A.S.** (case-insensitive, outer whitespace ignored). It does not claim all affiliates, all licence holders, or complete company coverage. No affiliation is inferred from a trade name.

| Snapshot observation | Count and grain |
| --- | --- |
| Licence export | 105,262 logical data rows. The selected manufacturer names match 119 rows across **60 distinct licence keys**. The extra rows remain visible; do not count them as separate permits or operating sites. |
| Cancellation / expiry fields | **15** of the 60 keys are marked cancelled. **45** have a blank cancellation field; 41 of those print an expiry date not earlier than December 8, 2026 and four print a past date. These are recorded fields, not an independent current authorization determination. |
| Taiwan UDI export | 691,565 logical data rows. An exact licence-number join finds **84 distinct licence/basic-DI pairs across 44** of the 60 licence keys. **16** of the selected licence keys have no exact match in this UDI snapshot. This is not proof that no UDI exists. |
| Exact REF 00662 | UDI logical row 232103 identifies basic DI **03607450006629** and model **00662** against Taiwan permit **029598**. The licence register has two source rows, 66676 and 66677, not two licences. |

All six licence keys in the [older instrument reader](../../lanes/d-j-tfda-instruments/runtime.json) recur in this snapshot. Together they account for 12 of the 119 register rows and 15 of the 84 UDI pairs. Do not add the six older keys to the 60, replace the archived provenance, or promote 15 pairs into 15 extra licences.

## Exact REF 00662 role and location limits

The licence register names **成信新貿易股份有限公司** (business ID **86940208**) in its **applicant** field and **DIAGNOSTICA STAGO S.A.S.** as the named manufacturer. Rows 66676 and 66677 contain, respectively, the Asnières-sur-Seine and Taverny filed manufacturer addresses. Taverny has separate QSD reference **QSD4951** in this snapshot; the Asnières QSD field is blank. Do not collapse the rows or determine from this which physical site made affected units. The permit lines state July 26, 2017 issuance, July 26, 2027 expiry and no cancellation value; that is a dated register reading. The review-document field does not identify a customs entry.

The separately published [2025](https://www.fda.gov.tw/TC/siteListContent.aspx?id=49657&sid=4275) and [2026](https://www.fda.gov.tw/tc/siteListContent.aspx?id=50785&sid=4275) Taiwan FDA notices use the same product/permit identifiers and give dated affected-import aggregates. The applicant and locally named corrective-action company match by printed identity; neither proves the customs importer of record, per-lot import counts, shipment route, year-wide trade totals, regular operation, or delivery between facilities. No procurement, distributor, partner or supplier relationship is inferred for the other licence rows.

## Provenance and reproduction

Taiwan Food and Drug Administration data on the Government Open Data Platform, [licence 9576](https://data.gov.tw/dataset/9576) and [TUDID 151955](https://data.gov.tw/dataset/151955), under [Government Open Data License v1.0](https://data.gov.tw/license). Retrieved twice 2026-12-08 UTC through the platform's [licence CSV](https://data.fda.gov.tw/data/opendata/export/68/csv) and [TUDID CSV](https://data.fda.gov.tw/data/opendata/export/197/csv) links. The two ZIP pairs matched byte for byte. The [receipt](../../lanes/tw-stago-licence-tudid-20261208/receipt.json) pins the whole archives and members. Record numbers are logical data rows after the header, not physical line numbers for multiline fields. The [source projection](../../lanes/tw-stago-licence-tudid-20261208/source-projection.json) selects only named administrative fields alongside logical ordinals, without clinical text, contact details, applicant mailing addresses or bulk original archives.

With the two archives stored as `register.zip` and `tudid.zip`, run `python -B lanes/tw-stago-licence-tudid-20261208/replay.py CAPTURE_DIRECTORY`. The read-only default verifies the pins and deterministic projection. This change supplies supporting source evidence only; no shipped runtime, count, export or regulatory conclusion is changed.
