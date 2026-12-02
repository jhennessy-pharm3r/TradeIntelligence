# D/H/I — one approved UT Health San Antonio equipment order line

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7332752583) · branch `dot/uthealth-stago-po-evidence-receipt` · source-only.

## Exact order line

The official [purchaser’s transparency index](https://wp.uthscsa.edu/purchasing/transparency-reports/po-transparency-reports/) links the exact [January 2024 PO Transparency Report, physical p. 79](https://wp.uthscsa.edu/purchasing/wp-content/uploads/sites/184/2024/02/JAN-PO-Transp-Report.pdf#page=79). The printed purchaser heading is **The University of Texas Health Science Center at San Antonio**, not UTHealth Houston or the later integrated university name.

| Checked field | Exact observation |
| --- | --- |
| PO and line | `0001360170`, line **1** |
| Approval Date | **2024-01-11**, distinct from report month `2024-01` |
| Vendor Name as printed | **DIAGNOSTICA STAGO INC** |
| Item Description as printed | **STA-R Max3 with Cap Piercing** |
| Ordered quantity and unit | **2 EA** |

The exact PO number occurs on three rows, all at p. 79. Lines 2 and 3 are controls excluded as freight and discount, respectively. Their quantities were not read or counted. The record is one approved purchase order line for two ordered units, not received/installed units, commercial revenue, delivery, physical movement, a location/site, or a verified external Trading Partner. The vendor field does not assign manufacturer, importer, parent, or current roles. The printed description is not an exact catalogue REF, UDI, FDA device, catalogue, variant or market crosswalk. No prices, operational information, other fields, document rows or personally identifying details are projected.

## Separately dated institutional context

- The [UT System FY2024 report p. 198](https://www.utsystem.edu/sites/default/files/documents/report-state/2024/consolidated-annual-financial-report-fy-2024/uts-fy24-and-fy23-audit-report121324final.pdf#page=198) independently uses the same named San Antonio Health Science Center for the year ended **2024-08-31**.
- The [UT System FY2025 report](https://www.utsystem.edu/sites/default/files/documents/report-state/2025/consolidated-annual-financial-report-fy-2025/uts-fy25-and-fy24-audit-reportfinal121125.pdf#page=146), reporting period ended **2025-08-31** (physical p. 197), separately describes the **2025-09-01** integration of the San Antonio Health Science Center and The University of Texas at San Antonio in its Subsequent Events note (physical p. 146). That later event is context only, not a substitute buyer for the January 2024 order or an asserted legal successor, parent or commercial relationship.

## Exact source custody and replay

| Original | Bytes | SHA-256 |
| --- | ---: | --- |
| January register PDF, 104 pages | 884,867 | `3255195b043cdb458cd597ee8fa55eb98dc0455a07b76d0967ed94c87fc97189` |
| Purchaser’s official index HTML | 54,459 | `009965b9ce9c561f81ad2d8ea3d4d8073802313afa5661987ba1f0ae48f27236` |
| UT System FY2024 PDF, 205 pages | 3,365,792 | `3434086eb15ac50c13c49034dafee2af4c113735fad43a843512af140bd6c2df` |
| UT System FY2025 PDF, 204 pages | 3,331,930 | `d76bf713aa90190125a6d1157870c379e312cd930d2c797a1b0330b63ad2b43c` |

Two separate ordinary HTTP 200 acquisitions of the four public files on 2026-12-02 UTC were byte-identical. [Receipt](../../lanes/d-h-i-uthealth-stago-po/receipt.json): 3,041 bytes, SHA-256 `414eba1f0ad1abf6f1668d2fedaa1781ca0db9a59272b25df6eeb516e0da9126`. Per acquisition: four inputs / 7,637,048 bytes, three exact PO lines evaluated, one accepted approved equipment order line, two excluded non-equipment controls, **zero new published findings**. No report-wide inventory, price cells or lines from another PO were extracted. Public access is not a document redistribution licence: the lane retains exact links, hashes, minimal attributed facts, and no original files or page images.

Use Python 3 and PyMuPDF (tested with 1.26.6). Save the four source captures privately with the exact filenames in the receipt. Changed bytes require re-review; do not relax the pins, especially for an updated live index. The replay finds only the exact PO key, binds the reviewed row geometry and source-column labels, reads the allowed cells, then verifies report-context clips separately.

```sh
python -B lanes/d-h-i-uthealth-stago-po/replay.py --originals /path/to/four/checked/captures
python -B -m unittest discover -s lanes/d-h-i-uthealth-stago-po -v
node --test tests/uthealth-stago-po-receipt.test.mjs
```

Next: independent original-byte and page/row review. A scoped supporting reader would need separate review; no canonical/partner promotion, app, stage, workflow, deployment or upstream change in this lane.
