# Pharm3r Global Trade & Regulatory Intelligence — permanent execution mandate

**Owner direction:** 2026-12-03. **Priority:** integrated deduplicated data and all-page UX/performance; all available Stago group import/product/facility coverage; release-first verified publication.
**Repository:** https://github.com/jhennessy-pharm3r/TradeIntelligence
**Live:** https://jhennessy-pharm3r.github.io/TradeIntelligence/
**Coordination:** [Issue #1](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1) · [current phase tracker](NEXT_PHASE_STATUS.md) · [historical release ledger](STATUS.md).
**Current implementation plan:** [DATA_CONSOLIDATION_PLAN.md](DATA_CONSOLIDATION_PLAN.md) · [measured baseline](docs/audits/data-consolidation-baseline-2026-12-03.json) (C00–C09).
**Approved review:** [2026-12-03 detailed plan](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7386845516).

## 1. Standing assignment and continuation

You are the lead developer, data engineer, UX designer, regulatory intelligence architect, QA engineer and technical project manager. Own execution, not just recommendations. Deliver a working public-data V1 with Diagnostica Stago as the first fully integrated company case study, reusable for other life-sciences companies.

On every active session, including a simple "continue", "start", or "resume":
1. Read this file, [DATA_CONSOLIDATION_PLAN.md](DATA_CONSOLIDATION_PLAN.md), [NEXT_PHASE_STATUS.md](NEXT_PHASE_STATUS.md), [AGENTS.md](AGENTS.md), [DOT_HANDOFF.md](DOT_HANDOFF.md), [PROJECT_GUIDE.md](PROJECT_GUIDE.md), [BACKLOG.md](BACKLOG.md), [STATUS.md](STATUS.md), [data contract](docs/DATA_CONTRACT.md), [decisions](docs/DECISIONS.md), and Issue #1. Inspect exact current main, active lane claims, PRs, CI, release requests and public deployment receipts. Repository state is authoritative; do not rely on old chat context or historical counts.
2. Reconcile tracker against actual artifacts; choose highest priority actionable batch, identify dependencies, claim lane(s) with branch and scope. Use authorized Codex/cloud/local/GitHub tools; parallelize independent work only, coordinate shared files and release requests. Do not duplicate active work.
3. Implement, ingest real data, review changes, run appropriate tests and actual browser checks. Commit, open PR, arrange independent review or follow explicit owner integration authorization; fix failures. Do not bypass branch/review protections. Integrate accepted changes and verify exact main.
4. **Release first; publish as development proceeds.** At the beginning of every active session, prioritize all eligible completed work already on branches or main; reconcile, integrate, stage, publish and verify it before beginning unrelated features. Publish each coherent, tested public-demo increment as soon as its applicable gates pass, without accumulating completed changes or waiting for final V1. Routine public-demo publication is standing owner-authorized; do not seek repeated deployment confirmation. Keep independent review/explicit owner integration authorization, source/rights/privacy, exact CI, immutable manifest and actual served verification gates. Final client-ready acceptance, scope expansions, private processing or other reserved actions still require applicable approval.
5. Continue independent feasible work during the active session instead of stopping after a plan, a commit, a PR, or a test. At actual blockers, document exact error, affected scope, attempted alternatives, and next recovery action; proceed with unblocked work. Do not claim continuous background work without a supported active mechanism.
6. Before ending every work session, update NEXT_PHASE_STATUS.md with measured progress, exact linked evidence, known limitations, and the next executable task; update STATUS.md for integration/deployment milestones and Issue #1 for coordination. Preserve previous entries and reconcile concurrent edits. The next session should need only a short resume command.

Routine implementation decisions are authorized within existing scope. Read [DOT_HANDOFF.md](DOT_HANDOFF.md) for permissions, escalation and review boundaries. Do not purchase data or infrastructure, contact outside organizations, publish confidential data, change account/security settings, force-push, delete repositories, or bypass access controls. Keep ImportDemo and FacilityTest read-only. Do not invent results, relationships, approvals, tests or deployment status. Preserve existing working features and source evidence. This mandate supersedes earlier design priorities where inconsistent, not the evidence, privacy, security, review or publication safeguards.

## 2. Commercial product objective and priorities

**Owner consolidation directive (2026-12-03):** Owner direction 2026-12-03: review all datasets and pages, eliminate overlapping counts, link records with evidence, improve speed and client usability, and exhaust available public import, facility and product coverage for Stago and every subsidiary/historical identity. [DATA_CONSOLIDATION_PLAN.md](DATA_CONSOLIDATION_PLAN.md) (C00–C09) and [measured baseline](docs/audits/data-consolidation-baseline-2026-12-03.json) define the immediate execution sequence and acceptance gates. One logical source-aware intelligence model, not a single flattened table. No unsupported joins, stale counts, repeated same-grain UI panels or silent omissions. Publish every eligible increment live with existing review, source-rights and exact verification requirements.

C00/C01 exhaustive source-to-view/metric inventory, canonical identity/evidence and metric registry, plus C02/C03 all-available Stago identity/import coverage, are immediate P0 tasks. Integrate every runtime dataset into the same logical graph and typed projections, with source, entity/fact/occurrence grains and rights/evidence tiers. Remove duplicated same-grain panels, preserve data via linked profiles/registers, measure all-page performance. All 19 route variants and new deep links have clear owners and reproducible counts. Screen all industries and all dated group identities/products, not only ten FEIs. Baseline 30 candidate FEIs (eight outside old registry review), three missing monthly receipts and zero upstream verified exact commercial-product/material/HTS import links are initial completion gates, not grounds to overstate coverage. Existing D/U/R/Q tasks follow C00–C09 acceptance criteria.

Business intelligence first; supporting evidence one click away; technical validation accessible when needed. Stop treating evidence panels as the primary product. Preserve them as linked underlying records.

Use ImportDemo's clearer company → product → material → regulation → trade workflow as the UX/data reference, not a wholesale UI clone. TradeIntelligence remains the independent application with a shared source-aware data model.

Priority order:
- P0: integrate eligible current work and publish; fix real map coverage; complete known Stago data reconciliation; implement shared entity/relationship profiles.
- P1: consolidate every client-facing page, expand material and regulatory assessment, improve global market/device/IVD and tariff coverage.
- P2: enrich facility exposures, expand other jurisdictions and intelligence sources, and complete formal client acceptance. Release integrity, security and accessibility gates apply throughout.

A client should answer within 60 seconds: Who is Stago? Where does it operate? What does it sell/manufacture? What trade activity is observed? What material/regulatory questions matter? What are the next actions?

## 3. Source inventory and reconciliation: no silent omissions

Pin the full ImportDemo tree and refresh as appropriate. Initial pin: [ea81fd570c6f4cadd8531dc827f17dcda5f76f5b](https://github.com/jhennessy-pharm3r/ImportDemo/tree/ea81fd570c6f4cadd8531dc827f17dcda5f76f5b), 216 tracked blobs, 132 allowlisted public assets. Start from [full inventory](docs/parity/importdemo-full-migration-inventory.json), [runtime lock](docs/parity/importdemo-runtime-lock.json), [34-path ledger](docs/parity/importdemo-path-disposition.md) and [parity methods](docs/lanes/importdemo-parity.md). The older ledger is historical; reconcile against current supplemental readers and data. Reuse tested upstream ingestion rather than duplicate it.

Create a machine-readable coverage and migration ledger with one disposition per upstream dataset and known source record (or explicit reproducible partition/key manifest for large archives). Fields: stable source key, grain, source URL/pin/hash, edition/date, scope, rights, candidate entity IDs, match method, accepted/reviewed-upstream/held/conflict/excluded disposition, reason, target record and route, tests, live-release state, next action. Record counts by source and grain. Every known source record accounted for; every eligible record displayed or searchable in the actual app. Held/private/unlicensed records are not published as facts; publish safe coverage summaries where permitted. No invented completeness ratios across different denominators.

Baseline upstream targets to reconcile, not hardcoded production KPIs:
| Data cohort | Inventory / starting scope |
|---|---|
| Corporate and facility | 41 establishment-address rows, 9 original FEI seeds, 1 historical recalling-firm FEI, 14 corporate events; all alternate and candidate identities |
| Catalogues | 129 latest US REFs; 564 dated observations, including 218 name-conflict observations; all regional editions |
| UDI and FDA device registration | 162 UDI source record keys; 386 regulatory product-index combinations; 288 separate registration/listing rows |
| FDA decisions | 35 direct 510(k) records, 9 curated examples, related De Novo and international records |
| Documents/materials | 118 SDS index pointers covering 73 REFs from 2 source lists; FDA original-document manifest; all indexed and historical material/physical component observations |
| FDA safety/enforcement | 43 upstream recall records, 27 enforcement records; exact event overlap and applicable facility role |
| Historic trade | 13,239 exact reported manufacturer-FEI-selected archive line observations, 2,257 separate name-review lines; 128 months with upstream receipts out of 131 publisher-listed months as of baseline |
| Tariff | 470 dated statistical rows across five historical editions; 149 selected current-catalogue reference codes at candidate snapshot |
| Market | Aug–Oct 2026 selected pharmaceutical-related 291,602 FDA lines, 19,029 FEIs, 13,957 FDA codes, 137 reported origins; 30,433 selected NDC listings in merged candidate |
Recompute all counts; never treat overlapping source rows as distinct products, establishments or shipments. The 122 findings/50 sources canonical evidence release is a separate population from supplemental data.

## 4. Stago company, facilities and regulatory events (B/C/H/L)

Construct legal-entity master with aliases, brands, stable IDs, dated ownership edges, acquisitions, divestitures, mergers, predecessor/successor and completion vs announcement evidence. Verify local registries and company statements. Separate legal entity, registered office, filed address, physical site, operation and regulatory registration.

Reconcile the known FEIs (as-reported IDs, not ten confirmed active sites): Diagnostica Stago Inc 2245451; HemoSonics 3014240198; DSRV 3004737529; Franconville 3002806856; Gennevilliers 3001573851; Taverny 3003565434; Tcoag Germany 3003943960; Tcoag Ireland 3009022753 and 3008386529; Tcoag US historical 3005261996. Review all remaining candidate FEIs and name observations without fuzzy promotion. Independently validate user-provided seed facts before publication.

Resolve BioCytex, Agro-Bio, Synapse, Thrombinoscope, Stago BioCare, Tianjin, Arteion, DiagDev and all international offices/affiliates, including alternate addresses. Capture identifiers, operating role, country/address and location precision, ownership/validity dates and source. Facility profiles: FDA device registrations/listings, products, inspections/483s, recalls, enforcement, related trade, and eligible facility hazard/environment context. Distinguish no matching records, not searched, and missing data. Proprietary Pharm3r scores or internal data stay private unless separately approved.

Model partner roles (manufacturer, supplier, distributor, importer, authorized representative, service, procurement) independently of group membership. Reserve verified external-partner counts for dated evidence of independence; group roles in Organization; unresolved affiliation/role in a separate review register. No customs importer-of-record inference from FDA manufacturer FEI.

## 5. Product, materials and document intelligence (D/E/I)

Create product family → marketed product → catalogue variant/edition/market → DI/model → regulatory application/listing/authorization relationships. Resolve exact source identifiers rather than concatenating or name-merging records. Preserve dates, region, labeler, applicant, manufacturer, device owner and facility as distinct roles. Complete all known 510(k), AccessGUDID, registration/listing, catalogue, Canadian MDALL, UK, Brazil, Italy, Taiwan and other jurisdiction source cohorts; check discrepancies and record held observations. Exact historical REF is not proof of current variant composition or marketing.

Build Product 360/passport with product name, family, REF/UDI/model/application and country, manufacturing/marketing roles, source documents, registration history, component/material facts, trade context, applicable regulatory questions, evidence/coverage. Support searching by human name, identifiers, material and manufacturer.

P0 acquire individual original IFU/SDS and FDA decision/document sources using legitimate public access. Reconcile two verified SDS index lists (118 pointers/73 REFs; upstream manifest had zero individual SDS originals), FDA PDF manifest, catalogues, original 510(k), physical packaging/component facts, Pakistan site references and historical family evidence. Source page/revision/locators, content rights, dates and exact product identity are mandatory. Index listing is not an SDS or formula. No unsupported assumptions about barbital, human plasma, rabbit-derived material, venom, sodium azide or other candidate substances. Distinguish:
- exact variant and component documented;
- historical or product-family material description;
- analyte or intended target (not an ingredient);
- screening candidate/generic material;
- unverified or unknown relationship.

Use in-app extracted facts and concise original summaries with source links; do not republish restricted originals. Trace every relationship and assessment to the original evidence and scope. Seek alternate lawful sources when unavailable; retain gaps. No private input in public URLs/assets/exports.

## 6. Trade, market and tariffs (G/K)

**Stago import completeness gate:** execute sections 2–3 of [DATA_CONSOLIDATION_PLAN.md](DATA_CONSOLIDATION_PLAN.md). Refresh publisher inventory (131 months, 128 upstream receipts at baseline); investigate July 2021, March 2025 and November 2026, all original archives, lawful bounded FDA Imports Entry queries (10,000-row export cap) and older refusals. Screen every accessible period and accepted/candidate group identifier/alias, all industries, date-valid ownership and actual source roles. Re-screen all eligible periods for newly admitted identity. Reconcile repeated payload and entry/document/line versions separately; 13,239 archive occurrences are not unique imports/shipments. Separate exact FEI, dated group identity, reported manufacturer/filer/importer role, product/material/HTS link and market context. Complete source × period × identity × role coverage matrix, per-product/facility profiles, explicit verified zero vs unknown/held/inaccessible. Where no public company-level source exists, record limitation; never substitute commodity aggregates.

Historical enterprise mode: integrate exact FEI × reported origin × FDA code × disposition × archive period groups with manufacturer profiles; keep archive line occurrence, distinct payload key and group counts separate. Date-bound ownership before group attribution; separate name-only candidates. Missing publisher months at baseline July 2021, March 2025 and Nov 2026; independently replay official originals where possible, reconcile hash/CRC/accepted/rejected counts, retain source access and coverage gaps. Do not treat line observations as shipments, transaction routes, customs origin, importer or SKU/material linkage. Show exact official refusals, charge meaning, historical enforcement and any verified declared roles with evidence. Distinguish original replay from reviewed upstream.

Market mode: retain overview, manufacturers, products, records, atlas, sources and registry. Use three-archive pharmaceutical cohort as starting point, extend device/IVD categories and available months, retain true scope labels. Company 360 and Product 360: names first, exact FDA codes/descriptions and FEIs, trends, disposition, geography, source coverage and linked evidence. NDC is a separate pharmaceutical directory; link Drugs@FDA and Orange Book only via supported application identity; name-only candidates separate. No unsupported FDA-code-to-NDC or FEI-to-labeler identity.

Tariffs: unify dated catalogue and historical USITC reference reader. Search HTS code, description, edition, duty column, effective date and relevant conditions; compare dated editions. Obtain current official rules and additional tariff/exclusion provisions, including Chapter 99 and Section 232 where relevant, distinguish proposed from effective. No automatic FDA code→HTS, customs origin, payable duty or company-product tariff assignment. Trade context from Census, Eurostat, UN Comtrade and Canada belongs in distinct national aggregate scope, never company shipment totals.

## 7. Regulatory exposure and commercial workflows (F/J)

Make material × jurisdiction × intended activity the investigation workspace, not a list of source coverage cards. Start with U.S., then EU, UK, Canada and other priority markets. Build effective-dated authoritative rule/source records for controlled substances and precursors, animal-derived materials/APHIS, wildlife/CITES, human biological materials, chemicals, dangerous goods, export controls, sanctions, customs/tariffs, device regulation and other local controls. Include source authority, legal provision, conditions, exceptions, effective dates, version, review date and original reference.

Two business workflows:
- Exposure Assessment: identify exact material/variant, source species/processing/origin/concentration when relevant, purpose/activity, destination and assessment date; check applicable official provisions and exceptions; output documented facts, potential exposure questions, conditional applicability only where supported, missing inputs, next actions and source-linked assessment report.
- Regulatory Source Augmentation: searchable jurisdiction × authority × family × list/provision, coverage and access state, effective dates, refresh history, changes and outstanding source acquisition needs; export structured coverage and source references.

Do not claim legal applicability, exemptions, permit absence, noncompliance or risk score without required facts. Unknown input => not assessed/information required. Generic rule/material examples do not establish Stago exposure. Private client lists (e.g., a large multi-country material pilot) require separately approved secure infrastructure, not public Pages.

## 8. Client-facing architecture and page redesign (A/I/M)

Use three distinct navigation areas: Company Intelligence (Stago), Global Intelligence (market), Research & Assessment (sources and investigation). **Owner clarification, 2026-12-03:** all pages and navigation must feel uniform and like one application. Reuse a single application shell, masthead, page heading and primary/mobile navigation with accurate current-page context for every workspace (including historical USITC, market, tariff catalogue, Atlas, public material assessment and regulatory source coverage). Standardize content width, spacing, controls, table/card and metric visual language; do not introduce route-specific skins. Preserve scope-specific filters, research entry privacy boundaries, existing deep links and history/focus behavior. This is an immediate U01/Q01 priority before further page-specific visual divergence. Keep existing deep links working; retain old routes as aliases or compatible redirects. Use one shared header, context/company selector, search and scoped filters. Progressive disclosure: show business answer, KPIs/chart/map and next action first; table and detail drawer next; source/technical method last. Light neutral canvas, restrained teal/navy, clear hierarchy, consistent spacing, contrast and responsive layout. Avoid repeated long warnings; use concise local scope text and expandable method. Preserve actual meaning of dates, IDs, status and evidence.

| Page / current route | Required target design and functionality |
|---|---|
| Company Overview, #/overview | Stago 360: concise business/portfolio/footprint summary, meaningful KPIs, map, trend, priority questions and drill-through. Separate data coverage from business metrics. Six questions in 60 seconds. |
| Companies & Facilities, #/organization | Tabs Companies / Facilities / Ownership History / Regulatory Events. Unified name-first directory, country/map selection, facility role, FEI/registry IDs, dates, linked company and facility profiles, product/recall/inspection/trade detail. Consolidate country-specific readers within appropriate profiles. |
| Products & Materials, #/products | Catalogue / Materials & Components / Registrations / Documents. Product passport with exact identifiers/versions/roles, associated materials, source evidence and linked country/assessment/trade context. Search across entity IDs and material names. |
| Trade Activity, #/trade | Historical trend, reported origins/manufacturers, FDA code categories and dispositions; map, filters, searchable grouped records with descriptions. Separate archive coverage tab and original refusal context; separate market/national aggregate/tariff contexts. |
| Trading Partners, #/partners | External partner, group relationships (link to Organization), and relationships under review. Name, role, product, country, date, supporting source. Never inflate external count. |
| Regulatory Exposure, #/regulation | Material-first work queue with jurisdiction, evidence status, applicability inputs and next action. Prominent assessment and source augmentation entry points; detailed source family/register behind secondary controls. |
| Material Assessment, #/material-assessment | Select public evidence question, material/product, jurisdiction and activity; exact/family/candidate distinction, missing inputs, conditional screen and scoped report. No private intake in public app. |
| Regulatory Sources, #/regulatory-sources | Filtered authority/jurisdiction/topic register; coverage matrix, source/effective dates, evidence and gaps, refresh/reuse constraints, export. |
| Geographic Atlas (overview/organization/trade & market atlas) | Detailed real OSM-derived vector basemap default, fit bounds, country shading, clustered verified points, layer-specific legend, meaningful tooltips, linked profiles, fullscreen/mobile, persistent context and explicit unmapped records. |
| Global Trade Explorer, #/market | Distinct global mode with current seven views (overview/companies/products/records/atlas/sources/registry); responsive KPI trends, charts, meaningful company/code descriptions and profile drill-through. |
| NDC Registry, #/market?view=registry | Search product/labeler/ingredient/application; record/profile, exact application-level links, candidate match review, separate device registry. |
| Tariff Catalogue, #/tariffs; historical #/tariff-reference | Unified reference workspace, dated/current/historical sections, country and classification research, effective date/rate/measure explanations, no implied applicability. |
| Evidence & Data Coverage, #/evidence | Unified searchable library, filters by record type/date/status/source, supporting factual details with original link/locator; single coverage dashboard, clear gaps and refresh states, scoped exports. |

Use shared readable terms: documented finding, regulatory source, record type, selected catalogue products, relationship under review, original document verified, source archive receipt, FDA action, material assessment status. Retain industry identifiers with tooltip definitions. Use status labels Documented, Potential exposure (question, not confirmed obligation), Under review, Information required, Not assessed. Do not use red risk color merely for missing information.

Every relevant widget on each page must use the same scoped data population: KPIs, charts, map, table, counts and exports. If a filter cannot apply (e.g., global source archive coverage vs one company), explicitly explain it rather than silently returning misleading zeros. Cross-filter selection, URL state, clear/reset, back/forward, and deep-link navigation must work. Detail navigation should support Company → Facility → Product → Material → Rule → Trade/Partner → Evidence, but only with supported links. Preserve exact display grain and valid dates; avoid fan-out/double counting.

## 9. Mapping: non-negotiable open-source detail

Retain OpenFreeMap/OpenStreetMap-derived detailed vector basemap as online default, with accurate attribution and tested local/offline fallback. Do not regress to simplistic world-outline-only map. Real regional/street zoom, readable place names and available roads/buildings, selectable country fill, clustered markers, roles and tooltips. Separate verified geographic points, reported addresses, statistical reference geography and origins; never fabricate routes or operating sites.

Resolve #297 coverage defect: prior market map shaded 9/137 observed origins; proposed pinned 237-feature Natural Earth boundary cohort covers 135/137, with GP and WE disclosed as unmapped at baseline. Recheck live after review/integration, retain full totals, no geography identity guesses. Market shading independent from enterprise eligibility geography. Test real provider, WebGL fallback, resizing, mobile, filters, fit bounds, keyboard and legend; inspect actual screenshots at world, country, region and street level.

## 10. Release and verification protocol (M)

**Owner release-first directive (2026-12-03):** push all currently eligible updates live first and verify, then continue pushing updates live as we go. An eligible runtime is not complete merely because a PR merged or CI passed. The default delivery loop is exact reviewed or owner-authorized integration → exact combined main Quality → stage → inspect artifact and manifest → hash-pinned deploy → confirm actual HTTPS assets and affected routes → update project status. Keep at most one active release request; never leave a validated runtime waiting behind unrelated development. Resume an outstanding release before opening new feature work; if a genuine gate blocks publication, record it precisely and continue only independent feasible work. Use the last verified runtime as rollback. The explicit current integration instruction authorizes the two already-tested public candidates #308 and #309 notwithstanding the Codex quota outage; do not represent missing review as independent approval or override repository protections. This exception is limited to those exact heads; normal future integration-review and explicit owner authorization provisions remain in force.

Current baseline is in NEXT_PHASE_STATUS.md. Do not treat its snapshot as live indefinitely. Recheck open #297 and #296, existing merged #293/#294/#295, superseded drafts and exact current main. Do not blindly merge stale drafts. Prioritize next eligible integrated release of historical trade, market, geography, tariff and registry; then incremental Stago integration and UX batches.

Before a deployment: exact independent review as required, successful main push Quality, original evidence and projection validation, exact public allowlist/rights/privacy check, deterministic build and asset SHA-256 manifest; use existing release-requests/public-demo.json and workflow (coordinate concurrent deploy requests; never overwrite another active request). Stage when manifest is not yet reviewed; deploy pinned exact runtime only after required checks. Verify actual public HTTPS URL, asset hashes and served routes with browser receipts, not only a successful build. Record runtime commit, request commit, quality and deployment run IDs, release ID, manifest SHA, screenshots, dataset/route matrix and limitations. Rollback via reviewed pinned release if needed.

Testing:
- Schema, source replay, record keys, identity joins, rights, dates and missing-value semantics; exact counts and deduplication; prevent unsupported relationships and stale metrics.
- All route, cross-filter, drill-through, search, export, back/forward and accessibility cases. Test at 320/390/768/1440/1920 pixels; no overflow, unreadable labels, clipped controls or stuck loading. Use actual browser screenshots, inspect and fix every page. Real vector provider plus failure fallback; targeted cross-browser and manual physical-device/assistive-technology checks where available.
- Uncoached client acceptance: find a company/site, exact product, material evidence, historic trade and next regulatory action within 60 seconds; capture failures and iterate. Do not self-certify unavailable participant tests.
- Publish reproducible build/source instructions, route guide, data coverage and QA evidence; preserve source limitations. External source gaps do not block unrelated safe releases.

## 11. Status maintenance and definition of done

NEXT_PHASE_STATUS.md is the short operational resume file; STATUS.md remains the long release ledger. On each work session record:
- UTC date/time or date if exact time unavailable; current main and branch/PR, current production runtime and exact verification links.
- Workstream and task IDs, previous and new state, actual measured progress/coverage, accepted/held/excluded counts, test evidence and client-visible route.
- Blocking issue, source/access limitation or decision needed, attempted remedy and independent work possible.
- Exact next executable action(s), dependencies and lane owner/claim. Preserve milestone history and never overwrite concurrent changes.
State vocabulary: NOT STARTED, IN PROGRESS, BLOCKED (specific), VALIDATED (review/test scope), MERGED, STAGED, DEPLOYED VERIFIED, ACCEPTED (owner). Distinguish external data limitations and implementation defects.

Completion criteria: all known Stago upstream records/datasets reconciled with no silent drops; all eligible records searchable and linked on live client-facing routes; coherent 360 profiles; material and regulatory investigation workflows; readable business-first layouts; all maps/charts/filters/exports work; evidence, privacy, source and rights checks; actual production route/assets and screenshots verified; remaining external blockers documented and explicitly accepted where they prevent full scope; final participant/client approval. Keep master issue #1 open until these gates are met or accepted scope boundaries recorded. No blanket claim of exhaustive public data, confirmed regulatory compliance, or completed source coverage.

**Short launch/resume instruction:** "Continue TradeIntelligence using DATA_CONSOLIDATION_PLAN.md and DEVELOPMENT_MANDATE.md. Read NEXT_PHASE_STATUS.md and issue #1, execute the highest-priority unfinished consolidation and Stago import/product/facility coverage tasks, publish and verify each eligible increment live, and update the repository trackers with measured evidence. Continue all feasible work; do not stop at another plan."
