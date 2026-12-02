# K/I: Canadian equipment import values by reported origin

[Master issue claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7358297772) · `dot/ca-cimt-bilateral-equipment` · [Pinned receipt](../../lanes/k-i-ca-cimt-bilateral-equipment/receipt.json).

Statistics Canada’s official [CIMT customs-basis imports](https://open.canada.ca/data/en/dataset/2909a648-5753-4924-878a-b069392d9cde), fixed captured 2024 and 2025 archive bytes. This is **Canadian national market context by reported country of origin**, not company trade. Two exact equipment categories (901811 and 901812, as the archive dictionary names them) and two origins (Germany and France) yield 96 month × category × origin slots. **95** values are present and positive; **one**, French-origin 901811 in November 2024, has no selected row and remains unknown, not zero. **7** complete-year sums are calculated; the corresponding 2024 annual value stays null. No combinations or rankings with any other geography, year or category.

The original HS6 member is at origin × province/territory of clearance grain. Canadian national values in this receipt are **derived sums of the published clearance rows**, not a quoted national table. The selected rows are disjoint at that key; no Canada subtotal or U.S. state column entry was counted. The second original member (HS10) sums to the same value at each of the **215** checked clearance cells, 111 in 2024 and 104 in 2025. This is a consistency check within the same publisher/archive, not a second independent observation. No individual province rows or HS10 values are republished.

| Publisher archive | HS6 member | HS10 check member | Selected input rows and national observations |
|---|---|---|---|
| 2024: 81,564,708 bytes; HTTP Last-Modified 2026-02-19 UTC; codebook label 202512 | `ODPFN015_202412N.csv` | `ODPFN014_202412N.csv` | 111 HS6 / 134 HS10 → 47 observed monthly combinations |
| 2025: 86,840,318 bytes; HTTP Last-Modified 2026-11-04 UTC; codebook label 202609 | `ODPFN015_202512N.csv` | `ODPFN014_202512N.csv` | 104 HS6 / 122 HS10 → 48 observed monthly combinations |

Two separately captured archive snapshots, not first-issued monthly vintages, the same revision date or current estimates. Archive timestamps, dictionary code dates and reference months have different meanings. Even the same HS6 code can have a publisher-specific label or methodological scope; Canadian descriptions are preserved as filed. The [Statistics Canada reference guide](https://www150.statcan.gc.ca/n1/pub/13-605-x/2025001/article/00003-eng.htm) documents origin (not country of export/shipping), province of clearance (not final destination), nominal Canadian dollars and customs-basis **FOB** at the place of direct shipment. That basis excludes onward freight/insurance and duties. No routes, prices of particular transactions, duty decisions, quantities, companies or relationships. Do not equate these Canadian dollar clearance sums with Eurostat's revised extra-EU current-price EUR **CIF** observations or U.S. FT900 end-use statistics.

**Attribution and reuse:** Statistics Canada, Canadian International Merchandise Trade Web Application (CIMT), original import archive members and dictionaries with exact dates and locators. The open catalogue designates these resources under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada/); terms were checked via official Government of Canada indexed text. The direct terms response did not return admissible original bytes and is not pinned. Only bounded numerical analysis and necessary descriptive scope are distributed, not raw responses, quantities, full dictionaries or other commodity records. No endorsement is implied.

## Replay

Ordinary public GETs are the two ZIPs, catalogue and reference URLs in the [receipt](../../lanes/k-i-ca-cimt-bilateral-equipment/receipt.json). Keep originals outside the repository. The replay verifies whole-archive sizes and SHA-256s, exact member paths/hashes/CRC, full streaming CSV coverage, selected dictionaries, date range and key uniqueness, the same-archive cross-check, and annual missingness. A changed publisher ZIP is a separately reviewed vintage, not silent substitution.

```sh
lane=lanes/k-i-ca-cimt-bilateral-equipment
python -B "$lane/replay.py" "$CIMT_ORIGINALS" --check "$lane/receipt.json"
CIMT_ORIGINALS="$CIMT_ORIGINALS" python -B -m unittest discover -s "$lane" -v
```

No runtime, credential, workflow or Pages changes. If independently accepted, a separate context-only reader could expose country and category facets without joining to company evidence or sharing a scale or timeline with the other series. No Shipment Details archive was retried or inferred.
