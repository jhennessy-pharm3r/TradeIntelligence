# C03: Weekly FDA reporting and historical archive role-grain control

This counts-only audit reproduces the [bounded weekly reporting matrix](../c03-fda-weekly-directional-boundary/README.md) and compares it with the separately frozen [historical manufacturer projection](../c03-archive-role-month-reconciliation/README.md). It admits no new record and changes no runtime or exports. The FDA weekly package is dated 2026-11-30 (member packaging date, timezone unspecified); the historical window uses archive filename months. Neither supplies a role-effective, shipment, or ownership date.

Of 49 checked ordered manufacturer/importer key combinations, four have a literal observation and 45 have no literal match in that checked scope only. The four positive ordered pairs share one importer endpoint but retain four separate manufacturer endpoints; none establishes a commercial relationship. Their 156 manufacturer-report rows and 147 importer-report rows are **303 reporting occurrences**, but **203 ordered pair × FILE identifiers**: 56 manufacturer-report-only, 47 importer-report-only, and 100 present in both directions at the same full grain. The optional original replay observes 203 bare FILE IDs inside these four pairs only. It is not evidence that bare IDs are reliable join keys: the [retained held control](../c03-fda-weekly-directional-boundary/README.md#held-boundary-and-exact-join-control) already proves 52 bare-ID overlaps at an unresolved counterparty.

| Weekly endpoint partition for the 10 historical manufacturer FEIs | FEIs | Positive historical FEI-months | Weighted historical manufacturer archive occurrences |
| --- | ---: | ---: | ---: |
| In positive exact pairs as manufacturer only | 4 | 299 | 10,755 |
| In positive exact pairs as importer only | 1 | 21 | 57 |
| In positive exact pairs in both endpoint roles | 0 | 0 | 0 |
| Exact weekly key, no positive pair in the matrix | 2 | 92 | 234 |
| No exact weekly key; directional role unknown | 3 | 182 | 2,193 |
| Total, same retained historical manufacturer projection | 10 | 594 | 13,239 |

The counts in the last two columns are historical **manufacturer** observations, not historical outcomes in those weekly endpoint roles. The **57** weighted historical manufacturer observations in the importer-endpoint stratum are not the **57** held importer-side report rows in the weekly audit. The matching integers do not establish common rows, identity, role continuity, physical shipments, or a crosswalk. Historical filer counts remain unknown; the preceding historical audit's three unreviewed months remain unknown. No group-level, global partner, operating-site, authorization, or legal ownership or relationship is promoted.

Default replay uses pinned repository inputs and consumes only aggregate/administrative projections. Optional replay reads the same four already-reviewed weekly FDA originals through the pinned reader, emits no raw keys, and makes no network requests.

```sh
lane=lanes/c03-weekly-role-grain
python3 -B "$lane/replay.py" | diff - "$lane/receipt.json"
python3 -B -m unittest discover -s "$lane" -v
C03_WEEKLY_ORIGINALS="$FDA_ORIGINALS" python3 -B -m unittest discover -s "$lane" -v
```
