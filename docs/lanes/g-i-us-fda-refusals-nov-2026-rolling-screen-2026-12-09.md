# Updated FDA refusal archive: January 2024 through November 22, 2026

Checked December 9, 2026 UTC against the [official rolling FDA refusal ZIP](https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2024-present.zip). Two ordinary requests returned identical bytes. This is a different snapshot from the fixed October screen; do not replace or add the earlier figures and source locators.

- The file has **109,459 distinct refusal lines**, with refusal dates January 2, 2024 through **November 22, 2026**. Its November subset contains **4,384** source lines. The file does not measure the rest of the month.
- Check scope: **10 selected and 30 candidate manufacturer FEIs**. The only match was the existing **Tcoag Ireland Limited** line for FEI **3009022753**, dated April 21, 2026. Its existing opaque key `fda-refusal-line-ca5a98fe036e92e7ea23` reproduced from the exact source key. No candidate-only FEI or separate screened name variant matched. This is not evidence of company-wide absence.
- The new file has 5,566 lines with refusal dates after the earlier October 23 cutoff and **60 fewer** lines through that cutoff than the old file. Those are separately measured counts, not proof of why earlier lines changed. Do not append or sum the snapshots.

This is the FDA **Import Refusal Report**, not Shipment Details. It does not establish completed imports, shipment volume, routes, customs importer-of-record, corporate ownership or a refusal rate. Only the reported manufacturer fields are screened; candidate FEIs remain identity-review leads. ZIP packaging time December 5, 2026 (unzoned) is not the latest refusal date. No new canonical finding, export, map or organization role is admitted. The rolling official URL may return a different file later.

[Machine receipt](../../lanes/g-fda-2024-nov2026-rolling-refusals/receipt.json) and [independent SQL verification](../../lanes/g-fda-2024-nov2026-rolling-refusals/independent-sql-proof.json). The pinned ZIP SHA-256 is `bd40860cb7a5b13fb4ca7c21519adb16347f55866a69a81be76a9bd22ad98685`; the refusal CSV SHA-256 is `5edd25a7c6a9dcd1d603ff8d0ef7ef18e16f7510913fa8f6fb1f748d401f967b`. No original file, addresses or unrelated source rows are redistributed.

Replay via `python -B lanes/g-fda-2024-nov2026-rolling-refusals/replay.py CAPTURE_DIRECTORY docs/audits/data-consolidation-baseline-2026-12-03.json`. It requires `original.zip` and the second ordinary capture `repeat.zip` in the supplied directory and writes a scoped derived receipt there.
