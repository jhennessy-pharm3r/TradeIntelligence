# C03: Exact Stago archive aggregate parity and overlap bounds

Offline only. This tranche compares the existing Stago discovery cohort in the app
against exact pinned public **aggregate** metadata. It does not ingest origin data
from the FDA, use the source entry/document/line keys, or extend the existing
manufacturer archive period/ownership scope. It does not change the application,
build, release, source polling or query receipts.

- All 594 archive-month × manufacturer-FEI, 380 archive-month × reported-origin,
  and 3,061 archive-month × FDA-code bins agree exactly between the 4,094-bin
  runtime projection and the public upstream summary. Each view sums to the same
  **13,239 manufacturer-FEI-selected archive occurrences**, not three populations.
  The **2,257 name-review occurrences** remain separate; neither cohort establishes
  historical corporate identity. Recent FDA inventory metadata lists 131
  months; 128 have reviewed-upstream ZIP receipts, while July 2021, March 2025
  and November 2026 have no reviewed whole-archive observation. Filer activity
  and independent archive-observation counts remain unknown in this comparison.
- The October and November 2024 reviewed-upstream receipt reports a repeated
  member with **35 selected manufacturer-FEI rows per occurrence** (0 name
  review). The October and November aggregate counts are 120 and 106.
  Within the 26 matching full FEI × reported origin × FDA code × disposition bins,
  the sum of the per-bin minimum from both months is **83**. This is compatibility
  capacity, not observed duplicate rows. Conditional on the member’s 35 rows
  grouping identically in both months, a subset's lower bound is
  `max(0, 35 - capacity outside the subset)` and its upper bound is
  `min(35, capacity inside it)`. Consequently 20–35 repeated occurrences
  have reported manufacturer FEI **3003565434**, 29–35 have reported origin
  **FR**, and 23–35 have the source disposition **MPro Issued**. Do not add
  bounds across dimensions or infer specific underlying overlaps. No uniquely
  deduplicated result, physical shipment, product, actual origin or role beyond
  the source grouping is established. Keep both archive-scoped counts unchanged.
- The three historical exact FEIs absent from the bounded November 30 weekly
  FDA listing projection account for **2,193 occurrences in 127 distinct reviewed
  archive months**: FEI 3002806856 (628), 3005261996 (60), and 3009022753 (1,505).
  A current projection cannot erase a historic observation or establish a
  historical facility/owner. The existing weekly recheck had one quarantined
  row. These figures size the historical identity evidence gap, not present-day
  non-registration, cessation or incoming/filer trade.

Use the existing immutable public ImportDemo aggregate object at commit
`ea81fd570c6f4cadd8531dc827f17dcda5f76f5b:data/regulated/stago_import_audit.json`;
the size and digest appear in the [machine receipt](receipt.json), along with the
pinned local inputs. No raw row or raw archive input is required.

```sh
lane=lanes/c03-archive-marginal-overlap
python3 -B "$lane/replay.py" "$PINNED_PUBLIC_AGGREGATE_FILE" --check "$lane/receipt.json"
C03_AGGREGATE_SUMMARY="$PINNED_PUBLIC_AGGREGATE_FILE" python3 -B -m unittest discover -s "$lane" -v
```
