# I/M: Canonical evidence-class path checks

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7332187318) · [V1 open-gate matrix](m-v1-open-gate-reconciliation.md) · original inventory baseline main `aca99fbbd89320cbf44bace42cc59282ef2231e9`; updated for the four reviewed AccessGUDID equipment records (Issue #1 [claim 7332604822](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7332604822)).

This test-only inventory covers the evidence published in release `integrated-2026-12-02-1126c277b2e0`, canonical JSON SHA-256 `d12e977a850735201d11d27d7dafcea330d8b923f3fb9bfe5d5d922cd04fba35`. It partitions **37 canonical source IDs used by 107 findings** into **18 explicit source classes**: 24 original-byte, 6 official-index, and 7 first-party-record sources. Classification is by the record and access grain, not by legal effect, issuer endorsement, availability of a current URL, or how many findings a source supports.

The [exact inventory](../../tests/fixtures/canonical-evidence-paths.json) lists every source ID once, a representative source/record, an exact filtered entry URL and detail URL, and the date or known date scope to check. Each browser path opens the representative from its topic or the Evidence Library by keyboard at 320px, reads issuer, locator, exact date meaning or unknown, retrieval date, access status and the finding's scope limit, checks the unchanged optional original audit link, then uses Back to restore the filter and focused opener. The normal static page loads before the test switches Chromium offline; it never requests any regulator or document in the evidence path. One path **per class**, not one path per source/finding, is asserted.

| Source class | Source IDs | Exact representative | Date kind checked |
| --- | ---: | --- | --- |
| Direct FDA premarket decision lookup | 1 | `fda-k852848-decision` | Record date: `1985-10-10` |
| FDA premarket decision bulk archive | 1 | `fda-decision-jpa-k212183` | Decision date: `2023-06-07` |
| Company corporate history, affiliation and subsidiary records | 5 | `stago-former-us-name` | Documented date: `1985` |
| Company-reported site directory | 1 | `stago-lemgo-site` | Record date: `No exact date reported` |
| Officially indexed device role declaration | 2 | `partner-tcoag-makes-00801` | Filing date: `2026-04-29` |
| Manufacturer-described distributor directory | 1 | `partner-stago-distributes-aggregometer` | Source page last updated: `2019-08-01` |
| Officially indexed listed-device authorization annex | 1 | `role-medigroup-authorization-2024` | Letter date: `2024-10-25` |
| Officially indexed securities filing about a business transfer | 1 | `org-trinity-coagulation-assets` | Documented date: `2010-04` |
| Officially indexed court decision about a merger | 1 | `org-stago-instruments-merger` | Documented date: `2007-04-30` |
| Original company catalogue PDF and edition | 4 | `product-catalogue-order-2024-00741` | Catalogue file edition: `2024` |
| Original FDA refusal archive line | 2 | `fda-refusal-line-ee838b169652dd678ca0` | Record date: `2012-07-13` |
| Original transaction-party announcement | 2 | `org-stago-ownership-purchase-reported-2026` | Documented date: `2026-04-29` |
| Original competition authority decision | 1 | `org-stago-ownership-authorization-2026` | Documented date: `2026-02-11` |
| Original company shareholder or market chronology | 2 | `org-tr-direct-operations-2016` | Documented date: `2016` |
| Original historical company ethics annex | 1 | `org-tr-albio-subsidiary-2017` | Documented date: `2017-12` |
| Original SFDA combined-role notice | 2 | `evidence-sfda-sa-07-09-25-1038` | Published: `2025-09-14` |
| Original AccessGUDID public identity response | 8 | `gudid-03607450000030` | Device publication date: `2022-12-09` |
| Officially indexed equipment insert | 1 | `product-vn-indexed-insert-39430` | Displayed signature date: `2022-11-02` |

## Coverage, exclusions and replay

- The audit link and visible access label are not a licence check or a fresh original download. The unit check validates the release's `link-only` policy and unchanged claims. No original document is fetched, shown as a full copy, or bundled by this test work. The browser does not assert that the UI displays licence terms; it verifies the evidence available without leaving the app and its limitation text.
- Supporting-only FDA facility/listing/recall/Enforcement records and archived role pair, FDA named-model review, Irish CRO history, Pakistan DRAP/CUIN, Canada/Brazil equipment, Greece/Colombia notices, SDS bibliography, historical USITC, country map, and hypothetical screens are not canonical sources in this release. Opening the canonical K212183 decision can also show a separately tested supporting panel; it does not count as a second representative source. The representative FDA refusal line is not a shipment; there is no admitted Shipment Details source class. Broader source/member validation, source access, precise rights, human usability and deployment gates remain open.
- The inventory fails on unclassified, stale, duplicated, orphan or wrong-access source IDs, changed release bytes, and unavailable representative routes. Missing or newly admitted classes require exact source review and a tested representative before updating the lock. Keep this file, the test fixture and scoped tracker receipt aligned; do not add tests that treat absent cases as verified or infer external partners from reported roles.
- This is local production Chromium evidence, not Windows/mobile assistive-technology or human testing, current source retrieval, full availability in every market, an updated immutable stage, or live verification.

```sh
npm run validate && npm test && npm run build
npx playwright test tests/canonical-evidence-path-inventory.spec.ts
```

Use the [stage/live operator checklist](m-public-pages-verification.md) only after a separately reviewed deployment decision. This path inventory is test-only. The reviewed equipment increment advances canonical data only on main once integrated; it does not change the workflow, queue or live deployment.
