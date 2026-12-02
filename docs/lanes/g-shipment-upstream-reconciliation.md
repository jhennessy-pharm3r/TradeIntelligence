# G/I: Reconcile the frozen Shipment Details receipt universe

[Master issue claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7356200684) · `dot/g-shipment-upstream-reconciliation` · [Machine receipt](../../lanes/g-shipment-upstream-reconciliation/receipt.json).

This is a source-only reconciliation of **what ImportDemo reports** about FDA Shipment Details archive coverage. It is not original FDA corpus ingestion, new first-party coverage, or a company trade finding. The prior [calendar replay](gk-trade-coverage-batch.md) validated a single receipt object and made a minimal month-level runtime projection. This check independently reconciles two pinned upstream summaries and 291 member-count subtotals, tests two separate public boundary receipts, and supplies a full 130-month machine eligibility register. All four input objects are ImportDemo outputs; agreement is not independent regulator corroboration. No raw files, underlying line identifiers, country/FEI/product keys, identified company observations or origin relationships were copied into this project.

## Exact checked scope

| Check | Result |
|---|---:|
| Frozen listed archive months, January 2016–October 2026 | 130 |
| Upstream-reported whole ZIP and member receipts | 66 |
| Upstream-reported members only (October 2026) | 1 |
| Listed months without any verified upstream receipt at pin | 63 unknown |
| Upstream member receipts / distinct compressed and uncompressed digest strings | 291 / 291 each |
| Distinct bare member-name strings across the vintage | 59; repeated names are not a global key |
| Upstream reported all-industry source rows scanned | 248,068,055 |
| Upstream selection categories, kept distinct and unadmitted | 7,679 manufacturer-FEI-selected source lines; 1,164 name-review source lines |
| FDA original months or source lines acquired by this review | 0 independent replays / 0 admissions, not zero underlying activity |

Every receipt month agrees across the two upstream summaries on scanned, FEI-selected and name-review line counts. Each member-count subtotal rolls to its exact archive month; no duplicated compressed or uncompressed digest string was observed. CRC strings are recorded as receipt quality metadata, not proof of cryptographic identity or firsthand decoding. One October member-only statement has no whole-ZIP digest in either summary. Aggregate bin cardinalities (186 / 346 / 1,742) are views of the **same** 7,679 FEI-selected upstream lines; their sums matched by month and must not be added. The machine receipt contains only bin counts, not the values or records in those dimensions. Nothing independently identifies a physical shipment, company transaction, origin, route, partner, product classification, customs importer or refusal rate.

All four exact public comparator objects have separate pins by byte length and SHA-256 at ImportDemo `d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf`. The January 2016 standalone and embedded snapshots are **different metadata objects**: they agree on source, declared archive bytes, shared member receipt fields and counts; the embedded version has extra receipt-processing fields. October agrees on the same checked fields. Neither control is a replay of original FDA bytes. No supplied private data, no copying of publisher source tables, no raw company lines.

## Replay and stop conditions

[#5](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/5), [#12](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/12), [#13](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/13) and [#14](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/14) remain historical open PR references. Their relevant refusal replay/report/display milestones already have subsequent implementation and reviews on main; they are not new Shipment Details inputs and are not predecessors to merge with this lane. Current live Eurostat and Atlas remain separate context and display work.

```sh
lane=lanes/g-shipment-upstream-reconciliation
python -B "$lane/replay.py" "$IMPORTDEMO_PINNED_CHECKOUT" --check "$lane/receipt.json"
IMPORTDEMO_PINNED_CHECKOUT="$IMPORTDEMO_PINNED_CHECKOUT" python -B -m unittest discover -s "$lane" -v
node scripts/build-shipment-receipt-calendar.mjs --check "$IMPORTDEMO_PINNED_CHECKOUT"
```

Replay uses checked immutable Git objects only. It fails closed for a shifted pin/period, duplicate month or member digest, wrong locator, different counts, mismatched boundary or dimensional bin and unknown state that would become a number. The ledger records `not_replayed` and null independent observed counts for all 130 months. It changes no display, canonical release, exports, workflow or Pages artifact.

The documented original access barrier remains: the previously recorded official Shipment Details 403 route/member and the separate national refusal ZIP 404 gaps were **not** retried. An official catalogue check found no newly documented authorized no-key Shipment Details original download; other FDA documentation, refusal rows and market aggregates are different scopes. Reopen only on legitimately accessible, rights-reviewed first-party original bytes for one frozen archive. Document exact ordinary access and hashes, verify original format/member/CRC and record counts, deduplicate at source entry/document/line grain, then verify a dated identity and source-stated role (if needed) before admitting a separately scoped result. An archive-coverage receipt, forecast of availability, or quoted upstream line-selection total is not enough.
