# S0b — general Market and NDC public scope isolation (2026-12-04)

Status: implementation candidate, stacked on S0a #438. No publication or new evidence admission. Do not merge the stacked branch into its parent; retarget to main only after #438 integration and repeat exact-head Quality/review as required.

## Scope disposition

- General Market overview, manufacturers, product codes, FDA line explorer, geographic atlas, registry and source coverage: legacy direct URLs resolve to an explicit retired view, without market filter propagation, dataset fetch, search, export or unrelated product content. Main navigation no longer offers Market.
- Five generated files excluded from the public package: market-index.json, market-2026-08.json, market-2026-09.json, market-2026-10.json, market-ndc-index.json. Their generation scripts, source rights, historical research and model tests remain in the repository.
- Exact six-asset market-free-online-atlas-v1 profile: index.html, data/release.json, the main JS/CSS pair and deferred online Atlas JS/CSS pair. Previous exact profiles remain valid for pinned historical rollback only. Public staging copies only the canonical release; no unrelated files are copied even if generated separately. The Stago evidence JSON is unchanged. Verify actual build inventory/bytes and HTTP 404/410 for retired assets before publication.
- Four retired-market browser specs retained byte-for-byte under research-tests/retired-market as .research files; retired Market cases in mixed browser specs replaced with negative route/scope tests, while Stago, map, navigation, tariff and research coverage is preserved. New build, HTTP, direct route, history, desktop/mobile and stage/verify-profile regression checks are required.
- Remaining S0 work: standalone tariff catalogue/historical schedule and broad national aggregate displays and associated payloads, plus remaining evidence scope review. No claim of complete Stago-only runtime until that work passes. No new trade shipment, product identity, material, or partner admitted.

## Gates

Exact push/PR CI, independent review, Stago evidence parity, screenshots, main CI, exact stage and publication manifest, actual HTTPS smoke including retired assets. Prior verified live runtime 8bd8ee57399845cd2338bb280247868dbd1837cf / manifest f309b17b67954afb946911461497241fb6b37d60a556f05cf45128bc61362868 remains rollback. Browser artifacts must be inspected before declaring release eligibility. Container GitHub DNS unavailable; native Quality and connector are the current verification route.
