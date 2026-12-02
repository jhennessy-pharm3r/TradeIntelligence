# D/I: two exact FDA GUDID label rows with a shared brand

[Master tracker claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7342579778) · [source-only receipt](../../lanes/d-i-accessgudid-hemosonics-equipment/receipt.json).

| Frozen index ordinal | Exact primary DI | Record scope | Version/model | Catalogue field |
|---|---|---|---|---|
| 99 | `00850003761039` | Analyzer equipment label | `HS-002` | Explicit null |
| 100 | `00850003761107` | Desktop viewer software label (not a second physical analyzer) | `KT-0039` | `KT-0039` as filed |

The capture pins exact individual public keys, as-filed brand **Quantra QPlus System**, labeler **HEMOSONICS, LLC**, GS1 issuance, and device publication vs public version as separate dates. The software label's repeated model/catalogue string remains two distinct fields within one record. There is no link between these records, no programme/device capability, no trade or jurisdiction market authorization, and no legal company, manufacturer, supply role, clearance or device-status inference. Device scope is checked for selection using only the named analyzer and desktop-viewer descriptors; no technical description, method, material, instructions or raw record is republished.

The frozen ImportDemo comparator has 162 records. The shared brand identifies eight discovery rows, not eight analyzers: ordinals 97/98/101/102/103/104 were outside this ordinary nonconsumable cohort, not verified as part of these two identities. A separate potential ordinary-equipment record, ordinal 16, resolves by both selectors but has no source descriptor confirming equipment scope; held out. No reclassification or negative availability inference. The 11 exact canonical AccessGUDID pairs already cover the 4 earlier identities, 4 equipment and 3 option rows; four additional separate exact supporting rows come from Destiny MAX and three Tcoag equipment receipts. Tested both columns of all 15 prior pairs; no overlap by DI or public key. No remaining portfolio count asserted.

Two public capture sets yielded **12/12 HTTP 200** responses (two selected identities and one holdout × two exact selectors × two). The resulting original bytes match per identity across selectors/sets. Cite National Library of Medicine AccessGUDID and FDA GUDID data; see the [documented public lookup](https://accessgudid.nlm.nih.gov/resources/developers/v3/device_lookup_api) and [NLM terms](https://accessgudid.nlm.nih.gov/terms). NLM does not endorse or take responsibility for this project. Only the allowed label/administrative facts and audit hashes are projected; no GMDN/D&B, personal or technical fields. No new canonical findings, app, STATUS, workflow, staging, Pages, or upstream edits.

## Offline replay

Save exact original response files privately. Build the baseline paths from exact Git objects:

    git -C "$IMPORTDEMO" show d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf:data/stago/udi/catalogue.json > "$LEGACY"
    git show 1d7756d6c3b79d726487b0017c0dc7ca3f3059dd:public/data/release.json > "$BASELINE"
    lane=lanes/d-i-accessgudid-hemosonics-equipment
    python -B "$lane/replay.py" --upstream "$IMPORTDEMO" --baseline "$BASELINE" --originals "$ORIGINALS" | cmp - "$lane/receipt.json"
    HEMOSONICS_UDI_ORIGINALS="$ORIGINALS" HEMOSONICS_UDI_COMPARATOR="$LEGACY" HEMOSONICS_UDI_BASELINE="$BASELINE" python -B -m unittest discover -s "$lane" -v

The holdout's two URLs use the documented `di` and `record_key` selectors with the frozen ordinal-16 fields. Wrong original bytes, a duplicated or previous key, unconfirmed kind, same-caption different record, missing/null substitution or revision drift fail closed. Scoped source review is separate from any integration decision.
