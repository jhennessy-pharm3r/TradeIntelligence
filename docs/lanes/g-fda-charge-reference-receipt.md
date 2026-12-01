# FDA refusal charge reference receipt

Scope: two already admitted FDA refusal source lines only. This artifact adds exact numeric charge reference identifiers and a source receipt; no historical text at the action date, new refusal, adverse finding beyond the source, disposition, shipment, or rate is inferred.

## Checked evidence

| Existing FDA observation | Reported ASC_ID values | Original receipt locator |
|---|---|---|
| `fda-refusal-line-ee838b169652dd678ca0` (2012-07-13) | 2020 | 2011–2013 FDA ZIP, `REFUSAL_ENTRY_2011_2013.csv`, data record 97,576, physical CSV line 97,577 |
| `fda-refusal-line-ca5a98fe036e92e7ea23` (2026-04-21) | 118, 508, 3280 | 2024–present FDA ZIP, `REFUSAL_ENTRY_2024-Oct2026.csv`, data record 50,318, physical CSV line 50,319 |

Both ZIPs were downloaded directly from FDA, matched their previously verified digests and passed CRC. Each contains an identical 100,514-byte `ACT_SECTION_CHARGES.csv` with 322 unique numeric IDs and SHA-256 `9093fed0aa317b9c3cd105f0970873e55e9591d4bfcac8be9553fb5537f9fbe9`. Both archived member timestamps read 2026-11-05 (local/unzoned ZIP metadata), although the ZIPs hold different action periods. Neither timestamp nor archive group is evidence that the enclosed dictionary wording applied at an action date.

All four reported IDs map uniquely to reproduced numeric dictionary rows. The [FDA public legacy glossary](https://www.accessdata.fda.gov/scripts/ImportRefusals/index.cfm?action=main.violations) separately corroborates all four display labels, section references and exact statement text digests. Its HTML display is corroboration, not a standalone numeric-key authority. The [modern FDA dashboard CSV](https://datadashboard.fda.gov/oii/download/ACT_SECTION_CHARGES.csv) returned 403 on this run and was not used. Do not interchange FDA editions or presume that an apparently similar label has the same section/statement in both reference files.

**Discriminating key:** use exact `ASC_ID`. `FRNMFGREG` appears for 3280 and 3741 with different section references. `3741` was not reported on either observation and is retained only as a negative-control example. Label-only, display-source-code and zero-padded strings do not resolve; the absent canonical ID `999999999` returned no match. No fallback, substring match or zero-imputation.

## Replay and use

```sh
python lanes/g/build_charge_reference_receipt.py --retrieval-date 2026-12-01 > /tmp/fda-charge-reference-receipt.json
cmp /tmp/fda-charge-reference-receipt.json lanes/g/charge-reference-receipt.json
node --test tests/fda-charge-reference.test.mjs
```

The builder reads only first-party FDA originals and the two previously admitted opaque action IDs, whose identifiers it reconstructs and checks from the exact original source grain. No ImportDemo input, paid service, credentials, raw entry key, unpublished data, or complete original dictionaries are bundled. Live glossary bytes may change; compare a new replay explicitly rather than overwriting the prior receipt. Four regression checks cover both observations, both dictionaries, the public corroboration and fail-closed keys. No app runtime or Pages change. Once independently reviewed, wire the receipt into the two existing in-app evidence records using the retained dictionary-vintage disclosure and no action interpretation.
