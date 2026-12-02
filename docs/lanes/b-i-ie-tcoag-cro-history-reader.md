# B/I — supporting Tcoag CRO name-history reader

[Issue #1 lane](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7331457994) · `dot/ie-tcoag-cro-history-reader` · baseline `c36618abd5b124dad7111f7f87b98d1d1ece7e02` (#75 landed). No new company claim, transaction or release/source/metric/export count. No shared pins, stage, deployment or upstream changes.

## Exact scope

In **Organization**, search for Tcoag and open **Tcoag Ireland Limited: group company formed**, the existing Stago year-level source finding. The supplementary **Irish CRO: company name history** section attaches only on that exact claim ID, corporate source and Organization detail route. It is not shown on the Trinity business-assets transaction, the similarly named FDA facility, a mismatched filter, Evidence Library or other sections. It creates no new route or relationship and never attaches by company name, date or another identifier. The original Stago and Trinity statements remain unchanged and unjoined.

The [reviewed source receipt](b-i-ie-tcoag-cro-history.md) admits one registered name event for Irish CRO company **482053**. The Gazette's right-hand first row on physical/printed page 3 records **DSB HEMOSTASIS LIMITED** to **TCOAG IRELAND LIMITED** on **23 April 2010**; its report window is **23–29 April** and issue date **30 April**. The separate CRO Company Records extract has company-registration date field **15 March 2010**, and name-effective field **23 April 2010**. The in-app layout keeps those field labels, dates and exact locators separate. None establish licensing/current status, parentage, current ties, operations, a physical site or FEI, a transaction milestone, or the formation of a group relationship.

Audit links to the Gazette source at page 3 and the official Company Records catalogue are optional. The verified minimal metadata includes the relevant PDF, ZIP and member hashes and distinguishes unzoned member packaging time from UTC retrieval and the 2010 events. The existing Company Records CC BY 4.0 attribution applies to the register metadata only; the Gazette is shown as facts and locator, not as CC-licensed material. No raw data, document, personal/address/status fields, control numbers, original metadata response or unscoped record counts are bundled.

## Verification

From repository root run `npm run build`, `npm run validate`, `npm test` and `npx playwright test tests/tcoag-cro-history-reader.spec.ts`. The positive 320px production check opens and audits the existing record by keyboard, preserves its scoped opener on Back, and rejects outbound/original-data requests; negatives cover other organization evidence, facility, Evidence Library, unavailable filters and proof-only fields in the bundle. The runtime projection is tested against the exact #75 receipt. Release JSON remains byte-identical (SHA-256 `a4ab936f91fd823804dbda53def04f88d7bbd6227c2a0cd46a99ed04aa83085d`).
