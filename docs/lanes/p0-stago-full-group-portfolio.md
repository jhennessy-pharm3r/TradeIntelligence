# P0 — complete worldwide Stago group portfolio

Owner direction 2026-12-04. This is the highest-priority substantive development lane under STAGO_CLIENT_READINESS.md. Maintain existing public-only, independent review and exact release safeguards.

## Completed initial discovery reconciliation

Six pinned ImportDemo source JSONs, one local analyst application mapping. Exact uppercase/trimmed application-key joins, no inferred ownership or SKU identity. Read [audit](../audits/stago-full-group-portfolio-2026-12-04.json). The 249-key analyst list covers 122/131 public-cohort keys; all 35 direct decisions, 108/117 listing keys and 94/98 UDI keys. 127 seed-only keys need independent retrieval, nine public-only keys remain in the queue. Combined 258 keys are investigation scope, not 258 verified Stago-owned clearances or products. Existing source holds remain binding. Analyst mapping retained outside public repository; script accepts it locally. The original CSV has 249 distinct keys, 23 literal applicant strings, one missing generic product-code label, and all 35 direct-applicant literal strings agree (after trim/uppercase). Do not expose analyst-only keys, rows or private source data in public runtime or logs.

## Mandatory group/source coverage

Stago's [group page](https://www.stago.com/stago-group/at-the-heart-of-haemostasis/) identifies Diagnostica Stago, Agro-Bio, BioCytex, DSRV, HemoSonics, Synapse, Tcoag and BioCare, and reports over 350 marketed products (not an exact SKU denominator). [Timeline](https://www.stago.com/stago-group/key-figures/) identifies historical acquisitions and predecessor relationships, including Thrombinoscope and Life Diagnostics/Octapharma diagnostics and Trinity Biotech coagulation activity; do not sweep unrelated predecessor product lines into the group. [Regional and specialty directory](https://www.stago.com/distribution/) supplies further coverage anchors.

| Entity/brand | Required source work |
|---|---|
| Diagnostica Stago and all regional subsidiaries | All manufacturer catalogues, websites including sthemO, IFU/SDS, historic catalogues, registration listings, FDA submissions and country-specific registries. Include non-US/RUO/accessories and discontinued variants. |
| Tcoag including Ireland/Germany/US historical | Current and historical product/REF lists, original Trinity coagulation-business transfer evidence, instruments/reagents/consumables/software; separate historical entities, dates and roles. |
| HemoSonics | [US](https://hemosonics.com/products/) and [international](https://hemosonics.com/products-international/) order tables; separate regional refs, qLabs marketed/distributed role (not assumed manufacturer); IFU, SDS, applications, GUDID; investigate contradictory REF strings on auxiliary pages. |
| BioCytex | [Catalogue](https://www.biocytex.com/products-services/catalogue/) kits and antibodies; variants, RUO/IVD distinctions, exact refs, original technical documentation and national registers. |
| Agro-Bio | [Antibodies](https://agrobio.stago.com/products/antibodies/), [animal blood by-products](https://agrobio.stago.com/products/biological-raw-materials/animal-blood-by-products/), disposables and other raw materials; source species/host and material role; review scope and distribution rights. |
| DSRV | Acquire original catalogue, regulator records, historical product-line transfers and separately resolve predecessor identities. |
| Synapse and Thrombinoscope | Current/historical thrombin-generation products and software, regional documentation, exact REF, dated commercial vs R&D roles. |
| BioCare | Verify distribution and product roles (including Quantra); distinguish own product vs reseller. |
| Additional entities/brands/locations | Review all 41 roster records, additional leads, all aliases/acquisitions, DiagDev/Artéion and regional affiliates; verified product or documented none found/blocked, not assumed ownership. |

For each entity and source record, record source vintage/locator, rights, discovery/verification status, current/historical/region, legal entity roles, precise product family vs REF vs model vs DI vs package. Recover original FDA application records by key independent of applicant, use dated group linkage; source-record roles and exact key matches never prove current ownership. Link all source rows both directions. Preserve separate evidence scopes, unmapped records and conflicts; do not merge products by name alone.

## Implementation receipt

`node scripts/reconcile-stago-group-portfolio.mjs /path/to/pinned/ImportDemo` validates Git blob hashes and emits a public-source crosswalk and counts. Optional `--analyst /private/mapping.csv --private-output /outside/repo/report.json` performs private enrichment without placing raw analyst identifiers/records in standard output, public graph or repository. Node fixture tests: `node --test tests/stago-group-portfolio-reconciliation.test.mjs`. Logic and fixture assertions executed in connector runtime against actual pinned upstream records; native Node/CI and independent review still required. No runtime data or live release changed by this lane.

## Acceptance

Reconcile all group entities and all available public source records, original decision documents, catalogue and regulatory sources and facility/partner/trade/recall/material relationships. Product 360 uses one canonical identity and typed reversible links; missing application, non-group historical applicant, unknown current holder, unlinked catalogue/UDI/listing, confirmed exemption and conflicts visible in evidence coverage. Record per-entity/source admitted, held, excluded, inaccessible and unsearched counts. No unsupported completeness claims; no data loss, duplicate counts or generic market additions. Expand beyond existing 35/249/258 identifier cohorts. Publish verified increments via existing CI/review/stage/HTTPS gates.
