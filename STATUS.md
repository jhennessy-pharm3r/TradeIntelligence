# Current status — 2026-12-01

**Phase: first executive and evidence pilot in review. Not client-ready.**

- Project guide created and master issue #1 established.
- Separate public repository confirmed; no need to alter ImportDemo or FacilityTest.
- A/I: the first React/TypeScript/Vite pilot is on `dot/a-i-foundation`. It has six executive questions, linked evidence views, URL-preserved filters and an original FDA record behind the pilot claim. See [lane handoff](docs/lanes/a-i.md). This is not catalogue or trade coverage. Full A/I gates and Pages deployment remain open.
- Upstream ImportDemo snapshot inspected at commit d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf. Its historical manifest then reported 67/130 months member-validated, 66 full ZIP hashes, 248,068,055 rows scanned, 7,679 exact manufacturer-FEI matches and 1,164 name candidates. This is an upstream checkpoint, not a current verified Stago shipment count. Recheck current upstream at each ingestion and pin exact commits. The current upstream data may have advanced; stale README text is not authoritative.
- Upstream catalogue reports 129 parsed US references; original SDS inventory is not reviewed formulation data. Some facility records were user-provided seeds; public-only gate required. Original 510(k) family evidence includes K061805 and K260214; no inferred current SKU or shipment link. FDA importer declarations are not customs importer-of-record entries.
- FacilityTest offers public facility identity and selected source adapters; private workbooks, private index exports and insurance workflows are excluded.

## Next actions
1. Review the A/I foundation and integrate validated B/C/H and D/E evidence after branch review.
2. Establish versioned schema, ingestion release and initial independent UI using public evidence only.
3. Start P0 lanes and deliver reviewable PRs; update status and tracker after integration.
4. Verify Pages configuration and deployment, not just committed files.

## Known blockers
No independent upstream source replay; full global product/material/trade/partner scope incomplete; Pages settings not verified. Dot access/activation must be configured by owner. Do not close issue #1 until all applicable launch gates are met or owner explicitly accepts scoped blockers.

## Integration candidate 01
- Branch `dot/integration-01` stacks on A/I. Candidate release `integrated-2026-12-01-28dfc5c52f62`: nine documented records, eight public sources, three original-byte digests. Local build, four model checks and four Chromium checks passed.
- B/C/H PR #4 and D/E PR #3 supply pinned source artifacts; their full gates are still open. The integration candidate includes a verified product-to-evidence path for REFs 00801 and 58832, within source scope; it deliberately excludes any assumed shipment or permit finding.
- Next: confirm exact-head CI, independent integration review, then admit independently verified G refusal rows under separate refusal/entry-line coverage. Broader graph and P0 release gates remain open. No production deployment is authorized or claimed.

## Integration candidate 02
- Added two FDA refusal-line drill-downs with exact source locators and explicit missing archive groups. No Shipment Details rows, rates, or shipment counts inferred.
- Corrected regional catalogue scope and separately labelled related-record navigation that changes filters. Added byte-identical pinned replay to CI.
- Next: review exact CI and stack readiness, then expand the public evidence model and attempt original FDA Shipment Details replay; continue regulatory rule coverage without unverified obligations or scores.
