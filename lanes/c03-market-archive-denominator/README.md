# C03: Market and Stago archive denominator boundary

The [consolidation plan](../../DATA_CONSOLIDATION_PLAN.md) describes two distinct
FDA Shipment Details selections for August–October 2026. This offline receipt
checks whether their reported denominators refer to the same upstream members.
For each corresponding archive, all member names, compressed and uncompressed
SHA-256 values, CRCs, and scan counts agree at the pinned upstream vintage.
Original government ZIPs were **not** obtained or independently replayed here.

| FDA archive filename month | Member receipts matching | Shared rows upstream reports scanning | Market prefix-filtered occurrences | Stago selected manufacturer-FEI occurrences | Separate Stago manufacturer-name-review occurrences |
|---|---:|---:|---:|---:|---:|
| 2026-08 | 5 | 14,982,299 | 114,718 | 61 | 6 |
| 2026-09 | 4 | 12,173,907 | 87,729 | 51 | 7 |
| 2026-10 | 4 | 12,883,298 | 89,155 | 41 | 1 |
| Same 3 assessed archives | 13 | 40,039,504 | 291,602 | 153 | 14 |

The shared scan count is one denominator, not two datasets to add. These are
archive-scoped occurrences, not unique entry lines or shipments. Market uses
FDA industry prefixes 55, 56, 57, and 60–66. None of these 153 selected
historical manufacturer occurrences falls in that range, and no weighted
Market row in the three matching archives carries one of the ten selected
FEIs. This is a check of **these two pinned projections**, not absence of
company trade, industries or products generally. It does not link a device
decision, product, customs classification, legal origin, title or corporate
affiliate. Do not add the Market and historical selections into a new cohort.
The 14 name-review occurrences remain separate; actual filer-role scope is
unknown. This neither closes a missing archive month nor changes the runtime.

The [counts-only receipt](receipt.json) emits no source member identifiers,
selected manufacturer identifiers, FDA product codes or individual rows.
Existing reviewed-upstream facts trace to the U.S. FDA Shipment Details
public transparency source; see [FDA website reuse policy](https://www.fda.gov/about-fda/about-website/website-policies).
The upstream [pinned coverage metadata](https://github.com/jhennessy-pharm3r/ImportDemo/blob/ea81fd570c6f4cadd8531dc827f17dcda5f76f5b/data/stago/historical/coverage.json)
is separate from raw archives or row exports. Verify its reviewed bytes and
the existing packaged Market shards against the six exact SHA-256 pins. The
replay performs no network or source archive requests.

```sh
lane=lanes/c03-market-archive-denominator
python3 -B "$lane/reconcile.py" --coverage "$C03_MARKET_COVERAGE" --market-data "$C03_MARKET_DATA" | diff - "$lane/receipt.json"
C03_MARKET_COVERAGE="$C03_MARKET_COVERAGE" C03_MARKET_DATA="$C03_MARKET_DATA" python3 -B -m unittest discover -s "$lane" -v
```
