# F/I: reading an FDA 510(k) submission record

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7340190307) · [source receipt and exact locators](../../lanes/f-i-fda-510k-terminology/receipt.json). Historical documentation comparison, source-only.

- FDA's [File Layout for Releasable 510(k)s](https://www.fda.gov/medical-devices/510k-clearances/file-layout-releasable-510ks) displays **Format Updated 2023-03-08**. The field-order section separates the notification number, date received, decision date and decision field. In the separately headed **Substantially Equivalent Codes** block the literal short code **SE** is labeled **Substantially Equivalent**. This is a dated *format* reference, not a clinical, market or legal-status date.
- The [openFDA 510(k) fields reference, physical page 1](https://open.fda.gov/fields/deviceclearance_reference.pdf#page=1), linked by the [510(k) fields index](https://open.fda.gov/apis/device/510k/searchable-fields/), explains the notification key and separates the date FDA received a submission from the date it made a decision on it. The checked original's `decision_code` row prints **SESE** as **Substantially Equivalent** and **SESR** as **Potential Recall**, without a bare **SE** entry. The captured one-page PDF has **2020-05-04** embedded creation metadata in UTC but no printed publication date. The checked PDF is the source of those literal codes, not a flattened search result; neither metadata nor capture dates identify a legal effective date.
- **Use the source and field to read a literal code.** This is not a general mapping between published file/archive or API codes; do not synthesize them by truncating or prefixing, interpret an unqualified code, or turn a potential-recall label into an FDA recall record or action. The grain is one FDA premarket submission record keyed by notification number, not a product count, device authorization today, establishment registration, lot, recall event, supply relationship or shipment. No company/device records, method or clinical content, contacts, materials, clearance/compliance conclusions or rule logic are admitted. This is separate from the [Part 807.39 annual archive](f-i-cfr-807-39-archive.md), [UDI scenario](f-udi-labeler.md), and [existing 510(k) sourced decisions](fda-premarket-identities.md); none is amended.

Two public GET capture sets on **2026-12-02 UTC** returned four HTTP 200 responses and identical full hashes per URL. Receipt pins both filenames, byte lengths, SHA-256 and FDA section locations. Selected field vocabulary and factual paraphrases only, credited to the U.S. Food and Drug Administration. The [openFDA terms](https://open.fda.gov/terms/) describe the default public-domain/CC0 basis for its documentation, subject to exceptions; no rights asserted for unrelated material and no original HTML/PDF stored in the repository.

## Replay

Save the originals privately at the filenames in the receipt. Uses Python 3.10+ and Poppler, no live requests needed once exact bytes are supplied:

    lane=lanes/f-i-fda-510k-terminology
    python -B "$lane/replay.py" "$ORIGINALS" | cmp - "$lane/receipt.json"
    FDA_510K_TERMS_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v

Checks cover original-byte gating, wrong/duplicated format anchors, wrong physical page or metadata, date-field substitution and truncated or cross-source code ambiguity. Verified only against these two snapshots. No canonical data, application, STATUS, workflow, staging, deployment or upstream change.
