# D/I: one exact AccessGUDID Destiny MAX Analyzer label

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7335458973) · `dot/accessgudid-destiny-max-receipt` · source-only.

The frozen 162-row ImportDemo index locates the selected row at ordinal 108 by primary DI and public record key. The two documented [AccessGUDID v3 selectors](https://accessgudid.nlm.nih.gov/resources/developers/v3/device_lookup_api) independently retrieve the same source object, not two products or publishers. The [exact receipt](../../lanes/d-i-accessgudid-destiny/receipt.json) records **05391521421081** (GS1), its public record key, the printed brand, and labeler **TCOAG IRELAND LIMITED** exactly as filed. The official version/model text is **M01000**, and the catalogue field is explicitly null, not a catalogue REF. Device publication is 2016-09-12; the source's public version 4 is dated 2026-01-07. Those dates are unrelated to manufacture, authorization, or current availability. The legacy row's model/catalogue/publication nulls are not used to fill official fields.

No attempt is made to join either company-name string to another labeler, legal entity, owner or manufacturer. No separate SKU/cross-market/model match, machinery use, configuration, reagent, site, trade or compliance fact is asserted. This one exact pair is disjoint from the four earlier equipment rows and three option labels in [#85](d-i-accessgudid-equipment.md) and [#111](d-i-accessgudid-options.md). Both identifiers are also absent from the canonical release at this branch's base. The selected factual fields are attributed to the National Library of Medicine (AccessGUDID) and FDA GUDID under the stated [NLM terms](https://accessgudid.nlm.nih.gov/terms). No endorsement, broader data reuse, technical/clinical content, contacts, GMDN, D&B or original body redistribution is claimed.

Two sets of two exact official requests returned four HTTP 200 responses on 2026-12-02 UTC. All four response bodies matched exactly (2,545 bytes, SHA-256 `faefc3c0692b4b980046eaf1de376ab4039173de82a04ce53f36f206754b9a0a`). **One selected, one accepted, none unresolved, none published**; this is not coverage of the other 161 index rows.

## Offline replay

Save only local copies of the two original responses at `di.json` and `record_key.json` (URLs in the receipt); never commit these files. Read the existing frozen ImportDemo checkout without changing it.

    lane=lanes/d-i-accessgudid-destiny
    git -C "$IMPORTDEMO" show d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf:data/stago/udi/catalogue.json > "$LEGACY"
    python -B "$lane/replay.py" --upstream-checkout "$IMPORTDEMO" --originals "$ORIGINALS" | cmp - "$lane/receipt.json"
    GUDID_DESTINY_ORIGINALS="$ORIGINALS" GUDID_DESTINY_LEGACY="$LEGACY" python -B -m unittest discover -s "$lane" -v

Five focused checks cover exact dates, pair/labeler/null/version/status substitutions, duplicate and wrong-grain candidates, nonoverlap, wrong bytes and byte-identical replay. Next: independent source review before any separately approved app integration. No release, app, STATUS, workflow, stage, public site or upstream edits.
