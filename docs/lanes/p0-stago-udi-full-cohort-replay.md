# P0 — full UDI source cohort replay

The existing public pinned FDA UDI inventory has 162 distinct exact DI/public-record-key pairs (92 Diagnostica Stago, 1 DSRV, 11 HemoSonics, 58 Tcoag), 18 currently admitted in the app and 144 held. This source-only lane attempts every pair using exact public labeler cohorts from openFDA and both AccessGUDID selectors. It distinguishes primary and package IDs, record version dates, labeler vs manufacturer, premarket references as filed, and explicit exemption fields. The source seed is public ImportDemo projection pinned to ea81fd5, not analyst data. Preserve original source locators/hashes and all unavailable/changed/ambiguous rows. Extra labeler-query pairs are research leads, not admitted. No full responses, DUNS, contacts, GMDN, descriptions, or regulated material claims retained. Stop on HTTP 429; no evasion or retries of rate limit. No new runtime or current authorization/ownership/product equivalence claim. Exact original receipts, terms and independent review required before integration.

Source endpoints: https://open.fda.gov/apis/device/udi/ and https://accessgudid.nlm.nih.gov/resources/developers/v3/device_lookup_api. NLM/FDA data vintage may differ; missing premarket data does not establish exemption. Next: artifact checksum, source-field discrepancies and package hierarchy validation, exact typed application links and reviewed product identity projections. This does not claim all global GUDID coverage.

Independent review of initial commit identified that selector discrepancies must retain both allowlisted projections and every differing field, including version, date, distribution status, package and exemption fields. Corrected in follow-up with regression fixture. To avoid automatically repeating all external source requests on code or test corrections, original acquisition now triggers on explicit capture-request/seed changes or branch-scoped manual dispatch. Initial run 47341107024 remains separate; reconcile its result before deciding whether a targeted recheck or full replay is needed.

Second review correction: each selector projection and source receipt is retained immediately, partial-selector failures remain explicit (including changed-key investigation), and non-rate-limit failure does not suppress the other selector. A 429 still stops further requests. Added partial/429 fixtures; no source replay automatically triggered by the correction.

## Targeted corrected acquisition and durable checkpoints

Prior [run 47341107024](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47341107024) / artifact 15845806245: ZIP SHA-256 `998c9aff42dc985ba7e221ff7ccfa8d640754499634fdaf46c1b755d21270e85`, CRC OK; inner JSON SHA-256 `db01d6377f3e7b746f6732f5698e45b3c6e646bfa1036e9c93701d006ae0b35f`. 133 exact NLM matches, 29 unavailable (13 with one successful selector response but no retained projection; 16 without response); 162 FDA rows returned but all rejected by earlier parser. Not a missing-record result.

Current extractor accepts the official FDA `public_device_record_key` only; a missing, invalid, or conflicting unofficial key is held for review. Package and Unit of Use DIs stay distinct, partial NLM responses remain explicit, and capture checkpoints are written on the runner. The workflow emits only planned/attempted and outcome counts plus a digest in public logs or its summary artifact; canceled jobs do not publish a summary. Never log or upload row-level candidate exports to public Actions. No new request is authorized by this documentation change: any further acquisition and independently reviewable receipt handling require a separately scoped decision. No data were admitted, and neither availability nor product identity, ownership, or authorization can be inferred from this receipt.

## December 7 — Independent offline reconciliation of the prior receipt

Re-downloaded original artifact 15845806245 (23,025-byte ZIP, SHA-256 `998c9aff42dc985ba7e221ff7ccfa8d640754499634fdaf46c1b755d21270e85`, CRC passed; 235,848-byte member SHA-256 `db01d6377f3e7b746f6732f5698e45b3c6e646bfa1036e9c93701d006ae0b35f`). Public seed Git blob `67c60a9fb390e9ff74996b012945e2a3ea69479e` defines the 162 ordered exact pair positions across four as-filed labelers. Receipt ordinals are exactly 1–162. Offline aggregation by the pinned labeler cohort:

| As-filed labeler | Seed pairs | Exact NLM dual-selector pairs | Unavailable in prior capture | One successful selector receipt without retained projection | No successful selector receipt |
| --- | ---: | ---: | ---: | ---: | ---: |
| DIAGNOSTICA STAGO | 92 | 77 | 15 | 8 | 7 |
| DSRV Inc | 1 | 1 | 0 | 0 | 0 |
| HEMOSONICS, LLC | 11 | 8 | 3 | 1 | 2 |
| TCOAG IRELAND LIMITED | 58 | 47 | 11 | 4 | 7 |
| Total | 162 | 133 | 29 | 13 | 16 |

All 133 exact NLM projections agree with their receipt's primary DI/public key and their pinned as-filed labeler. All 162 originally returned FDA rows were rejected by the historical parser (92/1/11/58 by cohort); do not treat them as missing or negative. The prior corrected acquisition 47345548604 was canceled, not a completed reconciliation. The latest held code can preserve partial selectors and checkpoints; a new external acquisition/independently reviewable receipt handling needs separately scoped approval consistent with the public artifact minimization rules. No row-level output or new runtime admission; this is aggregate original-receipt revalidation, not a new acquisition or commercial product coverage result.
