# Workstream backlog

**Latest owner direction — 2026-12-04: Stago-only client edition.** [STAGO_CLIENT_READINESS.md](STAGO_CLIENT_READINESS.md) is the controlling scope, client experience and implementation sequence. Build on the existing application, not a restart. Include only Stago group products and evidence-supported relationships to its entities, facilities, materials, trade and regulatory exposure. Remove unrelated manufacturers, products, general Market Intelligence datasets/routes and generic examples from the published runtime, search and exports. Regulatory and tariff references are contextual to Stago investigations only. Preserve historical evidence, upstream source/research artifacts and reusable infrastructure; do not confuse keeping repository history with shipping unrelated datasets. Where earlier requirements call for broad industry/market dashboards or generic examples, this directive supersedes those requirements, not public-only, provenance, independent review, privacy or exact release gates.

**Current execution priorities and granular task states:** [DEVELOPMENT_MANDATE.md](DEVELOPMENT_MANDATE.md) and [NEXT_PHASE_STATUS.md](NEXT_PHASE_STATUS.md). Keep the latter updated each active session. The original lane matrix below remains the requirements baseline, not a claim of current task status. Owner-directed [DATA_CONSOLIDATION_PLAN.md](DATA_CONSOLIDATION_PLAN.md) defines immediate C00–C09 execution/acceptance: canonical identity/dedup/metric registry, all available Stago group imports/products/facilities, all-route UX consolidation, benchmarked performance and continuous verified release as P0. Existing lanes must satisfy these gates.

Master tracker: [Issue #1](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1). Status vocabulary: NOT STARTED, IN PROGRESS, BLOCKED, VALIDATED, DEPLOYED VERIFIED. Do not confuse an upstream artifact with a validated new-app feature. All lanes below start NOT STARTED until verified integration.

| Lane | Priority | Deliverable | Acceptance |
|---|---|---|---|
| A | P0 | Independent React/TypeScript/Vite frontend; executive briefing, responsive navigation, canonical schema, shared components | Six executive questions answered; no legacy UI dependence; deep links, browser history, filter state |
| B | P0 | Legal organizations, ownership history, aliases, brands, subsidiaries | Public claims and valid dates; no unsupported historical attribution |
| C | P0 | Facilities, site identity, activities, coordinates, FDA and international IDs | Seed-only excluded; no site/address/FEI conflation; site precision displayed |
| D | P0 | All discovered global catalogues, registrations, regional variants, family/SKU/UDI crosswalk | Source page and edition, deduplication, missing coverage |
| E | P0 | Original SDS/IFU/510(k) evidence, materials, species, components and analytes | Document-level and scope/date checks; exact REF vs family; no analyte-as-ingredient |
| F | P0 | Effective-dated US FDA/DEA/APHIS/USFWS/CITES/CDC/EPA/DOT/CBP/BIS/OFAC rules | Conditions, exceptions, authorities, citations, unknown-input test cases; no permit/violation inference |
| G | P0 | FDA historical trade and refusal archives; exact source-line matching | Every identified available period attempted; counts and checksums reconciled; no missing period zero; no line-as-shipment |
| H | P0 | Trading partners (distributors, suppliers, importers, manufacturers, representatives) | Dated roles, public evidence, no inferred partner presented as fact |
| I | P0 | Source viewer, evidence claims, glossary, metric definitions and coverage | Every executive finding/KPI drills to contributing records and sources; rights-aware internal document viewer |
| J | P1 | EU/UK/Canada and other priority-market regulatory rules | Jurisdiction-specific conditions, effective dates, verified legal sources |
| K | P1 | UN Comtrade/Census/Eurostat, tariff references, market context | Aggregate statistics clearly separate from company-specific observations; no FDA-to-HTS inference |
| L | P1 | Selectively use FacilityTest public site/hazard and regulatory adapters | Verified site joins, clear geographic limits, no unsupported loss conclusions |
| M | P0 | Integration, accessibility, browser tests, release verification and deployment | All P0 gates pass, tested desktop/mobile, real Pages URL verified against deployed commit |

## Sequence
Start A/I and canonical contract immediately; parallelize B/C/D/E/G/H; F depends on E and explicit jurisdiction inputs. Integrate each lane into the same data model, not independent dashboards. Build J/K/L after P0 foundations are stable; deliver all where public sources permit. Do not hold all progress hostage to one inaccessible public source: record blocker and continue independent work. A release may be scoped but must never claim exhaustive coverage.

## Lane handoff template
Create docs/lanes/<lane>.md with branch/PR, inputs and pinned commit, source URLs/vintage/hash, original and normalized row grain, downloaded/accepted/rejected/deduped/published counts, tests and logs, schemas, refresh/replay commands, UI integration, remaining blockers, next actions. Update issue #1 each milestone. Completion requires reviewable artifacts, not narrative alone.
