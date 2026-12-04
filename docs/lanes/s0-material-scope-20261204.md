# S0 — generic material cohort disposition, December 4

Base: `4de742d1ec265cbba001cee28ebf2db302fdced3`. Scope: initial material-only isolation; not full S0. Owner directive: [STAGO_CLIENT_READINESS.md](../../STAGO_CLIENT_READINESS.md). Claim: [Issue #1](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7411354972).

| Input / grain | Disposition | Public owner |
| --- | --- | --- |
| lanes/b-material-ordinary-packaging/receipt.json; five generic published examples, source ID uk-defra-ordinary-packaging-examples, publisher update 2025-09-04; OGL metadata retained | Out-of-scope research: no exact Stago association; retain source, policy, and offline tests | None |
| src/public-material-receipt.ts and src/material-assessment/material-assessment.ts | Research-only boundary/model; no runtime imports | None |
| Historical FDA reagent reader; 17 source observations, 6 historical named families / 3 FDA decisions | Existing supported Stago evidence unchanged; 12 components, 2 subset components, 2 analytes, 1 test sample; not current formulation | Material assessment |
| Indexed accessory reader; 4 material/component observations, 3 exact REFs | Existing Stago evidence unchanged; indexed, not original bytes; no grade/current applicability | Products & materials, linked from Regulatory exposure |
| Official regulatory-source register | Contextual rule/source references only; no assessed Stago exposure | Regulatory exposure and source coverage |

Five removed generic rows: corrugated-cardboard, pet, glass, aluminium, steel (generic observations, not exclusion of supported Stago materials with matching names). Existing original-source scope and rights unchanged. No new source acquisition, admissions or changes to canonical release JSON. Source-row counts are frozen baseline and not added together.

Route `#/material-assessment` retained, with Stago historical investigation and product/regulatory links; generic selector/matrix and generic CSV/JSON retired. `#/regulation` replaces generic count with historical cohort count; no generic rows rendered. Existing research source/models retained and offline unit tests unchanged. Browser tests asserting retired generic UI are replaced with negative scope tests and positive Stago evidence, export, no-network, and screenshot checks. Existing historical reagent and accessory tests retained. Build manifest rejects three exact generic source/schema markers in any published asset; dependency test rejects research-only inputs reachable from main. Existing market data and tariffs are not touched in this increment; later S0 must remove unrelated payloads/entry points and reconcile all routes.

Validation: local GitHub checkout unavailable (DNS could not resolve github.com). Exact paired Quality, independent review, visual screenshot inspection, main Quality and staged/live manifest verification remain pending. No claim of actual before/after production size until exact candidate build. Keep current verified deployment as rollback. Do not release before gates.
