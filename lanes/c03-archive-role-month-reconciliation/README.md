# C03: Scoped archive-month and FEI coverage reconciliation

This offline, counts-only audit uses five pinned repository inputs. It measures
the retained historical FDA manufacturer-FEI aggregate, not current imports or
the whole Stago group. The archive month is the publisher's archive filename
month, not the submission date, arrival date, or shipment date.

| Selected manufacturer FEI stratum | FEIs | Listed month slots | Has retained grouped rows | No row in reviewed projection | Unreviewed archive month | Weighted archive occurrences |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Exact anchor in the fixed weekly FDA package | 7 | 917 | 412 | 484 | 21 | 11,046 |
| No exact role anchor in that package | 3 | 393 | 182 | 202 | 9 | 2,193 |
| Total for the historical manufacturer selection | 10 | 1,310 | 594 | 686 | 30 | 13,239 |

The two rows above the total are disjoint and partition the same historical
grouped population. “No row in reviewed projection” is scoped to the retained
FEI and covered archive-month selection; it does not imply no import activity.
The 30 unknown slots are ten selected FEIs times the three unreviewed months;
they are not zeros. July 2021, March 2025, and November 2026 remain open.

The separate November 30, 2026 (unzoned) FDA weekly package records exactly
seven anchor keys in each direction and all 49 distinct ordered role-pair
keys, including self-pair controls. The date is a snapshot packaging date, not
a historical role-effective date. The 49 keys are the scope of that earlier
weekly reporting audit, not 49 reported relationships or a shipment measure.

Three explicitly outside-projection dimensions remain unmeasured: 3,930
candidate-manufacturer slots, 1,310 filer slots for selected manufacturer-FEIs,
and 3,930 filer slots for candidate FEIs. Those are design cells, not evidence
counts or an additive business denominator. They remain null even where
archive-month or scoped weekly reporting evidence exists. Submission-date
query results are a separate evidence class.

This check reads only retained repository projections and receipts; no original
archives, row-level details, supplier identities, or new relationships are
acquired or written. It cannot establish legal ownership, operation, approval,
actual filer activity, or distinct physical shipments. No runtime, source
rights, deployment or publication state changes.

```sh
lane=lanes/c03-archive-role-month-reconciliation
python -B "$lane/reconcile.py" | diff - docs/audits/stago-archive-role-month-reconciliation-2026-12-04.json
python -B -m unittest discover -s "$lane" -v
```
