# Global Trade Intelligence — authoritative project guide

**Product:** Pharm3r Global Trade Intelligence | Stago Public Intelligence Edition
**Scope approved:** 2026-12-01. Version 1 uses exclusively freely accessible public information. Version 2 may incorporate client-specific data; do not build around it now.
**Repository:** jhennessy-pharm3r/TradeIntelligence. This is a clean-sheet product; ImportDemo and FacilityTest are upstream research/data contributors, not UI templates.

**Current execution specification:** [DATA_CONSOLIDATION_PLAN.md](DATA_CONSOLIDATION_PLAN.md) · [measured baseline](docs/audits/data-consolidation-baseline-2026-12-03.json).

Owner direction 2026-12-03: review all datasets and pages, eliminate overlapping counts, link records with evidence, improve speed and client usability, and exhaust available public import, facility and product coverage for Stago and every subsidiary/historical identity. [DATA_CONSOLIDATION_PLAN.md](DATA_CONSOLIDATION_PLAN.md) (C00–C09) and [measured baseline](docs/audits/data-consolidation-baseline-2026-12-03.json) define the immediate execution sequence and acceptance gates. One logical source-aware intelligence model, not a single flattened table. No unsupported joins, stale counts, repeated same-grain UI panels or silent omissions. Publish every eligible increment live with existing review, source-rights and exact verification requirements.

## December 4 morning consolidation — verified baseline and continuation

The Dec 3 owner mandate remains controlling. Lawrence's overnight work is integrated as evidence-linked increments, not a new architecture or a claim of comprehensive Stago coverage. Refresh [NEXT_PHASE_STATUS.md](NEXT_PHASE_STATUS.md), [STATUS.md](STATUS.md) and [Issue #1](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1) before resuming; historical counts are not current totals.

- **Verified overnight live:** runtime `ab20ad04ec9dbdbc9cdb933c5f5024d361dc2b9a`, manifest `3117f2681af8ee03b75c7f1ddd0d73a67b40e995e55f0bddd9d5a9568df92e7c`, [publication 47300248305](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47300248305). 581 Chromium, 11 targeted Firefox, all 11 manifest bodies and HTTPS root verified. Seven hosted screenshots inspected independently this morning; five settled vector-positive views, manufacturer drill-through, 90 allowed requests and zero unexpected. Public-demo verification is not final client acceptance.
- **Accepted functionality:** retain detailed Atlas/Market vectors, offline fallback, keyboard and mobile controls, exact organization/facility/product readers and historical FDA links, international registry identifiers, safe Trade/Tariff search, history, deep links and exports. Unknown or conflicting filters must not silently widen results. Reuse selectors and defer route-specific data without weakening offline access.
- **Regulatory Exposure:** executive-first material/product/source drill-down and 12-family source matrix remain P0. Keep documented source facts, historical components/analytes, candidates and legal assessment inputs distinct. Preserve jurisdiction and regulatory family during reagent filtering, clear excluded observations and disable their exports. Historical evidence does not establish current formulation, permit status or applicability.
- **Morning integrated candidate:** #434 shared archive-scan note, #435 historical Tcoag reported firm reader, #353 investigation filter persistence; combined main `8bd8ee57399845cd2338bb280247868dbd1837cf`, [Quality 47319262424](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47319262424). Merged is not deployed; stage only after exact green, inspect stage artifacts, pin exact digest, verify served bytes and browser behavior.
- **Coverage boundaries:** 122 findings / 50 sources / 37 evidence-only in the verified overnight release. 13 matching archive-member fingerprints establish one shared reported 40,039,504-row scan denominator; Market and Stago occurrence cohorts remain separate, not shipments. Seven exact selected FEI/key matches, 30 candidate snapshot zero matches, one malformed held row, three HemoSonics as-filed relationships and Tcoag historical reported recalling-firm evidence do not establish current sites, ownership or shipments. Three FDA archive months remain unreviewed; unknown FEI-months stay unknown.
- **Next execution:** publish the combined reviewed increment first; finish corrective Evidence locator review and #369 only with fresh exact paired green CI; expand exact product/material/facility/dated trade links and missing FDA periods under original evidence/reuse gates #279/#281/#284; finish cross-page UX consolidation, performance budgets and manual accessibility/client acceptance. Do not merge stale historical PRs merely to clear the queue. Preserve all approval, privacy and rights gates.

