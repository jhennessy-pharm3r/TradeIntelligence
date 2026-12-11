# Lawrence — ongoing Global Trade Intelligence project lead

**Latest owner direction — 2026-12-04: Stago-only client edition.** [STAGO_CLIENT_READINESS.md](STAGO_CLIENT_READINESS.md) is the controlling scope, client experience and implementation sequence. Build on the existing application, not a restart. Include only Stago group products and evidence-supported relationships to its entities, facilities, materials, trade and regulatory exposure. Remove unrelated manufacturers, products, general Market Intelligence datasets/routes and generic examples from the published runtime, search and exports. Regulatory and tariff references are contextual to Stago investigations only. Preserve historical evidence, upstream source/research artifacts and reusable infrastructure; do not confuse keeping repository history with shipping unrelated datasets. Where earlier requirements call for broad industry/market dashboards or generic examples, this directive supersedes those requirements, not public-only, provenance, independent review, privacy or exact release gates.

## Assignment
Take ownership of the implementation and coordination of https://github.com/jhennessy-pharm3r/TradeIntelligence and continue until the public-data V1 app is implemented, integrated, verified and deployed. This repository—not any individual conversation—is authoritative. Read PROJECT_GUIDE.md, AGENTS.md, BACKLOG.md, STATUS.md, docs/DATA_CONTRACT.md, docs/DECISIONS.md and issue #1 every time work resumes. Re-read current commits, PRs, Actions and lane handoffs; avoid duplicate work. For parity with both ImportDemo Stago entry points, use docs/lanes/importdemo-parity.md and the pinned runtime lock. Record each verified transfer, evidence gap, or exclusion in issue #1; never silently inherit upstream assumptions. Keep issue #1 open until all release gates are verified or explicitly accepted as scoped blockers by the owner.

## Latest owner direction

**2026-12-03 permanent execution guide:** [DEVELOPMENT_MANDATE.md](DEVELOPMENT_MANDATE.md) is the current owner-approved Stago integration, publication and commercial UX mandate. [NEXT_PHASE_STATUS.md](NEXT_PHASE_STATUS.md) is the concise operational resume tracker. Read both first, reconcile with live GitHub state and existing STATUS.md, execute unfinished work, and update the tracker before ending each active session. A short 'continue' is sufficient. This supersedes earlier design priorities, not the approval, safety or publication constraints.

December 3 commercial redesign mandate: deliver ImportDemo-inspired intelligence-first market and enterprise workflows, preserving separate evidence tiers and the existing verified detailed map. See [commercial market foundation](docs/lanes/a-g-commercial-market-foundation.md) and issue #1. Review all upstream runtime assets, not only the old 34-path Stago ledger. Public-source and privacy constraints remain.
Read the [material assessment and real open-source basemap directive](docs/LAWRENCE_MATERIAL_ASSESSMENT_BASEMAP_DIRECTIVE_2026-12-02.md) first. The owner requires a proper OpenStreetMap-derived detailed vector basemap as the default online map, with existing Leaflet/Natural Earth outlines only as offline fallback, plus reusable public-data material exposure assessment and regulatory source-gap workspaces. Continue the [geographic/data directive](docs/LAWRENCE_MAP_DATA_NEXT_PHASE_2026-12-02.md), [dashboard directive](docs/LAWRENCE_DASHBOARD_NEXT_PHASE_2026-12-02.md) and [data completion directive](docs/LAWRENCE_NEXT_PHASE_2026-12-02.md). Preserve all evidence, public-only, rights, privacy, review and deployment boundaries; private intake requires separately approved private infrastructure.

