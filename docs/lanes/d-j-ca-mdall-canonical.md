# D/J: Canonical admission of twelve Health Canada licence–device pairs

Local review candidate against `39ee3b2ae843ffaaf7d41c0ffa2d3c4fc8b78aff`, not a deployment.
[Merged original cohort](d-j-ca-mdall-equipment-receipt.md) (16 retained responses, four reviewed pairs) and [merged independent next cohort](d-j-ca-mdall-other-equipment.md) (26 independent responses in each of two byte-identical sets, eight reviewed pairs) replay without network. The two source receipts and the narrow [admission projection](../../lanes/d-j-ca-mdall-canonical/admission.json) are pinned; no newly accessed original, account or key. The [Health Canada dataset catalogue](https://open.canada.ca/data/en/dataset/c801a084-210b-4cd2-8513-26a00b66eb6f) labels Open Government Licence – Canada. Credit: Health Canada — Medical Devices Active Licence Listing. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/open-government-licence-canada). No logo, raw response or unrelated source fields are rehosted. Preserve the application's original-source link-only display policy.

The exact scoped grain is **parent licence × internal device ID**. The 12 known ordinary-equipment pairs span **nine parent licences and eleven internal device IDs**, including historically distinct `69138/812253` and `97027/812253`. Neither is substituted for the other. Preserve as-filed device labels, parent licence company ID and separate matched company-record name, separate device add/removal, parent first-issue/end/refresh dates, nulls and exact source locators. Literal class numbers in two titles are not risk classifications. No parallel authorization, current status, sale, affiliate, manufacturing/site, catalogue/UDI, material, procurement or trade assertion. Do not identify a company's broad licence coverage from these four and eight bounded cohorts.

Ten previously hashed original responses are newly referenced by the release, **not newly downloaded**: two original name responses with distinct array locators for the first four and eight exact device root responses for the second eight. Parent first issue, parent end, the MDALL database refresh date carried in the licence response and filed company ID have their own exact licence-object audit; the company-name join is shown with the distinct exact company-object audit. These typed companion fingerprints are not additional primary entries. Archive controls remain in the original witness companions. The earlier 69138 licensed-device pair specifically uses the original name-result index 1 and separately verified archive-filtered response, not the single-ID object for 97027. Name-search negatives are preserved as companion controls, not licence or product negative findings.

## Local release and navigation

- `integrated-2026-12-02-5a2bebfabeba`, schema 0.12. Claim/source totals 110/40/27 → **122 findings, 50 source records, 37 primary original-source entries**. Exact prefix fields/order of all previous 110 findings and 40 sources are unchanged; company REF counts 30/57, AccessGUDID 11, indexed hardware three, two FDA refusal lines, other scope/cohort counts and Atlas market measures stay separate and unchanged. The legacy published export grows by twelve rows; its allowlist is unchanged.
- Products Canada uses one canonical analytical table with one exact route per pair. The existing regulator-card source companion has the same 12, not additional supporting observations in analytical/export counts. It retains roles, auditable source locators and selected identifier details but does not infer REF/UDI. A previously exported exact legacy MDALL companion URL resolves to that same canonical detail, while unknown IDs and filtered-out records fail closed.
- The existing reviewed Lemgo map point is unchanged. Its original receipt keeps the prior release hash. The navigation accepts the candidate raw SHA as a second **exact** witness, not an arbitrary format/stream: all old claims/sources are explicitly proved equivalent, including the old company witness. FDA/address and one-point gates, ownership/source geography separation and geometry remain unchanged.

## Reproduction (retained originals)

```sh
python -B lanes/d-j-ca-mdall/replay.py --originals "$MDALL_EARLY_ORIGINALS"
for n in 1 2; do
  python -B lanes/d-j-ca-mdall-other-equipment/replay.py "$MDALL_OTHER_ORIGINALS" \
    --set "$n" --check lanes/d-j-ca-mdall-other-equipment/receipt.json
done
python -B lanes/d-j-ca-mdall-canonical/project.py
npm run ingest:integrated && npm run validate && npm test && npm run build
npx playwright test tests/mdall-canonical.spec.ts tests/canada-mdall-equipment-reader.spec.ts --workers=1
```

Retained original digests remain in the two older receipts, not original bodies. Exact local candidate tests only; main, package, workflow, Pages, staged and current public outputs have not changed in this workstream.
