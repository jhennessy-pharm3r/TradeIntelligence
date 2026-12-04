# C03: Separating FDA refusal-archive dates from narrower report coverage

This executable bridge compares the retained [four original-archive reader scopes](../../docs/lanes/g-2024-fixed-filed-fei-screen.md)
with the already documented [France/Ireland report receipt](../../docs/lanes/g-scoped-coverage-ui.md) and the two
[Germany report](../../docs/lanes/g-de-legacy-refusal-report.md) [receipts](../../docs/lanes/g-de-legacy-refusal-2014-18.md).
National archive groups 2014–2018 and 2019–2023 remain unavailable in this
review. Missing national source row counts are unknown. Neither a scoped
month nor a scoped report's row count fills a missing national archive.

| Report selection and nominal window | Scoped country-month lookups | Nonempty reports screened | Reconciled reports with no rows | Rows screened within that scope |
| --- | ---: | ---: | ---: | ---: |
| France, 2014–2018 | 60 | 60 | 0 | 2,238 |
| Ireland, 2014–2018 | 60 | 56 | 4 | 420 |
| Germany, 2014–2018 | 60 | 60 | 0 | 2,360 |
| France, 2019–2023 | 60 | 60 | 0 | 876 |
| Ireland, 2019–2023 | 60 | 58 | 2 | 480 |
| Germany, 2019–2023 | 60 | 60 | 0 | 1,752 |

Across the six *disjoint lookup scopes*, 360 month/selection lookups were
reconciled: 354 had screened rows, six were separately reconciled as report
empty, and none were unresolved within those exact scopes. The reported
manufacturer identity tests were also narrow, with no exact matches in the
screened rows. This is not a no-refusal finding for all Stago entities, a
national inventory or an independently verified shipment denominator.
The totals of underlying report rows are not added across countries or
across the different identity contexts. Previously published controls
are not part of the gap windows or newly admitted records.

The four nationally replayed archive groups provide separate *observed* date
envelopes. The fixed archive named “2024-present” has a last recorded
refusal date of **October 23, 2026**, not all of October. Its envelope does
not assert uninterrupted date coverage or date of shipment.

The [receipt](receipt.json) stores only source pins, dates, aggregate counts
and limits, no refusal-line identifiers or manufacturer data. It uses the
retained reviewed [FDA refusal archive sources](https://www.fda.gov/industry/import-basics/import-refusals).
The replay reads current tracked receipts and two pinned historical Git
objects, as used by the release builder; it does not query the FDA system or
acquire any originals. It creates no runtime, source-rights, workflow or release
change.

```sh
lane=lanes/c03-refusal-date-grain
python3 -B "$lane/reconcile.py" | diff - "$lane/receipt.json"
python3 -B -m unittest discover -s "$lane" -v
```