## Mission
Give a CEO a one-minute understanding of the group's publicly observable global corporate footprint, activities, products, regulated materials, markets, trade and partners, and potential obligations. Give specialists an uninterrupted path from any finding to evidence. Never imply Stago is noncompliant or unaware of a particular obligation without evidence.

## Non-negotiables
- Open public sources only; no paid database, confidential records, user seed treated as fact, invented relationship, synthetic production record or unlicensed redistribution.
- Plain-English executive questions first; progressive disclosure through linked organization, facility, product/family/variant, material, market, partner, rule and evidence profiles.
- Every KPI/finding/record has a precise grain, counting method, source, vintage, limitations and drill-through. Counts are calculated from the same pinned release, not copied from stale README text.
- Preserve filters, browser back/forward and shareable deep links; cross-filter all widgets where the relationship is actually known. Explicitly indicate when a filter cannot apply.
- **In-app evidence first.** Ingest as many useful, verifiable public-source facts and identifying fields as source terms permit. The executive finding, supporting rows, source metadata, and relevant factual details must be usable inside the app. Original links are secondary audit links, not a required step for routine investigation. A public URL is not permission to copy a document: publish extracted facts and original summaries by default; use excerpts, figures, images, or full documents only with documented redistribution rights or other verified legal authority. Mark access and display gaps explicitly.
- Separate source observations from resolved facts; distinguish documented, corroborated, candidate, conditional, conflicting, not assessed and unknown. Unknown is not zero or noncompliance.
- Registration ≠ shipment ≠ approval; FEI manufacturer ≠ importer of record; FDA lines ≠ shipments; catalogue REF ≠ UDI ≠ family; assay analyte ≠ ingredient. Never map FDA code directly to HTS. Historical ownership and regulations are effective-dated.
- Maps distinguish site/address observations, market relationships, trade observations and aggregate commodity context. No invented routes, coordinates, volumes or partner roles.
- Product-specific regulatory conclusions require actual formulation, source, use, destination, date and rule conditions; absence of public permit information is not evidence of a missing permit. No compliance/actuarial score.

## Information architecture
1. Overview: six executive questions, actionable findings, footprint and coverage.
2. Organization: legal entities, subsidiaries, affiliates, brands, sites and activities. Separate dated ownership/name history, acquisitions (entity versus assets), mergers (including surviving entity when documented), and divestitures. An announcement is not a closing.
3. Products & Materials: global catalogue, families, variants, materials, Product Passports, original SDS/IFU/510(k) evidence.
4. Global Trade: countries, market evidence, observed trade lines, separate commodity statistics, tariff references.
5. Trading Partners: documented roles held by **external legal entities only**. Show functional roles (e.g. manufacturer, device owner, distributor) in product source evidence separately from affiliation. Omit confirmed group members and unknown affiliations from external partner counts and lists.
6. Regulatory Exposure: product/material/country conditional screening and events; US first, then EU/UK/CA and other markets.
7. Evidence Library: browsable public-source detail pages with extracted facts, supporting records, scope and limits, source locators, dates, provenance, data coverage, glossary and methodology. Original links remain available for independent verification.
Universal search, persistent contextual filters, detail drawers, full profiles and document viewer. Use light neutral surfaces, deep/muted teal and terracotta, accessible typography and restrained warning colors. Desktop and mobile.

## Consolidated client experience

One primary decision and one owning register per data grain, shared KPI/metric definitions, linked Company/Facility/Product/Material 360 profiles, trade/events/rules/source evidence and progressive disclosure. Review all 19 deployed route variants and every discovered deep link. Simplify primary navigation where discoverability is preserved (proposed nine workspaces in plan), retain existing routes and all evidence. One typed filter context with explicit geographic role/date/evidence tier; cross-filter only on evidence-supported relationships. Search every eligible dataset, keep candidates separate. Consistent cards, tables, map, detail and exports; remove redundant same-grain KPI panels.

