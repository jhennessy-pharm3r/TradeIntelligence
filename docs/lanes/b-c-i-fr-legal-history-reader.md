# B/C/I: Exact French legal name and registered-seat history in Organization

[Issue #1 workstream claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7349136078) · `dot/fr-legal-identity-history-reader` · [#205 exact source receipt](b-c-fr-gosta-legal-identity.md) · reviewed source merge `06f1dcbcce3626e79c7355404c4ccb4509050e02`.

Use **Organization → French Sirene register evidence → France → Legal names and registered-seat history**. This is not a second navigator. The existing legal unit SIREN **305151409** and its five selected administrative establishment records remain separate. Search the exact reported names or the namespaced identifiers, for example `#/organization?q=401011168&country=FR`, former **STAGO INTERNATIONAL**, later **GOSTA**, or either of its two reviewed registered-seat SIRETs. A direct exact query opens the record without moving focus away from Search. With no query, a compact keyboard-operable disclosure keeps the existing France view concise. An identifier search opens the selected legal-unit history; it does not assert a current office match or turn a seat ID into a company ID.

## Scope and source credit

- **1** legal-unit history keyed by exact SIREN. **6** dated observations from **4** of the **8** exact retained #205 sources, with audit publisher, capture date, exact locator, byte length, SHA-256 and optional official links. Sources carry their own dates and are not new entities or independent corroboration of the rename date. The other **4** originals are negative controls for two different legal units and are not included in the runtime file. No new source requests or verified events beyond #205.
- DILA **BODACC** published name observations 2025-07-24 and 2026-11-25, not the date a name changed. The latter also reports **2026-10-28** as the registered-seat transfer effect only. Two distinct administrative SIRET entries, their municipalities and old closure/new start are kept separate from name, map, site, operations or physical relocation.
- **INPI RNE** shows the **2026-11-02** deposit index and the **2026-11-18** profile update. Credit and display the update date as published. **3** document download responses were 500 on the original ordinary attempts; no original deed, signature, adoption/resolution or legal name effective date is admitted. The December 2 **DINUM** observation corroborates the later displayed name, not a dated corporate decision.
- DILA BODACC open-data terms, INPI RNE reuse and DINUM source attribution are visible in-app. Only bounded factual fields; no original documents, holder/owner/affiliate inference, full street addresses, raw/personal fields or blocked download links. Same-name controls remain in source QA and cannot be opened by their exact keys. This is not a current legal-status claim and does not join any external company or non-French roster record.
- **0** new canonical findings, canonical sources, map/site points, Export rows or Trading Partners. Canonical release stays `integrated-2026-12-02-1c67106a88e6` (110 findings, 40 source records, 27 original-byte receipts). No workflow, stage, live, shared routing or upstream changes.

The focused model test independently reconstructs the entire narrow projection and exact source audits from the pinned #205 receipt. To replay source acquisition outputs, use the retained originals as described in the [source-only handoff](b-c-fr-gosta-legal-identity.md); do not retry the unavailable filing links. A future record must add its own reviewed SIREN, typed dated observations, immutable source audits, and explicit unresolved fields rather than aliasing an existing name. To advance the rename gate, a public, applicable, independently verified exact resolution or filing with a supported date meaning is still needed.

```sh
npm run validate && npm test && npm run build
npx playwright test --workers=1 tests/fr-legal-history.spec.ts tests/fr-sirene-establishment-reader.spec.ts tests/organization-candidate-roster.spec.ts tests/organization-registry-dossiers.spec.ts
```

The browser checks cover 320px and 1440px keyboard entry, audit disclosure, exact in-form search without focus loss, country and same-name negatives, native Back/Forward, the previous Sirene and roster views, real offline after load, no outbound help requests or overflow, and the unchanged 110-row JSON export.
