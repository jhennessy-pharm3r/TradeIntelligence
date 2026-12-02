# D/I: three exact AccessGUDID labels reported by TCOAG IRELAND LIMITED

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7335825307) · `dot/accessgudid-tcoag-equipment-receipt` · source-only.

| Frozen ordinal | Exact primary DI | Printed brand | Version/model field | Public version |
| --- | --- | --- | --- | --- |
| 109 | 05391521421029 | Destiny Plus | H01000P | 4 · 2026-01-07 |
| 111 | 05391521421005 | KC® 1 Delta | G05000 | 2 · 2018-03-29 |
| 112 | 05391521421012 | KC® 4 Delta | N04000 | 2 · 2018-03-29 |

The [receipt](../../lanes/d-i-accessgudid-tcoag-equipment/receipt.json) holds the three distinct public keys, as-filed GS1/labeler values and source bytes/locators. All three originals give a 2016-09-12 device publication date and explicit null catalogue numbers. The official KC® 1 Delta string has one trailing space preserved verbatim; the frozen discovery title omits it. This is not an identifier discrepancy: both original selectors and both captures agree on the exact DI, key and filed string. The frozen index is discovery only; its missing model/publication values and the original model text are not REF or SKU evidence. No labeler string is joined to a legal entity or corporate group. No compatibility, identity equivalence, vendor, role, ownership, facility, market, material, clinical, operating, current authorization/status, or trade inference.

Exact pair exclusions were checked against all 11 canonical AccessGUDID records at `240ea003`, covering [#25's four prior records](accessgudid-exact-identities.md), [#85's four equipment rows](d-i-accessgudid-equipment.md) and [#111's three option rows](d-i-accessgudid-options.md), and the distinct [#121 Destiny MAX receipt](d-i-accessgudid-destiny.md). Either prior DI or prior public key alone excludes a candidate. Zero overlapping identifiers; no alias, title-only or model lookup. These three selections do not assess the other entries of the 162-row index or imply portfolio coverage.

On 2026-12-02 UTC, the [official v3 API](https://accessgudid.nlm.nih.gov/resources/developers/v3/device_lookup_api) returned **12/12 HTTP 200** responses (three exact DIs × two selectors × two capture sets, 31,332 total bytes). Both selectors and both captures agree byte-for-byte per identity. Three selected, three accepted, none unresolved, none published to the app. Only selected public facts are retained, attributed to NLM AccessGUDID/FDA GUDID under the [NLM use terms](https://accessgudid.nlm.nih.gov/terms). NLM is not responsible for or endorsing the project; no GMDN, D&B, contact, technical or raw content is retained in Git.

## Offline reproduction

Use the receipt's exact URLs and filenames for six originals in either capture set. Keep the originals and the pinned comparison files outside Git.

    lane=lanes/d-i-accessgudid-tcoag-equipment
    git -C "$IMPORTDEMO" show d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf:data/stago/udi/catalogue.json > "$LEGACY"
    git show 240ea00391c69cd4c80d290bc4b64db7301f3a0b:public/data/release.json > "$CANONICAL"
    python -B "$lane/replay.py" --upstream-checkout "$IMPORTDEMO" --canonical-snapshot "$CANONICAL" --originals "$ORIGINALS" | cmp - "$lane/receipt.json"
    TCOAG_UDI_LEGACY="$LEGACY" TCOAG_UDI_BASELINE="$CANONICAL" TCOAG_UDI_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v

Five focused checks per set cover exact metadata and spacing, wrong bytes and identifiers, explicit null versus missing field, retired-version substitution, and nonoverlap. Next: independent source review before any separately scoped in-app decision. No app, canonical data, STATUS, upstream, workflow, stage, Pages or existing pin changes.