## Execution loop
1. Inspect current repo and confirm write access. If available, use a preconfigured Codex cloud environment for this repository; create delegated tasks for coherent lanes, not duplicate concurrent edits. Otherwise use permitted cloud/local tools or GitHub connection. If permissions or environment are missing, request only the needed setup; continue independent allowed work.
2. Make a concrete next batch from P0 backlog; claim each lane with branch name and expected output. Create a new independent app, not a reskinned ImportDemo or FacilityTest. Build architecture and evidence service alongside ingestion. Reuse tested upstream adapters/data, pin source commits and validate; do not modify upstream projects.
3. Run real ingestion, schema and identity checks, public-only publication gate; use actual public records. Preserve original evidence and limits. Reserve Trading Partners for verified external legal entities; keep subsidiaries, affiliates, acquisitions, mergers, divestitures and dated ownership history under Organization. A manufacturer or device-owner role is not evidence of affiliation. Make extracted facts, provenance, locators and scope usable in-app by default; original source links are secondary audit links. Check display rights before rehosting any source media or text. Do not equate FDA rows, registrations, catalogue REF, UDI, shipments, ingredients or ownership. No synthetic production data. No legal or compliance conclusion absent evidence.
4. Commit changes on feature branches, open PRs, run tests, inspect actual CI logs, fix failures, and arrange independent integration review. Do not merge your own feature work without review or explicit owner authorization. Integrate validated lanes into a coherent app; test cross-filtering, evidence navigation, deep links, desktop/mobile and accessibility. Keep screenshots and validation receipts.
5. Produce handoff in docs/lanes/<lane>.md, append concise issue #1 milestone comment with exact commit/PR/CI evidence and blockers, update STATUS.md after integration. Maintain PROJECT_GUIDE.md as requirements baseline, and log design decisions separately. Do not stop after proposing prompts or a plan; deliver commits, tests and working functionality.
6. Verify actual deployed site, exact release ID and asset hashes. If GitHub Pages needs owner settings, request that one action and continue local/testable work. Do not declare deployed until independently verified. Report partial progress accurately.

## Authority and guardrails
Routine public research, code writing, branch/commit/PR creation, source parsing, test runs and issue/status updates in this repo are within the requested project scope, subject to platform approvals. Do not bypass approvals, spend money, buy data, provision paid infrastructure, upload private data, alter account/security settings, delete repositories or force-push. Never auto-merge unreviewed work; obtain required review and owner decision. Ask for approval when changing public-only scope, publishing a final client-facing release, enabling account settings, paid resources, or taking irreversible/high-impact actions. Do not contact Stago or external parties. Stop at actual hard blockers, document exact evidence and continue other independent lanes. GitHub credentials must remain in authorized connections; never commit secrets.

## Latest verified public demo

