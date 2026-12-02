# H/I – supporting evidence for six held role leads

[Scope on issue #1](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7346339531). Source: [#185 / pinned cohort handoff](https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/3adb1698af55f662b1f98a00215190a064a41642/docs/lanes/h-external-role-qualification-cohort.md), merged `3adb1698af55f662b1f98a00215190a064a41642`. This is a supporting view, not new Trading Partners entries or a source ingestion. No sources fetched or reopened for this change.

Go to Evidence Library without a search, jurisdiction, or selected finding. The default one-paragraph summary explains that six reported roles were reviewed; none met the standard for counting an external partner. That is not evidence that Stago has no external partners. One native disclosure presents each lead's known role, why it is held, and what would verify it. Each has a nested optional source disclosure showing the reviewed publisher, portal host where applicable, access grade, source class/date (with meaning) and locator in the app. The open-in-new-tab cohort receipt is secondary, pinned, and optional. The panel is suppressed under an evidence filter or selected record and never appears in Trading Partners, Organization, or another route.

The [bounded browser projection](../../lanes/h-i-role-qualification-reader/runtime.json) contains only the six previously reviewed summaries and allowlisted source locator/date fields. It is separate from the full analytical receipt and the canonical data export. Source text, raw JSON captures, images, PDFs, personal information, equipment protocols and non-admitted financial or product attributes are not imported or packaged. This cohort intentionally distinguishes:

- **France:** SD Innovation is the first-party family page publisher. Frouard is an administrative SIREN lead, with no verified exact link to the manufacturer in the indexed Medigroup Vietnam filing. The second same-name record is a negative control, not a role match.
- **Triolab:** the source reports consolidation relationships with lapsed registrations, not verified current legal control or control at the date of a separate hospital award.
- **Medigroup:** all shown Vietnam portal records are official indexed-only with originals not verified. The annex publisher Stago and declaration publisher Medigroup Vietnam are distinct from Vietnam Ministry of Health as portal host. Filer field, authorization, and later filing are separate sources and do not establish ownership.

No repository release data, canonical claim/source IDs, exports, partner counts, organization profile or map, workflow, Pages pin, or deployment changed. The underlying `integrated-2026-12-02-1c67106a88e6` stays at 110 findings, 40 source records and 27 original-byte receipts. Re-run the tests below against a built local static app:

```sh
npm run validate && npm test && npm run build
npx playwright test --workers=1 tests/partner-lead-evidence.spec.ts tests/evidence-glossary.spec.ts tests/sds-index-coverage.spec.ts
```

Unit tests check the exact pinned six lead/date set and scope guard, separation from canonical identifiers, held counts and exact canonical publisher/portal/access distinctions. Desktop and 320px Chromium navigate all six disclosures via keyboard offline, verify the optional receipt link and omitted raw fields, and check filters, Back, JSON and CSV exports, and the unchanged Trading Partners view. Independent review and live rollout are separate.
