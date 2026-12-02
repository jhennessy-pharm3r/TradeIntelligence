# G/I: Germany-selected FDA legacy refusal report reader

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7338569213) · branch `dot/g-de-refusal-report-reader`.

Trade offers an opt-in, same-tab report reader. Open **Germany-selected FDA refusal report** or use `#/trade?country=US&refusalReport=DE`. `refusalReport=DE` selects only the reviewed source check; Germany is not the app's evidence jurisdiction, a country of origin, destination, trade route, role or customs importer. Evidence search and the canonical filter context are retained (All or United States); they do not recalculate the report. Other jurisdictions, other sections and canonical record details do not show it. Unknown, duplicate and wrong-case report selectors display no figures.

The minimal [runtime projection](../../lanes/g-de-legacy-refusals/runtime.json) is equality-checked against [#134's exact coverage receipt](g-de-legacy-refusal-report.md), JSON SHA-256 `b2ed8b5379c62762095695dfbbf2be8baec5d1ede8a1c192dd9b00d219537cec`. It displays 60/60 Germany-selected months in 2019–23, 1,752 displayed refusal lines, year rows and the no-match result for one exact preverified reported FEI and name. This is not a company-wide zero, physical shipment observation or rate. The original 2019–23 ZIP is expressly 404 captured HTML; the report isn't the missing national original. January 2024 is a separate 42-line independent exact-key and FEI/name control, not additional screened history. Dates, source scope, original member name, CRC32 and hashes are readable in-app. Only the official legacy selector and rolling control ZIP are optional outbound audits. A live ZIP may have changed; verify the reviewed fingerprint.

No raw response, per-month hash inventory, scraper or remote request is bundled. Existing France/Ireland screen, canonical findings/sources/downloads, shipment and importer coverage are unchanged. Browser checks cover exact desktop/320, keyboard access, native Back/Forward and opener restoration, direct URL, wrong report/jurisdiction/record/page negatives, no outbound after load and production bundle boundaries.

```sh
npm run validate && npm test && npm run build
npx playwright test tests/de-refusal-report.spec.ts
```

This is a scoped app reader, not a national archive recovery, live publication, source permission decision, or human V1 acceptance.
