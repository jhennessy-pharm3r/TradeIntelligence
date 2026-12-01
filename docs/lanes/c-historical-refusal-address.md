# C: Historical manufacturer address on a scoped FDA refusal line

This is a source-only supplement to the **existing** refusal observation `fda-refusal-line-ca5a98fe036e92e7ea23`. On April 21, 2026, the FDA line reports manufacturer **Tcoag Ireland Limited**, exact FEI **3009022753**, with address fields **Southern Cross Road** (line 2 blank), **Bray**, **Co. WICKLOW**, **IE**. The existing release already shows the date, FEI, manufacturer name and product code; the source address is the new observation field. It comes directly from the refusal CSV, not the ImportDemo seed or a present-day company address. The composite key is independently re-hashed to the existing opaque observation ID. No additional refusal, registration, or operating-site event is counted.

The [official FDA legacy refusal data](https://www.accessdata.fda.gov/scripts/ImportRefusals/index.cfm) were replayed across four pinned original archive groups: 2002–06, 2007–10, 2011–13 and 2024–present. The four originals total 393,113 logical records; exactly one reported manufacturer FEI match for 3009022753, and zero for 3002806856 **within those four files**. The positive is [FDA 2024–present ZIP](https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2024-present.zip), `REFUSAL_ENTRY_2024-Oct2026.csv` data record 50318, physical line 50319 at record end, member CRC32 `87d108f3`, ZIP SHA-256 `3600b9473c27352272a1abb58593331681cda5f3bf6260fdd5438212e33b164a`. Archive groups 2014–18 and 2019–23 are not part of the replay. This is not a company or full national history and cannot establish an absence of refusals.

Both FEIs remain unresolved in the [separate FDA weekly registration snapshot](c-fda-identity-receipt.md). A manufacturer address as reported in a dated refusal record is not a registration or present activity, ownership, approval, independently verified facility location, importer-of-record identity, or a shipment. Do not merge FEI 3009022753 with registered 3008386529 despite the similar company name and address. 3002806856 was not independently linked to a new historical primary FDA record in this review. [FDA Inspections](https://datadashboard.fda.gov/ora/cd/inspections.htm) returned HTTP 403 from this environment; two bounded exact openFDA device-recall queries using `firm_fei_number` returned HTTP 404. Those access/query observations are not evidence of an absent inspection, recall, or registration.

```sh
python -B lanes/c-historical-refusal/replay.py --originals <directory-with-four-FDA-ZIPs>
# Or acquire the same four official files and require the pinned hashes:
python -B lanes/c-historical-refusal/replay.py --fetch-official
python -B -m unittest discover -s lanes/c-historical-refusal -v
```

No entry numbers, contacts, archive copies, raw entry references, alternate identity joins, or runtime changes. Neither current weekly status nor trade analytics are updated.
