# C/G: FDA Enforcement Report companion in the recall reader

Organization → FDA facility address records → exact FEI 2245451 → FDA device recall records → an event → **FDA Enforcement Report for the product recall number**. Each of the seven existing recall product records has a separately labeled companion from the [source-only FDA report receipt](c-g-fda-enforcement.md); they still belong to the same four event IDs. The receipt compared 7 of 27 pinned legacy candidates; the other 20 were unassessed. No new recall events, report-level FEI, current status, affected site, manufacturer, owner, commercial REF/UDI, causality or trade conclusion. The FEI visible above belongs only to the CDRH recalling-firm record.

The local reader preserves the original firm initiation and CDRH posting definitions and separates posting from FDA's reported center classification date and report issuance. Each optional exact link opens a live FDA query in a new tab; the vintage, SHA-256 and `results[0]` locate the checked response. No network call is needed to display the app evidence. The local comparator is not proof of which build is live.

The [runtime file](../../lanes/c-g-fda-enforcement/enforcement-runtime.json) contains only exact identity/date anchors and source fingerprints. The adapter fails closed for the companions if any key is missing, duplicated, malformed or disagrees with the 7 existing curated CDRH record identities, firm names, date anchors or CDRH IDs; original recall and listing results are unaffected. Unit tests compare the runtime file against the independent receipt. The browser and asset tests check keyboard navigation, 320px, no automatic outbound access, and the absence of the proof, raw report fields and acquisition controls from built assets. Global counts, release, source pins and Pages are unchanged.

```sh
npm run validate && npm test && npm run build
npx playwright test tests/fda-recall-evidence.spec.ts
```
