# D/I: exact Destiny MAX source label inside Products

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7335640208) · branch `dot/accessgudid-destiny-reader`.

From **Products & materials**, follow **View AccessGUDID equipment label evidence** in the [expanded reader](d-i-accessgudid-tcoag-equipment-reader.md). This opens the U.S. scope with the existing query intact, at `#/products?country=US`. The one record can be filtered by its exact DI, public key or other displayed record fields. Details and evidence audits are available locally; either original selector or the terms link opens only on explicit activation.

This supporting record comes only from the [reviewed #121 receipt](../../lanes/d-i-accessgudid-destiny/receipt.json), SHA-256 `802ebf956f537057fe8421d5a2e95e4172f297275c35a4d7468909197d9aff0e`. Its two original lookups are the same record, not two observations. Keep the as-filed labeler, literal model text and explicit catalogue null distinct from any legal entity, vendor, equivalent model, site, role, SKU or trade relationship. The publication and public-version dates describe the source record, not current FDA status, manufacture or availability.

The canonical release is explicitly scoped to `stago-group`. Putting this unresolved as-filed labeler in that release would count it as part of group evidence without the required linkage. The reader instead sits beside the Products passport section without entering its groups or touching the app root. One supporting original label, zero new canonical claims/sources, export rows, market joins or partners. The official bytes stayed outside Git; no clinical/operating data, contacts, GMDN, D&B or source contents added.

Source replay: see [#121 handoff](d-i-accessgudid-destiny.md). App QA: `npm run validate && npm test && npm run build`, then `npx playwright test tests/accessgudid-destiny-reader.spec.ts`. Covers source hash, literal scope, desktop/320 px offline keyboard entry and audit, native Back/Forward, unsupported alias/search/country/record and Organization/Trading Partners/export negatives. No new canonical pin, stage, workflow, live or upstream change.
