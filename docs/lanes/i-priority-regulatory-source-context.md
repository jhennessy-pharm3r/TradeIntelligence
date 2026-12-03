# Priority regulatory source context

Four official publisher metadata slices address three priority workbench gaps: DEA listed-chemical category references, FDA CBER import and HCT/P category overviews, and FDA pharmaceutical database directory. No underlying control-list or database rows, exact applicability, authorization or product association. Human-derived reagents are not assumed to meet HCT/P or other CBER classifications.

## Cohort and provenance reconciliation

Receipt: [immutable four-source metadata receipt](https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/711b2dfc5352aa1b05d3cfcda60b278ef7df8355/lanes/i-priority-regulatory-source-context/receipt.json), Git blob ce2585f77f873ba924fc7d249bad2017fb4dec1b; reviewed 2026-12-03. Official publisher category/directory metadata reviewed via web search; not an original governing-text or database-byte replay.

- Selected metadata slices: 4; accepted in checked register: 4; rejected among this four-row cohort: 0; duplicates: 0; runtime catalogue rows added: 4; underlying original regulatory records admitted: 0; new canonical product, material or assessment claims: 0. Counts do not describe all publisher records.
- Exact IDs: us-dea-listed-chemical-catalogue, us-fda-cber-import-context, us-fda-hctp-context, us-fda-drugs-database-index. All index/manual; no effective interval.
- Total register on main: 38 slices, 11 jurisdictions; 14 original-checked bounded, 14 metadata only, 1 reuse hold, 2 access holds, 7 authority pointers. Not a count of laws or obligations. The four new slices are integrated in main, not independently verified on the live site as of this reconciliation.
- Source rights: bibliographic metadata and official link only; original material reuse not assessed.

## Actual validation receipts

Feature head 3da9bad01bf55a1e7406df1ede41be2e89c31c32, [Quality 47149699503](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47149699503), job 144407418217; exact merged main b5404ad0d4658d4e09f227fa95e9d549d60de44f, [Quality 47150861627](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47150861627), job 144411604138. Both hosted jobs green. Read actual job logs: exact input replay and FDA pin checks, npm run validate && npm test && npm run build, 314 model tests passed, 353 Chromium tests passed, 5 targeted FDA Firefox history checks, 4 headed Atlas Firefox checks, 2 headless fallback checks passed. Exact runtime manifest from both: 9e273099008195b0de2c8e84b96d43bc58b4fd1baf7cbff78f58edc9fe4dd1ed. Main model log explicitly passes the fixed register reconciliation, immutable receipt link and priority gap metadata tests. Follow-up regression additionally asserts exact equality of all runtime rows using this receipt to its four IDs. No new runtime or publication claim. Independent corrective review, reviewed release staging and HTTPS verification remain required.

This addresses the documentation finding in [#289](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/289#discussion_r4787825132); do not mark the original review resolved without independent confirmation.
