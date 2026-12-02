# G/I: two separate Germany-selected FDA refusal report periods

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7341160622) · `dot/g-de-refusal-report-periods`.

The existing Trade reader keeps its [2019–2023 data and original route](g-de-legacy-refusal-reader.md). The period links also open a distinct [2014–2018 report check](g-de-legacy-refusal-2014-18.md) in the same section. The selected period is announced and has its own period-limited counts, calendar-year rows, source fingerprint disclosure and boundary control. The two periods are never added together.

| Selected Germany report period | Reconciled months | Report refusal lines screened | Advertised national ZIP | Separate original-file control |
| --- | ---: | ---: | --- | --- |
| 2014–2018 | 60 of 60 | 2,360 | `Import_Refusal_2014-2018.zip` returned HTTP 404 HTML | December 2013: 44 exact Germany-selected line keys and displayed FEI/name values |
| 2019–2023 | 60 of 60 | 1,752 | `Import_Refusal_2019-2023.zip` returned HTTP 404 HTML | January 2024: 42 exact Germany-selected line keys and displayed FEI/name values |

Both checks screened FDA-reported FEI `3003943960` with the exact displayed name `TCOAG DEUTSCHLAND GMBH` and found no match within each checked period. This is not zero company-wide refusals, origin/site proof, shipment totals, importer-of-record evidence, route data, a denominator or a rate. Neither missing national archive is recovered. The [France/Ireland scope](g-scoped-coverage-ui.md), national archive and Shipment Details coverage, canonical release/source/finding counts and Evidence Library CSV/JSON remain unchanged.

- Existing link `#/trade?q=Tcoag&country=US&refusalReport=DE` opens 2019–2023. Adding the exact `&refusalPeriod=2014-2018` opens 2014–2018. No second encoding for the original period. Unknown, empty, orphaned or duplicate selectors do not show figures.
- The selected period stays a Trade-specific link, not an evidence jurisdiction, canonical record or new global filter. Picking a period preserves the current search and U.S./All evidence scope; unrelated jurisdictions and finding details do not activate the reader. Native Back/Forward restores the prior period and focus, or returns to the original Trade opener. The disclosure is separate for each period.
- The browser receives only the two independently reviewed small projections. The 2014–2018 [static projection](../../lanes/g-de-legacy-refusals-2014-18/runtime.json) is a field allowlist of landed #145 (`4c3520ce763636f8b04a82091ad17de16f18698f`, receipt SHA-256 `78e4379f6c40328df50598fac44d20d261998fb9b37a64c3fabae14cf4557af2`). No per-month hashes, raw rows, form request plumbing or third-party runtime calls are bundled. Optional official FDA links are for audit only.

Validate with `node --test tests/de-refusal-report.test.mjs tests/canonical-evidence-path-inventory.test.mjs`, `npm run validate && npm run build`, and `npx playwright test tests/de-refusal-report.spec.ts` against production preview. The desktop and 320px browser paths cover the existing and new direct links, scope negatives, keyboard and real Back/Forward after going offline, report period/source separation, no additional requests and no receipt leakage in production JavaScript. No release, deployment workflow, stage/pin, STATUS or live/public changes.