Stago completeness is P0: all subsidiaries, historical names/IDs, facilities and product variants; all available official periods, missing periods and candidate FEIs; independently replay accessible FDA original files, reconcile business-line/occurrence/role identities, and record public international company-level source limits. All industries, not pharma-only. No exact product/material/HTS import link without evidence. See plan for measured counts, source paths and acceptance tests.

## Architecture and delivery
Use modular frontend components and independent reproducible data ingestion. Target React/TypeScript/Vite, ECharts, MapLibre, Cytoscape, PDF.js and virtualized tables where appropriate; no remote runtime dependency required for initial static preview. Python/Polars/PyArrow/DuckDB/Parquet for ingestion and analysis; publish bounded public releases to GitHub Pages, optional authenticated FastAPI later. A native ES-module foundation is acceptable as a first milestone only; document migration/dependency decisions. Do not fetch moving main at runtime. Pin upstream commits; preserve source URL, original IDs/hashes if available, parsed/rejected/published counts and scope. Release manifests, schema contracts and tests are mandatory.
Canonical entities: organizations, organization relationships, facilities and identifiers/activities, product families/products/variants/registrations/components, materials and identifiers, product-material evidence, trading relationships, trade observations, market statistics, rules, assessments, events, source documents, evidence claims, coverage, ingestion runs, metric definitions and glossary. Stable IDs, explicit relationship type and valid dates, original source grain.

## Performance and incremental delivery

Baseline exact build: 3,776.79 kB minified JS / 1,070.40 kB gzip; measure cold/warm page and filter performance, split heavy route modules and immutable data shards, maintain exact content-hashed manifest/rights/allowlist for every asset, preserve offline research navigation and safe history. Follow plan benchmark budgets and release-first workflow. No new siloed dashboards or detached datasets.

## Workstreams and priorities
See BACKLOG.md and master tracking issue. P0: frontend, corporate, facility, global products, material documents, US rules, trade history, trading partners, evidence, QA/deployment. P1: international rules, aggregate commodity/trade context, selected physical site exposures. No ERP, client permit inventory, shipment authorization, insurance scoring or unsupported financial estimates in V1.

## Release acceptance
- All factual published claims have eligible public evidence, and every metric reconciles.
- All discovered corporate entities/sites/catalogues/periods attempted with verified, unresolved and unavailable distinctions; public-only seed gate.
- Product-specific material claims supported by original evidence; family-level and historical evidence accurately scoped.
- US rule conditions/exclusions/effective dates verified; no automated legal conclusions where attributes are unknown.
- Partner roles and date bounds explicit. No fabricated routes or exact SKU shipment matches.
- Executive overview understandable within 60 seconds. A specialist can trace each admitted finding to locally rendered supporting facts, scope and locator without opening an external link; filters and deep links persist. Each release tests at least one complete in-app evidence path for every admitted source class supporting the demonstrated scope, or explicitly records the affected coverage as unavailable.
- Desktop/mobile/accessibility, empty/error, source coverage and data-integrity tests pass; deployed assets verified against release.
- Gate states: NOT STARTED, IN PROGRESS, BLOCKED, VALIDATED, DEPLOYED VERIFIED. Script existence or upstream documentation is not verification.

## Cross-chat coordination
Read this file, AGENTS.md, BACKLOG.md, STATUS.md, master issue and latest main/PR before work. Claim a lane in the master issue, use a dedicated feature branch from latest main, do not overwrite unrelated lanes. Submit PRs with source/record counts, validation receipts, screenshots for UI, blockers and integration instructions. Never merge your own lane without explicit integration review. Update STATUS.md only via coordination; prefer lane handoff files and issue comments to avoid conflicts. Record decisions in docs/DECISIONS.md; changes to mission or public-only scope require explicit user approval.
