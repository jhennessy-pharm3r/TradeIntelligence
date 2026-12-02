# F/I: U.S. administrative evidence screening batch

Companion to [the existing FDA role scenario](f-screen-demo-ui.md), [the UDI labeler scenario](f-udi-labeler.md), and the [December 2 execution directive](../LAWRENCE_NEXT_PHASE_2026-12-02.md). This batch is a supplementary review function in Regulatory Exposure. It adds **zero** Stago, product, shipment or canonical regulatory assessment records.

## Function and grain

The app asks about an explicitly hypothetical ordinary, nonhazardous U.S. device. It never reads an actual entity, product, material, URL search or country filter as a scenario fact. Answers are session-local, unsaved and never transmitted. The 4 executable topics are independent: establishment registration vs product approval, 510(k) decision vs cited number, AccessGUDID device identity, and three selected commercial invoice attributes. The data declares check labels and their evidence boundaries, exact locators and source paraphrases. A common evaluator returns:

- **Not assessed** for incomplete scope, unsupported jurisdiction, actual/other scenario, another date, unrecognized facts or unsupported fields. No checks appear.
- **Evidence incomplete** if the hypothetical scenario is in scope but any selected fact is unknown or supplied from a different type of record. **Resolve conflicting evidence** takes priority when a user reports a conflict, without erasing other gaps.
- **Selected evidence reported available** means only that the user marked these narrow fields present. It does not validate a document, interpret applicability or establish authorization, compliance, legal origin, tariff classification, duty, permit or shipment.

The UI keeps the original FDA role and UDI scenarios separate. Topic changes clear facts and date; all changes clear the prior result. A control or definition is never a current external data query.

## Exact source scope and counts

- **12 of 12** admitted primary public URLs with original HTML captures and dated SHA-256 / byte counts: 3 eCFR section snapshots, 2 FDA informational pages, 7 agency overviews. No source copies are distributed. One exploratory CBP Help URL was not admitted; capture alone was not sufficient evidence.
- **4 executable topics / 9 checks / 5 referenced source documents**. § 807.39, § 807.97 and § 141.86(a)(3), (4) and (10) are evaluated only as reviewed text dated **2026-11-27**. FDA public page dates, including AccessGUDID’s **2018-03-23** label, are descriptive content vintages; the AccessGUDID evidence-quality topic is pinned to the **2026-12-02** retrieval. Agency pages are references, not legal effective dates. Legal interval is deliberately null rather than inferred; no date range, exemptions review, legal applicability, future dates or law-change reconciliation is claimed.
- **7 authority referrals, zero executable checks** for controlled-substance, animal origin, wildlife, biological/public health, environmental chemical, hazardous transport and sanctions topics. The reference links only to overview-level authorities; no applicability/transport/permit/sanctions predicates, parameters or decisions are implemented. A qualified specialist must determine the relevant authority and scope. Unknown is not clear, prohibited or noncompliant.
- **0 product, material, establishment, trade or permit evidence rows added**, no change to executive counts, canonical release ID, Pages workflow or upstream apps. No shipment metadata or actual business/identity record may be entered.

## Validation and independent review

Build, public release validation, 171 app unit tests (6 new), 8 existing FDA-role engine tests, and 12/12 exact source capture replays passed. The targeted Chromium suite checks both existing FDA tools plus the new evidence screen on desktop and a 320 px viewport.

- `python lanes/f-administrative/replay.py` checks expected landmarks at official URLs; alternatively `--cache <directory>` reads previously downloaded `<source-id>.html` files. Original capture SHA-256 and byte lengths are pinned; agency rolling markup and eCFR full-page wrappers can vary. Reports are explicit about an exact original match versus landmark re-verification.
- `npm run validate && npm test && npm run build`; `node --test lanes/f/screen.test.mjs`; `npx playwright test tests/administrative-evidence-screen.spec.ts tests/fda-role-screen.spec.ts tests/udi-labeler-screen.spec.ts`.
- Independent review should confirm the ordinary administrative interpretation, ensure date and identity grains stay separate, and rescope any future actual product evidence attachment rather than using this scenario as a join. Regulatory-only mount via `src/FdaRoleScreen.tsx` avoids shared app shell modifications. No merge or deployment in this batch.
