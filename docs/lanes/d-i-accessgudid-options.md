# D/I: three additional exact AccessGUDID equipment-option labels

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7334442213) · `dot/accessgudid-equipment-option-receipt` · source-only. Verified the previously unchecked rows 29, 32 and 33 from the same pinned 162-row ImportDemo index. No overlap on either primary DI or public record key with the earlier four in [#85/#86](d-i-accessgudid-equipment.md). The legacy file scopes discovery and contains explicit null model/catalogue/publication fields on these rows; only the official API supplies the original metadata.

| Legacy ordinal | GS1 primary DI | Source version/model | Source catalogue field | Source device publication | Source public version and date |
| --- | --- | --- | --- | --- | --- |
| 29 | 03607450589894 | 58989 | Explicit null | 2016-09-15 | 5 · 2024-01-22 |
| 32 | 03607450590104 | 59010 | Explicit null | 2016-09-15 | 4 · 2022-09-16 |
| 33 | 03607450590272 | 59027 | Explicit null | 2018-10-30 | 3 · 2023-08-02 |

The [receipt](../../lanes/d-i-accessgudid-options/receipt.json) preserves exact printed brand and option text, reported labeler, original public keys and dates. Two STA R Max option labels share wording but are separate published identity records; they are not matched to earlier or other-market models by their wording or model text. No model becomes a REF, and empty/missing catalogue is not silently substituted for official null. Publication and version dates are not authorization, manufacture, current commercial status, or actual configuration/operating evidence.

On 2026-12-02 UTC, exact documented [AccessGUDID v3 DI and public-key lookups](https://accessgudid.nlm.nih.gov/resources/developers/v3/device_lookup_api) returned six original JSON responses; a repeat returned the same six bytes. Both selectors for each DI also returned byte-identical results. Twelve successful requests represent **three** selected administrative identity records, 0 unresolved among those, 0 published, no broader coverage. Only the selected publicly displayed factual fields are retained, with NLM/FDA attribution and [NLM use terms](https://accessgudid.nlm.nih.gov/terms); this does not imply agency endorsement or a licence to republish source payloads or other data. Do not retain D&B, GMDN, contacts, clinical information, source links to technical materials, methods or raw originals. No site, customs, partner, authorization, or crosswalk conclusion.

## Reproduce

Save the exact originals in a private scratch directory under the receipt's `captures.*.fileName`, not in Git. Upstream read only:

    lane=lanes/d-i-accessgudid-options
    git -C "$IMPORTDEMO" show d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf:data/stago/udi/catalogue.json > "$LEGACY"
    python -B "$lane/replay.py" --upstream-checkout "$IMPORTDEMO" --originals "$ORIGINALS" | cmp - "$lane/receipt.json"
    GUDID_OPTION_ORIGINALS="$ORIGINALS" GUDID_OPTION_LEGACY="$LEGACY" python -B -m unittest discover -s "$lane" -v

Two exact capture sets replayed. Negatives prevent same-label joins, guessed catalogue numbers, missing null fields, duplicate identifiers, retired records, altered fingerprints or overlap with the prior reviewed receipt. Next gate is independent review; no code in the running app, canonical record, pins, workflow, deployment or upstream changes.
