# C04 / D05 — exact FDA listing tuple reconciliation

**Source-only checkpoint, December 3, 2026.** Continues the measured comparison in [#311](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/311) without modifying its branch, FDA source payloads, the canonical release or public application. Anchor: [original-coverage recheck](../audits/stago-original-coverage-recheck-2026-12-03.json), [existing registration/listing directory](d05-stago-registration-listing-directory.md), and ImportDemo commit `ea81fd570c6f4cadd8531dc827f17dcda5f76f5b`.

| Counting unit | Original replay | Reconciliation |
|---|---:|---|
| Previously anchored exact FDA FEIs with filed addresses | 7 | Same cohort; registration key, FEI, registration number, establishment name, country and source row exactly matched. |
| Registration-listing relation IDs | 288 | 286 distinct FDA FILE IDs. FILE ID is not registration-listing ID. |
| Original relation rows | 313 codes; 413 proprietary names; 415 establishment roles | Roles counted separately; no role-label or date parity claim. |
| Raw listing × exact name × code/application observations | 465 | Each FDA name source row retained; 8 extra raw relationships compare to the upstream expansion. |
| Distinct listing ID × exact name × code/application observations | 457 | Exactly the upstream expansion count. Two FILE IDs each carry two repeated name strings under different name IDs and each are reused by two listing IDs, yielding 8 additional raw occurrences across four tuples. Keep the name source locators but do not increase the listing tuple count. |
| Distinct FDA FEI/name/code/application tuples per side | 386 each | **384 exact shared keys**. Two originals-only and two upstream-only keys are held, not merged. |
| Newly admitted, unreviewed product records | 0 | The existing upstream directory is unchanged. |

The two nonexact label differences are existing directory IDs `registration-index-0301` and `registration-index-0369`. Each source pair has matching FEI, code and reported application and differs by one literal `.0` in the original FDA name. That describes the observed difference, not its cause or an adjudicated equivalence. The one normalization allowed for joining is FDA's literal `.0` suffix on numeric **FILE IDs** in its proprietary-name table. It does not apply to proprietary-name strings. Keep both disjoint key sets held for source presentation/admission review and preserve existing stable directory IDs; do not blindly rewrite names or add two new products.

The [machine receipt](../../lanes/d-fda-listing-parity/receipt.json) classifies every current directory ID and stores complete official listing/name/code logical-record locators for the four excess and two nonexact keys. The FDA originals were received from their ordinary public download URLs, and all five immutable outer SHA-256 values match the existing snapshot. ZIP member identity, CRC, exact field names and member packaging date are checked. One known malformed registration row is retained as a quarantined logical locator; its leading registration key and FEI do not match the seven checked anchors. The broader FDA universe, 30 candidate FEIs and other historical FEIs are not re-adjudicated here. No raw documents, source labels, contact fields or new source-derived runtime data are included. No implication of device approval, commercial variant identity, operating site, ownership, material composition, trade, or current marketing status.

## Replay

Use local copies of the five official ZIPs listed with original links and SHA-256 hashes in the machine receipt. The publisher's current feed may eventually rotate; the replay fails closed if a later edition is substituted. No raw ZIPs should be checked in.

```sh
python3 -m unittest discover -s lanes/d-fda-listing-parity -p 'test_*.py'
python3 lanes/d-fda-listing-parity/replay.py --archives /path/to/verified-fda-weekly-originals
```

**Next:** Independent review the two presentation holds and existing eligibility boundaries before adding an original corroboration badge or replacing any projection labels. Do not increase the public coverage count from 386 or fold source-role rows into product counts. This lane does not touch #311's separate qualification/gap-month work.

## Candidate client disclosure (dependent on the source audit)

The Products registration directory adds one collapsed original-archive comparison under **Source vintage and reconciliation**. Scope the 384-of-386 comparison to the exact reviewed upstream commit, export date and complete cohort. It is not a row filter, an original-evidence badge, or an extra data population. A future source or denominator change hides this disclosure rather than reusing an obsolete comparison. The two held text differences remain unresolved. Existing exports, table identifiers, FEI anchors, focus, and totals are unchanged. The app does not load the per-record audit; its immutable link is an optional out-of-app review trail. Two existing raw-path link captions have been replaced with readable source names to remove width overflow when the disclosure is expanded on a narrow screen.

Review and merge the repository-only audit before integrating the dependent reader, then validate the exact combined main runtime and explicit Pages request. Nothing was deployed by this candidate.
