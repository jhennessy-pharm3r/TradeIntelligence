# Ireland and Romania: same Stago D-Di Plus lot appendix, no new lot records

Two official regulator-hosted originals carry Stago notice **RC-25-0050** for STA Liatest D-Di Plus, **REF 00662 / UDI-DI 03607450006629**. Both were captured on December 11, 2026, UTC and independently matched on exact manufacturer lot, production date and expiry to the nine already qualified appendix rows. The dates below are printed manufacturer letter dates, not the regulator's publication dates.

| Regulator host | Manufacturer letter date (PDF p. 1) | Appendix (PDF p. 3) |
|---|---|---|
| [Ireland HPRA](https://assets.hpra.ie/data/docs/default-source/product-updates/fsn/field-safety-notices/february-2026/sta-liatest-ddi-plus_diagnostica-stago_advice-regarding-the-use-of-the-device.pdf#page=3) | 2026-02-03 | Nine exact tuples; separate 336,721-byte original |
| [Romania ANMDMR](https://www.anm.ro/_/COMUNICARI%20PRIVIND%20SIGURANTA/222-26.pdf#page=3) | 2026-01-30 | Nine exact tuples; size and SHA-256 match the already pinned Swiss original |

The existing Taiwan notice still matches only lots 272742 and 273230. Neither European copy makes the Taiwan quantity applicable elsewhere. The Ireland and Romania links are manufacturer-letter witnesses, not proof any listed lot was distributed, imported or sold in those countries. No new lot, product, shipment, customs role, clinical threshold or canonical count is admitted. The checked Estonian PDF link returned HTTP 404; there is no qualified Estonian original in this audit. No publisher text, contact fields or PDF files are redistributed.

Replay with Poppler and Python: from the repository root, run `python -B lanes/j-i-ddi-plus-eu-notice-copies-20261211/replay.py CAPTURE_DIR src/tw-europe-ddi-comparison.json --expect lanes/j-i-ddi-plus-eu-notice-copies-20261211/receipt.json`. Save Ireland and Romania originals as `ie.pdf` and `ro.pdf` respectively. The replay rejects changed originals, wrong product identifiers, duplicate lots, and changes to the already qualified comparison.
