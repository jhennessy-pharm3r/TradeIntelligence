# A/I/M: Native Back to an FDA facility opener

[Issue #1 claim 7336381212](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7336381212) · [source-class baseline and reproduction](https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/c690f608568792ad98a45f8fad6c626ac1e68af0/docs/lanes/i-m-source-class-traversal.md) in #128.

The exact baseline `67d3f961c1ae59ac3b6b5b881272710656dc14ee` restores the list and filters after Back from FEI 2245451, but leaves focus on the document body. The strict focused-opener test is red at 1440 and 320px in Chrome Headless Shell 145.0.7632.6.

Register the FEI result link with the existing app opener mechanism and a distinct `facility:<record-id>` key. Native Back can then return focus to the exact link in the original history entry, using the existing visible/exact-target/history-entry guards. No second focus algorithm, route/search change, timeout, new link or evidence data. Opening a bookmark does not invent an opener; a direct-detail return retains URL and filters without forcing focus to a guessed result. The canonical Evidence Library path is unchanged.

```sh
npm run validate && npm test && npm run build
npx playwright test tests/fei-history-focus.spec.ts tests/evidence-keyboard-return.spec.ts tests/fda-facility-evidence.spec.ts tests/route-search.spec.ts
```

New production checks use 1440 and 320px keyboard interaction and real offline Back/Forward after load. They visit exact FEIs 2245451 and 3001573851 under different queries, verify the evidence context, assert the correct opener and exclude the other record, and check the direct-link no-opener control. They are not assistive-technology, physical device, human comprehension, new source access, staging or live QA. Once independently reviewed and merged, rerun the #128 source-class inventory and record its update separately.
