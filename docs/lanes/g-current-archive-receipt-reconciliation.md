# G/I: FDA archive coverage reported by the current ImportDemo vintage

Source-only reconciliation for the data-acceleration directive. Pinned public ImportDemo [ea81fd5](https://github.com/jhennessy-pharm3r/ImportDemo/commit/ea81fd570c6f4cadd8531dc827f17dcda5f76f5b), observed as main during this review; [d9f53ce](https://github.com/jhennessy-pharm3r/ImportDemo/commit/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf) is the historical [67-receipt comparator](g-shipment-upstream-reconciliation.md), not current coverage. Eight immutable Git objects pinned by locator, length and full digest in the [replay receipt](../../lanes/g-current-archive-receipt-reconciliation/receipt.json). All are publications from the same project, not independent regulator corroboration.

| What the replay checked | Result |
| --- | --- |
| Listed archive periods, 2016-01 to 2026-10 | 130 |
| Months with an upstream whole ZIP SHA-256 and member receipt | 128 month receipts / 128 distinct whole digest strings |
| Missing receipt months | 2021-07 and 2025-03 remain unknown, never zero |
| Change since prior comparator | 61 new received months; existing 2026-10 gained whole ZIP hash |
| Member-level report | 556 member receipts / 555 distinct compressed and 555 distinct uncompressed digest strings |
| Upstream archive-scoped line totals | 618,060,224 scanned, 13,239 selected by manufacturer FEI, 2,257 separate manufacturer-name review; 1 rejected source row reported |
| Name review and a separate older registry check | 30 distinct candidate FEI keys, disjoint from 10 selected FEI keys. Older 22-key registry check covers only those 22 and found no exact registration rows in that check; 8 untested by that review |
| Independent FDA original checks / accepted lines | 0 checked / 0 accepted by this project in this lane; all 130 independent observed counts are null |

The complete month × ZIP matrix reconciles every upstream archive count with member subtotals and the parallel ImportDemo audit. Adjacent October and November 2024 archives each report a member whose compressed and uncompressed digest, CRC, byte lengths and counts agree under different internal names. Each occurrence accounts for 1,351,782 scanned rows, 35 manufacturer-FEI-selected lines and no name-review lines in its archive. The overall figures are published **archive-scoped sums with known repeated payload**, not unique entry/document/line counts. Do not subtract the overlap and market an inferred total: this check cannot rule out different-byte record overlap or certify the original line keys. The previous 67 months agree on shared member keys, byte lengths and three count fields; the unchanged standalone January 2016 / October 2026 metadata need not carry the newer whole-archive hashes, and cannot independently corroborate them.

Manufacturer-FEI selection is an upstream reported count by its configured FEI set, **not TradeIntelligence establishment, site or trade evidence**. The 2,257 lines in the name-review group are not selected FEI lines or confirmed identities; neither cohort indicates current ownership, operations, an importer of record, product, ingredients, partner, origin or destination, a route, rate or unique shipment. Only the manufacturer FEI dimensional sums were reviewed; no product/origin bins, entity identifiers, names, raw rows, underlying line locators, or technical fields were copied or projected. The public ImportDemo comparison is not a blanket reuse licence for underlying data. Only reported facts and digests are carried. Known denied official originals were not re-probed and no new data-access path was used.

## Replay and future reader contract

```sh
lane=lanes/g-current-archive-receipt-reconciliation
python -B "$lane/replay.py" "$IMPORTDEMO_PINNED_CHECKOUT" --check "$lane/receipt.json"
IMPORTDEMO_PINNED_CHECKOUT="$IMPORTDEMO_PINNED_CHECKOUT" python -B -m unittest discover -s "$lane" -v
```

Use a read-only Git checkout that already contains both pins. The parser fails closed on altered pins, field duplicates, missing/duplicate period keys, unsupported status, unexpected digest overlap, and candidate promotion. Future calendar adapter input: exact ordered `months` matrix, `upstreamReceiptState` union (`upstream_hash_reported` or `unknown`), positive archive bytes and 64-digit upstream checksum only for reported months, independent state always `not_replayed` with null counts. A minimal UI projector would keep month, upstream state and separately labelled scan/selection counts, overlap warning and pinned audit; no geography join, canonical findings, case export or company map layers. No runtime change in this tranche. Original replay admission requires a legitimately accessible first-party archive, independent integrity and exact per-line/role controls; access remains a distinct gate.
