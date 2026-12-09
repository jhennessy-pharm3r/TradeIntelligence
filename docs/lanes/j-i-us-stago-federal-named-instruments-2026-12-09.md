# Thirteen federal award descriptions naming Stago instruments

USAspending originals were retrieved December 9, 2026 UTC. Thirteen exact generated award IDs name Diagnostica Stago, Inc. (UEI ND7MY2A4ZUE9) and print an instrument name in the reported description. All 47 funding actions reconcile to the individual award commitments. These are a reviewed subset of an index search, not every contract or all sales.

Standard STA Compact Max wording stays separate from the two descriptions that explicitly say cap piercing and from the one shorthand “W/CAP” source. The latter is not a verified cap-piercing variant. STA-R Max and STA R Max are treated as punctuation variations for lookup only; separate STAR MAX wording is not assumed to identify the same exact device. One CDC maintenance award names both STAR MAX and STA-R Evolution. The same contract can be found under either wording but is not counted twice as an award.

An award description can document named equipment and a proposed service or purchase scope. Award W81K0225FA128 explicitly describes support for the Core Laboratory, Department of Pathology at Madigan Army Medical Center. That is a facility named in the award description, not a change to any as-filed place-of-performance field or evidence of an installation. It cannot by itself identify the device variant or DI, verify completion, establish installation or prove payment, shipment, delivery, a trading partner or a regulatory/material relationship. Cost-per-result, supplies and equipment maintenance are different scopes. The app shows only obligations, not outlays or payments. No facility address, contact or serial appears in the projection; the publisher's page remains available for exact review. A separate opt-in link moves between Product 360 and Organization without altering the map geography or canonical data.

[Pinned exact award and action fingerprints](../../lanes/j-i-us-stago-federal-named-instruments/original-receipt-narrow.json) and replay:

`python lanes/j-i-us-stago-federal-named-instruments/replay.py CAPTURE_DIRECTORY`

Capture each `{generatedId}.award.json` using the exact [USAspending APIs](https://api.usaspending.gov/docs/endpoints) award GET and each `{generatedId}.tx.json` using the same ID in transaction POST (page 1, limit 25, action date ascending). All captured pages were complete. The evidence uses scoped public factual fields only; no raw payload is redistributed.
