# A/I/M: Native Back to an FDA facility opener

[Issue #1 claim 7336381212](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7336381212) · [source-class baseline and reproduction](https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/c690f608568792ad98a45f8fad6c626ac1e68af0/docs/lanes/i-m-source-class-traversal.md) in #128.

The exact baseline `67d3f961c1ae59ac3b6b5b881272710656dc14ee` restores the list and filters after Back from FEI 2245451, but leaves focus on the document body. The strict focused-opener test is red at 1440 and 320px in Chrome Headless Shell 145.0.7632.6.

Register the FEI result link with the existing app opener mechanism and a distinct `facility:<record-id>` key. Native Back can then return focus to the exact link in the original history entry, using the existing visible/exact-target/history-entry guards. No second focus algorithm, route/search change, timeout, new link or evidence data. Opening a bookmark does not invent an opener; a direct-detail return retains URL and filters without forcing focus to a guessed result. The canonical Evidence Library path is unchanged.

```sh
npm run validate && npm test && npm run build
npx playwright test tests/fei-history-focus.spec.ts tests/evidence-keyboard-return.spec.ts tests/fda-facility-evidence.spec.ts tests/route-search.spec.ts
```

New production checks use 1440 and 320px keyboard interaction and real offline Back/Forward after load. They visit exact FEIs 2245451 and 3001573851 under different queries, verify the evidence context, assert the correct opener and exclude the other record, and check the direct-link no-opener control. They are not assistive-technology, physical device, human comprehension, new source access, staging or live QA. Once independently reviewed and merged, rerun the #128 source-class inventory and record its update separately.

## Queued search-to-detail ordering

The exact combined push [46820947417](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/46820947417) exposed a second 320px failure on FEI 3001573851 after switching filters. The strict native test now submits the real form and opens the exact FEI anchor in one task. It verifies the browser issues (1) the older hash notification ending at the new list while the live URL is already detail, then (2) the exact list-to-detail hash notification. On the old combined bytes both widths restore the correct list and fail strict opener focus. No test hold or arbitrary delay is needed.

The focus dispatcher keeps the pending click only when the stale event ends exactly at its origin and the current URL is already its target. Actual binding still requires exact notified old and new URLs and current target. If the prior notification already rendered that exact detail, matching confirmed metadata is recorded for the rendered detail, without re-rendering or moving focus. Ordinary wrong notifications still clear pending. Existing history entry and visible unique target checks are unchanged. The deterministic and ordinary FEI, canonical keyboard, rapid search and Destiny cases use the same app runtime; no accepted data or release changes.

## Back before the destination notification

The #180 Quality attempt showed the correct filtered list and sole FEI opener in the accessibility snapshot, but no focus on that link. A controlled two-notification browser case on the unchanged production app reproduces the same symptom: search's earlier notification opens the detail from the current hash; the detail notification is held until native Back; the return link is visible but focus remains on the document body. This reproduces the ordering hazard, not a reconstruction of the failing runner's unrecorded event trace.

When the earlier notification ends at the clicked opener's exact origin and the browser is already at the clicked destination, record the opener in that destination's history state **before** rendering it. The late destination notification does not rewrite the Back entry. The new offline 320px test drives the real form, link, and native Back/Forward and asserts the notification order. Direct deep links without an opener and other history-entry guards are unchanged.
