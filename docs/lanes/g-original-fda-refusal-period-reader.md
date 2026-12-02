# G/I: separate original FDA refusal archive periods in the Trade audit

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7342868787) · `dot/fda-original-archive-periods`.

One native disclosure stays inside **What the FDA records cover** on the Trade page, in All/U.S. evidence without an individual finding. It still starts collapsed at 2011–2013. Its two local keyboard-selectable period buttons do not write to the URL, create browser history, change search/jurisdiction, combine totals or affect the separate Germany and France/Ireland legacy report readers. Back from an individual refusal restores the same collapsed default as before; Back within the Germany report route preserves the locally selected open archive audit if it stayed visible.

| Separate original archive period | Unique original source lines | Exact later FDA filed FEIs screened | Control and other limits |
| --- | ---: | --- | --- |
| 2002–2006 | 91,411 | 2245451, 3001573851 | [#155 source-only receipt](g-2002-06-filed-fei-screen.md); no exact or ambiguity candidates in those rows, no previously published refusal in this member |
| 2011–2013 (default) | 129,639 | 3001573851, 3003943960 | [#152 original screen and #153 reader](g-2011-13-filed-fei-audit-reader.md); no exact or ambiguity candidates, distinct existing July 2012 Taverny control only |

The audited labels and address-record anchors are from the later FDA filing: the 2026-11-30 member packaging date is not evidence of historical identity continuity or period operations. These are separate searches of exact FEI plus full manufacturer label against each source's recorded refusal dates, not general company absence, site/operating status, origin, routes, completed shipments, an importer role, or a rate. Both missing national ZIPs and Shipment Details scope are unchanged.

The [earlier runtime projection](../../lanes/g-2002-06-filed-fei/runtime.json) is an allowlist of the reviewed #155 receipt (SHA-256 `a14f6a4d2f98549c483dd6a9b06593848b93b2e12ffe0edb81736d5012d55c06`). It carries only the exact checked display/date/locator/year fields and official URL/fingerprints, not raw original content, technical data, or source replay internals. The 2011–2013 runtime and canonical release are unchanged. The optional original audit link is not requested during ordinary use.

Validate with `node --test tests/original-fda-refusal-archive-audit.test.mjs`, `npm run validate && npm run build` and production `npx playwright test tests/original-fda-refusal-archive-audit.spec.ts tests/de-refusal-report.spec.ts`. 1440px/320px browser paths use real offline keyboard selection, verify separate counts, dates and controls, preserve the other report and native Back behavior, and assert no extra requests and no out-of-scope or CSV/JSON export data. No new app record, route, STATUS, workflow, stage or deployment change.

## Integration note

The [initial exact push run](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/46864484937) correctly exposed an application-wide historical-refusal test that forbade the 2002 archive fingerprint before this separate supporting reader admitted it. The final tests assert that exact fingerprint in the standalone 2002 audit and keep it out of the existing canonical Irish refusal detail and both CSV and JSON downloads. The existing production exclusions for the full historical address receipt, unrelated archive digest and row-level metadata remain. No historical refusal address runtime was changed.

The reviewed forward integration starts from landed [#157](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/157), main `16221e8e8ca1170eca6d5934b0a739f475d70873`, retaining both FDA device-label and Trade readers. The linked Issue #1 records the exact combined local and hosted PR/push test receipts.
