# B/I — Irish CRO name history for company 482053

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7331322375) · branch `dot/ie-tcoag-cro-history-receipt` · main `8e13ab7e975a6f7062c01914785bd9b6f0a27587`. Source-only. No application, releases, other repositories, status ledger, shared pins, staged build or deployment edit.

## One named corporation, two exact dated source records

- The [Companies Registration Office Gazette](https://cro.ie/wp-content/uploads/2024/04/CN_30APR10_E.pdf.pdf#page=3), **physical and printed page 3**, name-change registrations, **right-hand table, row 1**, records company number **482053** changing from **DSB HEMOSTASIS LIMITED** to **TCOAG IRELAND LIMITED**. The date of registration of this name change is **23/04/2010**. The table's report window is **23–29 April 2010**; the printed Gazette issue date is **30 April 2010**, not the registration date.
- The [CRO Company Records public archive](https://data.gov.ie/dataset/companies/resource/3fef41bc-b8f4-4b10-8434-ce51c29b1bba) is downloadable without an account or payment. The exact `company_num=482053` occurs once in the UTF-8 member, **logical record 678546 including header** among **829,421 data records**. The row's `company_name` is exactly **TCOAG IRELAND LIMITED**, `company_reg_date` is **2010-03-15**, and `company_name_eff_date` is **2010-04-23**. This matches the Gazette on the exact number, new name and name date, while keeping company registration and Gazette issue dates distinct. These are fields in the captured register, not a determination about legal status now. No same-string results under another company number occurred for either literal in this single snapshot; exact number, not a name match, controls selection.
- This receipt supplies a **registered name-change event**, not an acquisition, transfer, entity formation under the new name at a particular phase of a transaction, parent/beneficial owner or physical facility event. The separately published Trinity seller disclosure describes a scoped coagulation-business transaction; Stago's 2010 group milestone is a separate, year-level corporate narrative. Neither is used to derive or date this CRO name change, and this receipt does not corroborate asset transfer, group ownership, country of operations, FEI or a site. No persons, ownership, office addresses, status or third-party records are retained.

## Originals, dates and reuse

[Exact source receipt](../../lanes/b-i-ie-tcoag-cro-history/receipt.json) records the URL, byte count, capture time and SHA-256 for each public original, independently downloaded twice on **2026-12-02 UTC**:

| Source | Bytes | SHA-256 |
| --- | ---: | --- |
| Gazette PDF | 1,120,030 | `93a2c54cdd2556c33fb1b24bd629320f6b87d5bb4095afd5bdf40dfa236a2522` |
| CRO Company Records ZIP | 47,739,425 | `ae1990e956ff1e8024e5450212861bced0269b67b35dbc26d6fc1508ebe18555` |
| CRO dataset metadata (package response) | 4,467 | `970d714bab63ad3ebf1e210edd44976c1ec4c98810ae010b48961221c34c4ee5` |

The ZIP contains one exact `companies.csv` member (194,603,455 bytes; CRC-32 `2be7dbb8`; SHA-256 `e819ca0f7a33a77838d3a02b770867fa315de8be3423ba6da89b4dc4c5672977`). Its as-stored ZIP packaging time is **2026-11-17 04:12:34** without a declared timezone. The CRO resource catalogue's last-modified field is separately recorded as **2026-11-17T04:00:49.338327** without a declared timezone. Neither timestamp is a company date or proof of the registry's present status; capture UTC is separately pinned.

Source: **Companies Registration Office (Ireland), Company Records**. Contains Irish Public Sector Data licensed under a [Creative Commons Attribution 4.0 International (CC BY 4.0) licence](https://creativecommons.org/licenses/by/4.0/). The [first-party dataset metadata](https://opendata.cro.ie/api/3/action/package_show?id=companies) itself binds that licence to the exact ZIP resource. For the Gazette, the [CRO publication index](https://cro.ie/publications/cro-gazette/) establishes source family, and its [copyright notice](https://cro.ie/website-information-resources/copyright/) is separate. Only the single row's factual names/number/dates and locator are retained, with CRO acknowledgment. The Gazette is not asserted to have the Company Records CC licence, and no original file, page image, bulk data or literary document content is redistributed.

## Exact replay

Requires Python 3.11+, Poppler `pdftotext`, curl (for online retrieval only). The Gazette parser verifies the issue header, printed page, date window, right-hand column headings, exact row number and wrapped prior/new names at the same coordinate bands. The package checks original bytes before scanning and streams the CSV member rather than publishing it. Tests reject misplaced Gazette anchors, wrong date/section/number, same-name-only alternatives, duplicate company IDs, collapsed date fields, incorrect reuse metadata and changed source bytes.

```sh
python -B lanes/b-i-ie-tcoag-cro-history/replay.py
python -B lanes/b-i-ie-tcoag-cro-history/replay.py --originals /path/to/three/exact/captures
python -B -m unittest discover -s lanes/b-i-ie-tcoag-cro-history -v
node --test tests/ie-tcoag-cro-history-receipt.test.mjs
```

Public endpoints may roll to a different snapshot; digest drift needs separate review, not a new inferred identity or date. Any app reader or linking to other corporate sources is a separate evidence gate.
