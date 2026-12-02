# D/E/I: FDA review's named analyzer observation

[Issue #1 scope](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7330511884), branch `dot/fda-model-compatibility-receipt`. Source-only review on main baseline `2de9226b6e020dc028b927eae7e30ef587f0ba4e`. No product reader, public release, source pin, workflow, stage or deployment change.

## Exact source scope

- FDA's [K260214 decision review](https://www.accessdata.fda.gov/cdrh_docs/reviews/K260214.pdf), **page 1, section II, item 3**, records the addition of **STA R Max 3** (K212183) as a compatible analyzer in that review of **STA Liquid Anti-Xa**. This is one historical, named-model observation in that document.
- The FDA [K260214 decision entry](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K260214) records **2026-09-24** as the decision date; it links this review. The separate FDA [K212183 decision entry](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K212183) records **2023-06-07** and lists both **STA R Max 3** and **STA Compact Max 3** as filed device names. The latter is **not named in the scoped review item** and receives no compatibility association. This is not a finding of incompatibility; a shared decision number does not prove the association for any other model.
- Both entry pages state they were last updated **2026-11-30**. The review file's embedded creation and modification timestamps are **2026-09-30 19:09:29 and 19:09:30 UTC**; these are file metadata, not publication, item, decision or effective dates. No dated fact about when the compatibility started is supplied by the checked item. The original source bytes were retrieved and checked **2026-12-02 UTC**.

The [FDA website copying policy](https://www.fda.gov/about-fda/about-website/website-policies) distinguishes agency content and prefers links to the source. This projection republishes only the narrow names/keys, dates and a factual relation, with fingerprints and locators. No original PDF, HTML, logos, third-party submission material, personal contacts, methods, composition or instructions are republished. The receipt does not establish any current regulatory or compatibility status, product REF/UDI, materials, site, ownership, importer, shipment or trade relationship.

## Reproducibility

The [receipt](../../lanes/d-e-fda-model-compatibility/receipt.json) records each exact URL, byte count, and SHA-256. All three originals matched on repeat retrieval. The PDF hash is `2c9019fa188e8f377fcd54bb2ec30f63b99b7c25eeca3064f0aa94790c814235` (193,440 bytes, two pages). The pinned HTML entries were 39,524 and 38,720 bytes. Parse only after verifying raw hashes; isolate page 1 and item II.3, require the exact named model and K pair, and verify the two official entries separately. Replay requires Python 3 and Poppler (`pdfinfo` / `pdftotext`); only online acquisition needs curl. Neither raw response nor PDF text is committed. The mutable endpoints may later fail the byte check; retain/replay exact originals for this receipt rather than substituting a new capture or weakening the gate.

```sh
python -B lanes/d-e-fda-model-compatibility/replay.py
python -B lanes/d-e-fda-model-compatibility/replay.py --originals /path/to/verified/source-files
python -B -m unittest discover -s lanes/d-e-fda-model-compatibility -v
node --test tests/fda-model-compatibility-receipt.test.mjs
```

Result: **3** byte-verified originals, **2** decision database entries, **1** model-specific source observation, **0** inferred joins and **0** new runtime findings. The prior K212183 app decision record agrees on names/date; it did not assert the review relationship. A later app increment would require independent review, preserve that exact link and negative control, and prove it does not attach the relation by shared decision/family alone.
