# G: FDA refusal charge references in app

This reader displays the exact numeric charge IDs FDA reported on the two refusal lines already in the integrated release. It joins the merged [source receipt](../../lanes/g/charge-reference-receipt.json) ([source replay and scope](g-fda-charge-reference-receipt.md)) on the opaque refusal observation ID, archive ID and original digest, FDA-reported FEI, refusal date, and original row locator. The receipt’s exact refusal CSV member must belong to the matching archive group, so swapping the two genuine archives cannot attach the wrong source. A changed source or identity, incomplete mapping, or different record hides the reader. There is no lookup by charge label.

| In-app record | Numeric charge IDs (ASC_ID) |
| --- | --- |
| [Diagnostica Stago - Taverny Site](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/trade?country=US&record=fda-refusal-line-ee838b169652dd678ca0), 2012-07-13 | 2020 |
| [Tcoag Ireland Limited](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/trade?country=US&record=fda-refusal-line-ca5a98fe036e92e7ea23), 2026-04-21 | 118, 508, 3280 |

The screen shows numeric ID, dictionary code and source section, and the exact source archive link. Its 2026-11-05 ZIP member date is packaging metadata (no time zone); it is not the refusal date or a known effective date for wording. No FDA statement prose, private records, actions or outcomes, interpreted regulatory conclusions, shipments, rates, product or SKU attributions are added. No new claims, data release schema, source inventory or coverage assertion.

Verify with `npm run validate && npm test && npm run build` and `npx playwright test tests/refusal-charge-evidence.spec.ts`. From Global trade open either exact refusal. The reader does not require a request to an FDA site; the source ZIP is an optional outbound link. Browser Back returns to the evidence list and the record link works on direct load.
