# G: Germany legacy FDA refusal-report coverage, 2019–2023

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7338220164) · Source-only branch `dot/g-de-legacy-refusal-report`.

## Source distinction

FDA's [public Import Refusals information](https://www.fda.gov/industry/fda-import-process/import-refusals) links the monthly [Import Refusal Report](https://www.accessdata.fda.gov/scripts/ImportRefusals/index.cfm). The legacy [download selector](https://www.accessdata.fda.gov/scripts/ImportRefusals/index.cfm?action=facades.intro) advertises `Import_Refusal_2019-2023.zip`; its exact [ordinary download](https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2019-2023.zip) returned HTTP 404 with HTML. No original 2019–23 ZIP was acquired or validated; this experiment does not repair either missing national archive group. The [current dashboard](https://datadashboard.fda.gov/oii/cd/imprefusals.htm) is separate, advertises an October 2016 floor and documents API authorization. We did not query that API or attempt to bypass a denial.

The [published legacy UI script](https://www.accessdata.fda.gov/scripts/ImportRefusals/JS/pageJS/intro.js) documents read-only public form requests `facades.getCountryProductList` and `facades.selection`. Use one scoped country `DE` and each calendar year/month; do not count the mobile duplicate controls as independent records. Each reconciled bin has an exact Germany summary count and matching primary selection row length, valid source-line shape and unique entry/document/line/suffix/date keys. A summary omission is a report-level no-results state only; a malformed or unavailable response remains unknown. Capture ordinary response status, size and hash without republishing the raw report or other firms' names/rows.

## Exact scoped check

The one preverified search identity is `3003943960` / `TCOAG DEUTSCHLAND GMBH` from the separately admitted [FDA filed identity record](https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/f702696c3c78da8ef6968d24f8a354e3103adb49/lanes/c-fda-identity/registration-identity-receipt.json). Case-only variation is accepted; a different displayed label is a separate nonmatch. No alias, cross-country or company-wide matching. This neither repeats nor changes the earlier 240 France/Ireland legacy bins.

For an independent positive control, January 2024 Germany is outside the target interval. It matched 42 of 42 full source-line keys and associated displayed FEI/name values against an exact separately reviewed [official ZIP](https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2024-present.zip) (6,773,157 bytes, SHA-256 `3600b9473c27352272a1abb58593331681cda5f3bf6260fdd5438212e33b164a`; `REFUSAL_ENTRY_2024-Oct2026.csv` CRC32 `87d108f3`). No unmatched keys or shared-key identity differences. This checks the method at one boundary, not complete ZIP equivalence for 2019–23.

On `2026-12-02` UTC, **60/60** Germany-selected calendar months (January 2019 through December 2023) reconciled. **1,752** distinct reported refusal lines in those bins were screened: 2019: 288; 2020: 369; 2021: 377; 2022: 374; 2023: 344. No bin was unknown, and no line matched the scoped exact FEI and name; no line carried that FEI under a different displayed name. These are scoped source observations, not a company-wide zero. The committed [receipt](../../lanes/g-de-legacy-refusals/receipt.json) preserves only scope, counts and original response fingerprints (SHA-256 `b2ed8b5379c62762095695dfbbf2be8baec5d1ede8a1c192dd9b00d219537cec`).

## Replay

```sh
python3 lanes/g-de-legacy-refusals/replay.py --captured-on "$(date -u +%F)" --output /tmp/fda-de-legacy-receipt.json
python3 -m unittest discover -s lanes/g-de-legacy-refusals -p 'test_replay.py' -v
```

If the rolling 2024-present ZIP changes, supply the exact reviewed original bytes with `--control-zip`; a different ZIP fingerprint is refused rather than silently substituted. The report is online and can change after capture, so compare a fresh replay as a separately dated observation. No credentials, cookies, raw report rows or keys, ZIP, new data projection, deployment or source-coverage percentage is committed.

A country selection is not a company's footprint, physical site or trade route. Reported refusals are not shipment counts, customs importer-of-record evidence, product or role claims, or rates. No exact match in checked bins is not proof of zero company-wide refusals. To close the national ZIP gap, obtain issuer-published original bytes and verify archive/member hashes, layout, record/date grain, population reconciliation and admission separately.
