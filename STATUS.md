# Current status — 2026-12-01

**Phase: first bounded public demo deployed and verified; second bounded demo in review. Not client-ready.**

- Project guide created and master issue #1 established.
- Separate public repository confirmed; no need to alter ImportDemo or FacilityTest.
- [First bounded public demo](https://jhennessy-pharm3r.github.io/TradeIntelligence/) verified at source `3ce989d`, release `integrated-2026-12-01-142fb2ff0651`, and [Pages run 46734138937](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/46734138937). Live asset hashes and core browser navigation were independently checked. The demo does not represent full V1.
- Upstream ImportDemo snapshot inspected at commit d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf. Its historical manifest then reported 67/130 months member-validated, 66 full ZIP hashes, 248,068,055 rows scanned, 7,679 exact manufacturer-FEI matches and 1,164 name candidates. This is an upstream checkpoint, not a current verified Stago shipment count. Recheck current upstream at each ingestion and pin exact commits. The current upstream data may have advanced; stale README text is not authoritative.
- Upstream catalogue reports 129 parsed US references; original SDS inventory is not reviewed formulation data. Some facility records were user-provided seeds; public-only gate required. Original 510(k) family evidence includes K061805 and K260214; no inferred current SKU or shipment link. FDA importer declarations are not customs importer-of-record entries.
- FacilityTest offers public facility identity and selected source adapters; private workbooks, private index exports and insurance workflows are excluded.

## Reviewed demo assembly work
- The second candidate combines the bounded FDA role scenario and country-specific refusal coverage, the expanded product passports, in-app catalogue evidence, and the external-partner taxonomy. See [catalogue reader](docs/lanes/in-app-source-evidence.md), [trade coverage](docs/lanes/g-scoped-coverage-ui.md), and [partner and corporate history](docs/lanes/external-partner-taxonomy.md). These artifacts do not change the live demo until a separate verified Pages dispatch.
- Organization and Trading Partners are separate: corporate history and group members are categorized under Organization. Unknown-affiliation product roles remain in supporting evidence; their presence does not establish an external counterparty.

## Next actions
1. Review the latest exact branches and CI from issue #1 before making new changes.
2. Verify exact-head application review and CI, then package the in-app evidence and corrected organization taxonomy for the next demo.
3. Continue P0 evidence, identity and archive work. Verify reviewed demo updates through the existing manually dispatched Pages workflow and live asset checks.

## Known blockers
Full global product, material, trade and partner scope remains incomplete. Public source access and reuse rights may limit evidence display. Pages updates still require reviewed immutable artifacts and a manual workflow dispatch. Do not close issue #1 until all applicable launch gates are met or owner explicitly accepts scoped blockers.