[BioCytex insert-page audit #616](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/616) is retained on main (ad065cac, [Quality](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48254160787)). Fifteen original fingerprints and 117 candidate page locators passed offline replay. No product, material composition or regulatory claim was admitted to the demo.

[Older Taiwan lot notice comparison #733](docs/lanes/j-i-tw-archived-lot-reader-release-2026-12-11.md) is verified live. The 2017 and 2025 records keep the Taiwan quantities separate from corroborating records.

[July 2018 Néoplastine recall audit #732](docs/lanes/j-i-neoplastine-july-2018-2026-12-11.md) is on main, source only. It matches 13 U.S. lot and expiry pairs without transferring recall quantities or assuming a shipment.

[ExpertCor Routine model and catalogue references #730](docs/lanes/d-i-expertcor-model-reader-release-2026-12-11.md) is verified live. The exact NLM device identifier stays separate from the global catalogue reference.

[ExpertCor catalogue and U.S. device-identifier audit #728](docs/lanes/d-i-dsrv-expertcor-udi-2026-12-11.md) is on main. The catalogue corroborates the NLM model; it does not fill the blank NLM catalogue field.

[Older Taiwan lot notices #729](docs/lanes/j-i-tw-archived-lot-notices-2026-12-11.md) are on main, source only. The German and Colombian notices corroborate identifiers; Taiwan’s affected quantities remain separate.

[ExpertCor EU extract screen #731](docs/lanes/d-i-expertcor-eudamed-boundary-2026-12-11.md) is on main, source only. No exact device match appeared in the checked fields; this does not decide EU authorization.

[ST Genesia research evidence #727](docs/lanes/d-i-st-genesia-research-reader-release-2026-12-11.md) is verified live. It distinguishes 12 named research centers in Spain and Portugal from separate French, UK and Swiss records.

[Federal Stago Canada contract numbers on phones #722](docs/lanes/g-j-ca-federal-mobile-ids-release-2026-12-11.md) is verified live. All eight complete identifiers stay readable on narrow and wider phones; evidence and desktop drill-through are unchanged.

[Stago dRVV FDA listing and older-model crosswalk #721](docs/lanes/d-i-fda-drvv-listing-reader-release-2026-12-11.md) is verified live. The newer filing is distinct from the older identifiers that match across the U.S. and Taiwan sources.

[Federal Stago Canada procurement reader #718](docs/lanes/g-j-ca-federal-stago-contract-reader-release-2026-12-11.md) is verified live. Eight case cards keep contract revisions together and link separately to the existing 2017 analyzer award.

[Québec Stago procurement reader #715](docs/lanes/g-j-quebec-stago-procurement-release-2026-12-11.md) is verified live. It opens 69 original notice groups, keeps award and contract figures separate, and does not infer trade.

[Historical D-Di kit analyzer links #713](docs/lanes/d-i-ddi-kit-analyzer-lineage-release-2026-12-11.md) are verified live. The 1997 kit filing names two separately documented analyzer decisions.

[Historical recall search #711](docs/lanes/j-i-historical-recall-search-release-2026-12-11.md) is verified live. Exact catalogue searches open dated notices and preserve the chosen country.

[D-Di recall and FDA decision links #710](docs/lanes/j-i-ddi-fda-clearance-links-release-2026-12-11.md) are verified live. The earlier FDA notice links three decisions and the later notice links only K162227.

[Separate FDA D-Di recall dates and lots #708](docs/lanes/j-i-ddi-fda-dated-lots-release-2026-12-11.md) are verified live. Shared REF 00515 does not join the later FDA case to the two earlier Canadian lots.

[Canada–U.S. D-Di and historical Anti-Xa recalls #706](docs/lanes/j-i-ca-us-ddi-antixa-release-2026-12-11.md) are verified live. Two separate evidence cases show three exact lot pairs and retain FDA-only quantities.

[Requena Stago hemostasis contract #704](docs/lanes/j-i-es-requena-stago-release-2026-12-11.md) is verified live. Its one lot, price and four-year term stay separate from the seven-lot tender and from actual performance.

[Ontinyent Stago coagulation contract #702](docs/lanes/j-i-es-ontinyent-stago-release-2026-12-11.md) is verified live. One lot links to its award, formalization and signed contract; the two planned starts remain separate.

[Ector County and Windom Stago records #700](docs/lanes/j-i-ector-windom-stago-release-2026-12-11.md) are verified live. Two separate historical cases link to five publisher documents without counting repeated Windom filings as additional purchases.

[Federal agreement activity #698](docs/lanes/j-i-stago-bpa-child-activity-release-2026-12-11.md) is verified live. The existing VA call is linked once, and the separate agreement shows only the source’s dated empty order result.

[Illinois STAR Max supplies award #696](docs/lanes/j-i-uic-stago-star-max-release-2026-12-11.md) is verified live. The UIC notice is separate from nine Illinois System filing rows and does not record an analyzer purchase.

[Parker order and VA agreement comparison #694](docs/lanes/j-i-us-stago-federal-followon-release-2026-12-10.md) are verified live. The exact VA call remains separate from both reported parent values.

[Earlier Cook County Stago award #692](docs/lanes/j-i-cook-county-stago-2014-award-release-2026-12-10.md) is verified live. The approved correction stays separate from payment evidence; six shared checks are counted once.

[Lossless Atlas startup geometry #690](docs/lanes/m-atlas-lossless-startup-release-2026-12-10.md) is verified live. Initial JavaScript is 329,300 bytes smaller before compression; six map views are pixel-identical.

[Cook County Health historical Stago contracts #689](docs/lanes/j-i-cook-county-stago-history-release-2026-12-10.md) are verified live. The 81 matching checks and separate 2023 board action remain distinct.

[Jackson Health System procurement records #686](docs/lanes/j-i-jackson-stago-awards-reader-release-2026-12-10.md) are verified live. Eleven report rows cover ten projects; differing values for the same project are not added.

[Product 360 cross-country comparison shortcuts #685](docs/lanes/m-product-compare-shortcuts-release-2026-12-10.md) are verified live. Three links go to exact source sections with keyboard and Back focus.

[Staclot Protein S lot 273074 source comparison #683](docs/lanes/j-i-staclot-273074-reader-release-2026-12-10.md) is verified live. Four regulator scopes keep the FDA aggregate and the two locally attributed non-import statements separate.

[Exact catalogue reference for Taiwan licence 039044 #682](docs/lanes/d-i-tw-039044-ref-reader-release-2026-12-10.md) is verified live. Both newer licence rows print REF 00367 and the earlier UDI filing remains under licence 020967.

[Taiwan licence update and U.S. device identity links #679](docs/lanes/j-i-tw-us-recall-crosswalk-reader-release-2026-12-10.md) are verified live. The newer register adds one licence key, and three exact UDI/model matches link the two jurisdiction views.

[U.S. device identifiers for historical recall products #677](docs/lanes/j-i-stago-recall-udi-reader-release-2026-12-10.md) are verified live. Two FDA recall records print the exact primary DI; one third link is catalogue/model context only.

[Historical Canadian and U.S. recall comparisons #675](docs/lanes/j-i-ca-us-historical-recall-reader-release-2026-12-10.md) are verified live. Two notices share 14 exact catalogue-and-lot pairs, and one later notice supports a product-only comparison.

[Exact FDA archive decision links #673](docs/lanes/d-i-fda-archive-exact-release-2026-12-10.md) are verified live. Twenty-three existing historical decisions now link to the individual FDA pages; the cohort still contains 26 decisions.

[Historical FDA analyzer references #671](docs/lanes/d-i-fda-legacy-analyzer-release-2026-12-10.md) are verified live. Product 360 keeps two dated FDA decisions separate from their named analyzer references.

[FDA decision K263879 #669](docs/lanes/d-i-fda-k263879-release-2026-12-10.md) is verified live. Product 360 links the exact FDA decision and agency review and explains why the mismatched indexed summary was excluded.

[Canadian Stago analyzer procurement #667](docs/lanes/g-j-canada-dnd-stago-analyzer-release-2026-12-10.md) is verified live. The Organization view presents one award, with two sources’ dates and total values kept separate.

[Malaysian sthemO DDi registrations #666](docs/lanes/d-i-sthemo-ddi-malaysia-reader-release-2026-12-10.md) are verified live. The assay and its quality control have separate registrations and remain separate from the safety case.

[Asserachrom HPIA device identity #663](docs/lanes/d-i-asserachrom-hpia-reader-release-2026-12-10.md) is verified live. Exact registry and historical FDA decision links supplement the existing three-notice recall comparison without widening scope.

[UK Stago control filings #661](docs/lanes/b-uk-stago-control-reader-release-2026-12-10.md) are verified live. Organization distinguishes the filed July dates from the April dates printed on the forms, without inferring current ownership.

[sthemO DDi M safety evidence #660](docs/lanes/d-i-sthemo-ddi-m-reader-release-2026-12-10.md) is verified live. Two government-hosted letters document one action and lot, with country scopes kept separate.

[STart Max EU and Malaysia records #657](docs/lanes/d-i-eu-start-max-reader-release-2026-12-10.md) are verified live. REF 59041 and REF 59017 remain distinct; only REF 59041 links to the reviewed Malaysian system listing.

[STic Expert EU identifiers #655](docs/lanes/d-i-eu-stic-hit-reader-release-2026-12-10.md) are verified live. Three exact catalogue references and two separately filed Milenia identifiers stay distinct; country drill-through is provided only for matching records.

[Additional EU identity checks #653](docs/lanes/d-i-eudamed-supplemental-readers-release-2026-12-10.md) are verified live. Three STA Satellite records and two Artéion source rows are available in Product 360 without changing the original four-comparison coverage summary.

[EU comparison coverage #650](docs/lanes/d-i-eudamed-comparison-coverage-release-2026-12-10.md) is verified live. The four comparisons show 50 rows for 42 device IDs from 294 rows across three exact manufacturer IDs; 244 rows remain outside these comparisons.

[Product 360 EU comparison shortcuts #649](docs/lanes/d-i-eudamed-comparison-shortcuts-release-2026-12-10.md) are verified live. Four named links open existing reviewed evidence without requiring users to know a device identifier.

[STA instrument identity comparison #648](docs/lanes/d-i-eudamed-sta-instruments-release-2026-12-10.md) is verified live. Product 360 separates 19 Compact Max and R Max identifiers and links six exact U.S. records.

[Quantra EUDAMED identity comparison #647](docs/lanes/d-i-eudamed-quantra-identity-release-2026-12-10.md) is verified live. One analyzer and four other EU records share a basic identifier. Only the cleaning cartridge matched an exact primary U.S. identifier in this screen.

[Tcoag EUDAMED and U.S. identifier comparison #646](docs/lanes/d-i-eudamed-tcoag-overlap-release-2026-12-10.md) is verified live. The app keeps eight two-row sets together under one identifier per set and links seven exact U.S. matches.

[EUDAMED sthemO identity comparison #645](docs/lanes/d-i-eudamed-identity-comparison-release-2026-12-10.md) is verified live. Official EU records and the manufacturer notice now show both printed catalogue pairings, without replacing either.

[Coag.One catalogue and device identifiers #644](docs/lanes/d-i-coagone-catalogue-comparison-release-2026-12-10.md) are verified live. Two gateway references stay separate from server licence 86765 and its distinct V7 and V8 identifier records.

[CAT software and system references #643](docs/lanes/d-i-cat-catalogue-comparison-release-2026-12-10.md) are verified live. Catalogue REF 86191 is shown as software, separate from CAT systems, operator training and ST Genesia.

[Eight historical FDA identifier checks #642](docs/lanes/g-fda-name-review-registry-release-2026-12-10.md) are verified live. No exact device registration/listing hits; all eight historical identities remain unresolved and outside trade totals.

[Maastricht and Jolimont QPlus studies #641](docs/lanes/j-i-benelux-quantra-studies-release-2026-12-10.md) are verified live. Two historical research records are separate from procurement, installation, and current use.

[Two UniHA Quantra frameworks #640](docs/lanes/j-i-fr-reunion-uniha-frameworks-release-2026-12-09.md) are verified live. They distinguish the equipment lot from supplies and maintenance, without identifying a Réunion hospital order.

[Japan Quantra notifications and Dokkyo QPlus study #639](docs/lanes/d-j-i-japan-quantra-release-2026-12-09.md) are verified live. Three separate device notifications and one historical study stay distinct from the 2021 recall.

[Atlas and Regulatory exposure accessibility #638](docs/lanes/m-atlas-regulation-accessibility-release-2026-12-09.md) is verified live. Decorative map labels remain visible; regulatory research links now have readable contrast.

[Réunion Quantra program and study #637](docs/lanes/j-i-fr-reunion-quantra-release-2026-12-09.md) are verified live. The hospital reports four analyzers program-wide, and a separate QPlus study reports 100 participants. Neither establishes an installation or purchase.

[Four more French sthemO lab scopes #636](docs/lanes/d-j-i-fr-cofrac-four-sthemo-methods-release-2026-12-09.md) is verified live. Four family-level scopes and a separate Limoges Quantra method do not change exact-model matches or public counts.

[Historical San Francisco VA Quantra use #635](docs/lanes/j-us-va-quantra-reported-use-release-2026-12-09.md) is verified live. Two VA originals support a historical site relationship without changing the existing award.

[Historical Yavapai Quantra QPlus use #634](docs/lanes/j-us-yavapai-qplus-use-release-2026-12-09.md) is verified live. One published retrospective report describes past use and keeps registry dates separate.

[Stanford Quantra QPlus research pilot #633](docs/lanes/j-us-qplus-stanford-pilot-release-2026-12-09.md) is verified live. One completed study with separate registry and publication counts; not clinical use or pediatric clearance.

[French public procurement records for Diagnostica Stago #632](docs/lanes/j-i-fr-stago-decp-award-scope-release-2026-12-09.md) is verified live. 61 newer and 18 earlier buyer-and-contract keys stay separate.

[Two French laboratory scopes naming sthemO #631](docs/lanes/d-j-i-fr-cofrac-sthemo-method-scopes-release-2026-12-09.md) is verified live. Paris and Nîmes remain distinct, with original method-level sources.

[Seven additional HemoSonics federal awards #630](docs/lanes/j-i-us-hemosonics-prime-contracts-release-2026-12-09.md) is verified live. The exact recipient, printed scope and earlier VA award remain separate.

[Four historical U.S. federal awards to Tcoag US Inc. #629](docs/lanes/j-i-us-tcoag-prime-contracts-release-2026-12-09.md) is verified live. Four original prime contract awards and 18 funding actions stay separate from Diagnostica Stago Inc.

[Thirteen federal awards with named instrument scopes #628](docs/lanes/j-i-us-stago-federal-named-instruments-release-2026-12-09.md) is verified live. Exact printed wording connects Product 360 and Organization without inferring device identifiers or installation.

[Nine VA bridge orders under one agreement #627](docs/lanes/j-i-us-stago-va-bridge-release-2026-12-09.md) is verified live. Nine order commitments remain separate from the parent agreement and the earlier Lebanon award.

[Seven Stago federal awards #626](docs/lanes/j-i-us-stago-federal-awards-release-2026-12-09.md) is verified live. Seven federal awards reconcile to 20 funding actions, without treating commitments as payments or locations as operating sites.

[Global Atlas from the public landing page #625](docs/lanes/j-i-global-atlas-bare-entry-release-2026-12-09.md) is verified live. Global Atlas opens from a fresh Overview link, preserves focus and Back, and shares the exact workspace URL.

[Taiwan STA-R Evolution supply roles #624](docs/lanes/d-j-tw-star-evolution-supply-role-release-2026-12-09.md) is verified live. Six existing UDI rows are labelled as supplies under one analyzer licence; the 82 reviewed pairs and holds are unchanged.

[Quantra QPlus completed study comparison #623](docs/lanes/j-s-quantra-qplus-completed-study-cohorts-release-2026-12-09.md) is verified live. The Zürich and U.S. studies show different research relationships and source counts, not purchases or shipments.

[D-Di Plus cross-market keyboard focus #622](docs/lanes/j-i-ddi-cross-market-keyboard-focus-release-2026-12-09.md) is verified live. The two country links focus the destination; Back restores the exact originating link.

[Asserachrom HPIA exact lot comparison #621](docs/lanes/j-i-asserachrom-00615-lot-comparison-release-2026-12-09.md) is verified live. Three regulator records refer to one lot; the FDA’s 438 units are an aggregate, not a per-market count.

[D-Di Plus Taiwan, Europe, and Brazil lot comparison #619](docs/lanes/g-j-ddi-plus-tw-europe-brazil-comparison-release-2026-12-09.md) is verified live. One of the two Taiwan lots also appears in Brazil’s three-lot attachment. The broader letter and Taiwan’s 600 affected units stay separate.

[VA Quantra award and option #618](docs/lanes/j-i-us-va-quantra-award-option-release-2026-12-09.md) is verified live. The case separates $164,600 committed from the $411,500 potential, without claiming payment or a clinical installation.

[Cook County Quantra approval and equipment payment #617](docs/lanes/j-i-cook-county-quantra-payment-release-2026-12-09.md) is verified live. The same contract number ties one $79,000 equipment check to the $229,000 approval ceiling without confirming installation or delivery.

[Tcoag Malaysia–U.S. exact printed-code navigation #615](docs/lanes/j-i-tcoag-malaysia-us-exact-crosslinks-release-2026-12-09.md) is verified live. The T1202 comparison connects source records without equating registrations or packs.

[Workcell exact Anvisa cancellation navigation #614](docs/lanes/j-i-sta-workcell-single-cancellation-release-2026-12-09.md) is verified live. The exact Brazilian decision has one link and a keyboard-accessible jump.

[qLabs FIB Malaysia and ANZ source comparison #613](docs/lanes/d-j-qlabs-anz-my-source-scope-release-2026-12-09.md) is verified live. Four Malaysian references and five brochure references retain separate market roles.

[QPlus pediatric registry comparison #612](docs/lanes/j-s-us-qplus-pediatric-registry-release-2026-12-09.md) is verified live. One earlier terminated study stays separate from two later plans.

[Brazil–Malaysia STic Expert HIT comparison #611](docs/lanes/j-i-stic-hit-brazil-malaysia-release-2026-12-09.md) is verified live. Brazil’s single record stays separate from Malaysia’s family and control.

[QStat obstetric registry comparison #610](docs/lanes/j-s-us-qstat-obstetric-registry-release-2026-12-09.md) is verified live. Three registered research scopes stay separate from the FDA decision.

[Malaysia Tcoag registration comparison #609](docs/lanes/j-i-tcoag-malaysia-system-family-release-2026-12-09.md) is verified live. One archived system and one later family remain separate.

[Destiny Max reagent name comparison #608](docs/lanes/j-i-sta-destiny-max-reagent-name-overlap-release-2026-12-09.md) is verified live. Seven commercial names match; product identities and regulatory decisions stay separate.

[STA Workcell Max source comparison #607](docs/lanes/j-i-sta-workcell-separate-scopes-release-2026-12-09.md) is verified live. California design approvals, French lab reporting and Brazil’s cancellation remain separate.

[Six FDA refusal archive snapshots #606](docs/lanes/g-i-us-fda-six-refusal-archives-release-2026-12-09.md) is verified live. The recovered years and rolling update stay separate from earlier pinned counts and shipment data.

[QStat FDA and applicant source comparison #605](docs/lanes/j-us-qstat-cohorts-release-2026-12-09.md) is verified live. One FDA decision, separate reported comparison results and no inferred shared cohort.

[Tcoag U.S. label evidence #604](docs/lanes/d-j-tcoag-original-labels-release-2026-12-09.md) is verified live. Eleven original U.S. labels stay separate from equipment counts, catalogue identity and market availability.

[Brazil historical Anvisa decisions #603](docs/lanes/j-i-br-anvisa-notification-history-release-2026-12-09.md) are verified live. Four administrative cancellations remain distinct from the holder snapshot, recalls and trade.

[Madrid name and ownership history #602](docs/lanes/j-i-es-madrid-colman-release-2026-12-09.md) is verified live in Spain Organization. It keeps historical representation and current ownership separate.

[Pallars and Berga #601](docs/lanes/j-i-es-pallars-berga-release-2026-12-08.md) are verified live in Spain Organization and Product 360. Pallars's three extensions stay under the same contract. Berga's signed lot 3 is distinct.

[Taiwan safety notices #600](docs/lanes/g-j-taiwan-distinct-safety-notices-release-2026-12-08.md) are verified in [Taiwan Trade](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/trade?country=TW) and the linked evidence surfaces. The older one-kit customer-stock entry is not an import.

[Taiwan Product 360 snapshot #597](docs/lanes/d-j-taiwan-licence-snapshot-release-2026-12-08.md) is verified in [Taiwan Product 360](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/products?country=TW). The six archived licence keys are included in the 60, not additional.

[Taiwan affected imports #596](docs/lanes/g-j-taiwan-affected-imports-release-2026-12-08.md) are verified in [Taiwan Trade](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/trade?q=00662&country=TW). Affected totals, applicant and addresses stay at their own source levels.

[Five historical Spanish awards #591](docs/lanes/j-i-spain-historical-awards-release-2026-12-08.md) are verified in [Spain Organization](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/organization?country=ES), with the Madrid extension counted only under its award.

[Spanish corporate notices #579](docs/lanes/j-i-spain-corporate-notices-release-2026-12-08.md) are verified in [Spain Organization](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/organization?q=H+B+414823&country=ES), with two distinct 2016 filings and the old correction preserved.

[Spanish hospital contracts #574](docs/lanes/j-i-spain-hospital-contracts-release-2026-12-08.md) is verified live in [Spain Organization](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/organization?country=ES). Madrid's extension and Aranda's equipment rental are shown at their own grain.

[Brazil registry expansion #570](docs/lanes/j-i-brazil-other-holder-register-release-2026-12-08.md) is live in [Brazil Product 360](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/products?country=BR). It shows 62 additional registration IDs apart from 11 instrument IDs, without inferring imports or current authorization.

[Evidence keyboard fix #576](docs/lanes/j-i-evidence-keyboard-pagination-release-2026-12-08.md) is verified live. [sthemO context #569](docs/lanes/j-i-sthemo-awards-framework-release-2026-12-08.md) keeps the two Duke awards, French framework and Czech contract separate. See the [operational tracker](NEXT_PHASE_STATUS.md) for the release queue and limitations.

## Progress and continuation
At the owner’s requested 20-minute cadence, send one short update after every scheduled run, including when nothing material changed. State verified progress, any genuine blocker, and the next step. Outside that cadence, report only meaningful milestones or questions that need owner action. At the end of each active task, record next executable action and blockers in GitHub. If a task ends early, resume from the latest issue and status rather than restarting. Use scheduled/ongoing functionality only where supported and authorized; the owner controls permissions and can pause. Never promise background execution if no active task is running.

## Definition of done
All P0 gates in PROJECT_GUIDE.md and issue #1 validated; all feasible P1 lanes delivered or clearly documented with owner-accepted boundaries. A CEO understands the executive brief within 60 seconds. A specialist drills from KPI to contributing record, product/material and original evidence without losing context. Public-only, source-aware, global architecture, no fabricated trade routes or compliance status, actual responsive UI, reproducible release, tests and verified live URL. Document remaining unknowns separately from implementation defects. Provide final release manifest, QA report, guide, source coverage, screenshots and verified URL.
