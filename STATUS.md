# Current status — 2026-12-01

**Phase: first bounded public demo deployed and verified; cumulative bounded demo staged, awaiting manual Pages dispatch. Not client-ready.**

- Project guide created and master issue #1 established.
- Separate public repository confirmed; no need to alter ImportDemo or FacilityTest.
- [First bounded public demo](https://jhennessy-pharm3r.github.io/TradeIntelligence/) verified at source `3ce989d`, release `integrated-2026-12-01-142fb2ff0651`, and [Pages run 46734138937](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/46734138937). Live asset hashes and core browser navigation were independently checked. The demo does not represent full V1.
- Upstream ImportDemo snapshot inspected at commit d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf. Its historical manifest then reported 67/130 months member-validated, 66 full ZIP hashes, 248,068,055 rows scanned, 7,679 exact manufacturer-FEI matches and 1,164 name candidates. This is an upstream checkpoint, not a current verified Stago shipment count. Recheck current upstream at each ingestion and pin exact commits. The current upstream data may have advanced; stale README text is not authoritative.
- Upstream catalogue reports 129 parsed US references; original SDS inventory is not reviewed formulation data. Some facility records were user-provided seeds; public-only gate required. Original 510(k) family evidence includes K061805 and K260214; no inferred current SKU or shipment link. FDA importer declarations are not customs importer-of-record entries.
- FacilityTest offers public facility identity and selected source adapters; private workbooks, private index exports and insurance workflows are excluded.

## Reviewed demo assembly work
- The earlier reviewed stage ([#22](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/22), source `c09eed0`, release `integrated-2026-12-01-944bd78fdbbc`, stage `09a0a77`) combines the bounded FDA role scenario and country-specific refusal coverage, the expanded product passports, in-app catalogue evidence, and the external-partner taxonomy. See [catalogue reader](docs/lanes/in-app-source-evidence.md), [trade coverage](docs/lanes/g-scoped-coverage-ui.md), and [partner and corporate history](docs/lanes/external-partner-taxonomy.md). These artifacts do not change the live demo until a separate verified Pages dispatch.
- Organization and Trading Partners are separate: corporate history and group members are categorized under Organization. Unknown-affiliation product roles remain in supporting evidence; their presence does not establish an external counterparty.

- Cumulative candidate stage `7aa9e80`, source `cfa6431`, release `integrated-2026-12-01-0d645a07546f`: 96 findings, 28 sources and all 28 production browser checks. It replaces only the queued candidate for the next manual dispatch, not the currently live demo.

## Data and logic parity work
- [ImportDemo parity inventory](docs/lanes/importdemo-parity.md) (#23) independently verified 34 unique data dependencies of the two upstream Stago entry points against `d9f53ce`. The ledger tracks gaps, source scope and upstream logic; this is not full migration.
- [Türkiye/Saudi evidence](docs/lanes/bh-market-evidence.md) (#24) is merged to main. The Saudi notices are two distinct, dated observations of a combined role, not evidence of ownership or an external trading partner.
- Four official AccessGUDID identities (#25) and the Türkiye/Saudi scope are integrated together in #27. New official 510(k) evidence (#30) adds eight exact device decision records. Queued cumulative candidate `integrated-2026-12-01-0d645a07546f` also integrates 44 newly verified catalogue observations (#34), with 96 findings, 28 sources and 16 original-byte receipts in total.
- FDA refusal charge references are independently verified (#29) and readable within the two existing refusal records on main (#32). Four exact numeric IDs, with packaging vintage distinct from refusal date; no additional refusal lines, outcomes, physical shipments, or rates.
- USITC historical reference data (#26) is merged as reference only: 470 observations across five dated editions; separate printed parent fields and statistical child locators. The K app reader (#31) is merged and only provides historical reference, with stale results suppressed on invalid queries.

## Main after the pinned Pages candidate
- Current main data `integrated-2026-12-01-d16077fff5d9` has 103 findings from 33 sources (20 original-byte receipts). It includes four distinct milestones for one reported Stago ownership transaction (#39) and three exact Vietnam equipment insert observations (#40); checked indexed facts do not imply original insert bytes, full formulation, a new filing/role or dated legal closing.
- #37 provides seven exact FDA as-filed facility address observations and two unresolved weekly FEIs; #43 adds 12 selected equipment device listings under one exact FEI, with listing grain distinct from ownership, current status, approval or shipments. These readers do not add to company finding counts.
- #38 provides only two manufacturer SDS index bibliographies and aggregate access coverage. No individual SDS original was verified during the limited check.
- #41 adds a source-only historical address from the existing 2026 Irish refusal row; no new refusal or change to weekly registration status. The reviewed scoped in-app reader (#44) displays only the exact as-reported address and source.
- #42 improves executive source-vs-unmeasured communication and keeps tariff reference data separate. Browser QA passed; the human 60-second comprehension gate is still open.
- #48 adds an in-app evidence glossary. #50 adds a tightly bounded hypothetical US device-labeling reference as of 2026-11-27, not an assessment of an actual device. #51 separates the FDA filed address-country filter from evidence jurisdiction and leaves both unresolved weekly FEIs unassigned.
- #47/#49 show seven FDA product recall records across four existing reported event IDs for one recalling-firm FEI. #53/#55 link seven issued Enforcement Reports to those records without adding recall events, report FEIs, or affected facility claims. #54/#56 show one FDA-reported manufacturer/importer pair in a weekly archive snapshot, based on two cross-checked role rows. The archive does not establish a customs importer of record, the dates the relationship was in effect, or a shipment.
- [Per-path parity dispositions](docs/parity/importdemo-path-disposition.md) (#52): 11 verified projected subsets, 9 reference-only inputs, 11 open and 3 excluded out of the 34 pinned inputs at the comparison commit. These counts are not a completion percentage; check each linked scope and receipt.
- Exact integrated runtime source `c6ffa7acfaa66c9e2a5eabdb95d08079eafbe8e5` replayed byte-for-byte and passed 65 JavaScript, 8 FDA engine, 39 Python, and 49 production Chromium tests; all four build assets matched the local manifest `fa0daea7c6131a389db9f2396e881183eb13f205becc49564d90a9669613630f`. This is local build verification, not live site verification or human acceptance.
- None of these main-branch increments changed the pinned cumulative Pages artifact or the public site.

## Evidence Library parity after runtime qualification
- [#58](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/58) restores keyboard focus on Close and Back, including nested evidence and Source Register paths, without changing shareable filters. This is Chromium keyboard coverage, not a manual assistive-technology audit.
- [#59](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/59) downloads scoped public finding metadata as CSV and JSON, including exact source identifiers and locators. This excludes legacy full data exports, raw documents and any separate reader. No map equivalence is claimed.
- Combined runtime `2f86ee02d23a5a10f72c961ced94bd4ef56350fd`: 69 JavaScript and 57 production Chromium tests passed; the build used the same evidence release. Local manifest `5421379460d7b00bac010da60f0a7638e7388ff6396fe60b2dc5f28814eb2bb0`. See the [exact tracker receipt](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7330179456). The queue and live site are unchanged.

## Filed-address navigation and FDA model source verification
- [#61](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/61) documented the pinned legacy polygon behavior and found no verified site coordinates. [#62](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/62) independently replayed reviewed public boundary geometry for four country codes.
- [#63](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/63) adds optional offline outlines that mirror the existing text controls for seven exact FDA-filed addresses across four countries. Two unresolved FEIs remain text-only. This is not a site, company footprint, or trade map. 74 JavaScript and 58 production Chromium tests passed locally; exact runtime manifest `4b7e5ad3b384f596b222e996a618aa9476bc8090098588f12dd36a19ac57df40` and the [tracker receipt](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7330621633) are separate from Pages.
- [#64](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/64) independently verified one FDA review item naming a specific analyzer under a separate decision. This is a source-only receipt, not a new finding count, present-day compatibility conclusion for other models, or an app change.
- The stage and verified live demo are unchanged.

## Next actions
1. Review the latest exact branches and CI from issue #1 before making new changes.
2. Publish the presently pinned demo via its manual workflow, then verify exact live assets and the in-app views. Keep publishing status separate from the newer main-branch source.
3. Continue P0 evidence, identity and archive work. Verify reviewed demo updates through the existing manually dispatched Pages workflow and live asset checks.

## Known blockers
Full global product, material, trade and partner scope remains incomplete. FDA Shipment Details official manifest and representative ZIP links return HTTP 403; the 67 of 130 upstream monthly receipts do not establish independently replayed lines. The remaining 63 months are unknown. See [blocker and access checks](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7325537019). Public source access and reuse rights may limit evidence display. Pages updates still require reviewed immutable artifacts and a manual workflow dispatch. Do not close issue #1 until all applicable launch gates are met or owner explicitly accepts scoped blockers.
