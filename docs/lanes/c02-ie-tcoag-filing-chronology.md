# C02 — TCOAG IRELAND LIMITED public CRO filing chronology

**Source-only.** Ireland's Companies Registration Office supplies a financial-statement **submission index**, with one exact record for **TCOAG IRELAND LIMITED, CRO 482053**, in each of three selected year-labelled resources. It is separate from the existing [formation/name history](b-i-ie-tcoag-cro-history.md), Bray planning/address evidence, and the separate UK entities. Only the official registry's exact company number was used for filtering; exact name, period resource and submission number then passed validation.

| CRO resource year label | Submission number | Accounts-to field | Submission effective field | Submission received field |
| --- | --- | --- | --- | --- |
| 2022 | SR1988935 | 2022-12-31 | 2023-09-29 | 2023-11-07 |
| 2023 | SR4077403 | 2023-12-31 | 2024-09-30 | 2024-11-25 |
| 2024 | SR6906339 | 2024-12-31 | 2025-09-30 | 2025-10-10 |

The three source clocks are distinct fields, captured as midnight timestamps with no offset and retained verbatim in the [machine receipt](../../lanes/c02-ie-tcoag-filing-chronology/receipt.json). The table shows only their calendar dates. A CRO submission-effective field is not an ownership, merger/disposition or operating event; receipt is not document signature, approval or official publication. No statement bodies, line items, people, contact information, licensed grant, ownership, exact physical sites, chronology of operations, customers, shipments, or partner edges are established. This is three exact indexed filings across the three reviewed publisher resources, not all possible accounts or an assertion of absence in later periods.

## Exact replay, rights and scope

Source: **Companies Registration Office (Ireland), Financial Statements**. Contains Irish Public Sector Data licensed under a [Creative Commons Attribution 4.0 International licence](https://creativecommons.org/licenses/by/4.0/). The [official resource catalogue](https://opendata.cro.ie/dataset/financial-statements) expressly applies CC BY 4.0; its first-party package response binds the licence and exact eligible year resources. These queries select six administrative fields only and omit even PDF filenames, which are unnecessary for this evidence.

Both normal anonymous capture passes on **2026-12-04 UTC** included the same catalogue plus three exact queries: **eight HTTP 200 responses, four byte-identical pairs**. Exact original URL, byte count, digest and locator are pinned in the receipt. Original captures stay outside Git; no PDFs, raw data, or runtime additions. A change to issuer licence, a mismatch, or a new source vintage requires review rather than a silent re-pin.

```sh
lane=lanes/c02-ie-tcoag-filing-chronology
python -B "$lane/replay.py" "$CAPTURE_A"
python -B "$lane/replay.py" "$CAPTURE_B"
CRO_FILING_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```
