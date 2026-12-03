# G — Historical FDA archive line register (candidate)

Source: public ImportDemo `ea81fd570c6f4cadd8531dc827f17dcda5f76f5b`, [line dataset](https://github.com/jhennessy-pharm3r/ImportDemo/blob/ea81fd570c6f4cadd8531dc827f17dcda5f76f5b/data/regulated/stago_import_lines.json), Git blob `0e7982884e1ce2e8405874c49385819e25c6c80a`; [coverage](https://github.com/jhennessy-pharm3r/ImportDemo/blob/ea81fd570c6f4cadd8531dc827f17dcda5f76f5b/data/stago/historical/coverage.json), Git blob `457f48d9db536dbe2b28205ab81ca7213653e70b`. FDA [Data Dashboard](https://www.fda.gov/about-fda/performance-data/fda-data-dashboard) identifies the underlying import transparency datasets as public and [FDA website policy](https://www.fda.gov/about-fda/about-website/website-policies) generally permits reuse of public-domain FDA content, subject to specific notices. The projection contains bounded factual source fields, no filer names, copied documents, credentials or private inventory; independent review of source-specific reuse remains required before deployment.

## Reconciliation

- 15,496 accepted upstream archive observations: 13,239 exact manufacturer-FEI selections and 2,257 separate manufacturer-name review selections. No rows removed; 0 independent FDA original archive replays or canonical admissions.
- 128/130 archive month receipts; July 2021 and March 2025 remain unknown. 15,461 distinct uncompressed-member SHA-256 plus original row number keys (35 excess repeated occurrences) and 15,460 distinct FDA entry/doc/line IDs (36 excess occurrences). Different counting grains; neither proves physical shipment counts.
- 556 member receipts retained with ZIP SHA-256, member name, uncompressed SHA-256 and archive month; source row locator and original evidence ID retained for each observation. Dates and FDA product codes remain as filed. Exact manufacturer-FEI selection is not verified ownership, current facility, commercial product, ingredient, customs importer, tariff or compliance.

## Replay

Check out the exact upstream commit in a separate local directory (do not modify it). Run `node scripts/build-shipment-line-register.mjs /path/to/pinned/ImportDemo`. The generator checks both Git blob SHA-1 identities before parsing, checks period/member/count/role boundaries, and writes the allowlisted projection as 11 annual JSON arrays plus receipt. Verify `git diff --exit-code -- src/trade-lines/*.json`. No runtime upstream network fetch, no new provider or dependency.

## UI and release boundaries

The separate supporting register in Global Trade uses shared analytical table controls, source-grain-aware charts, local URL selection, exact source locators, and scope-labelled exports. Canonical data unchanged. Existing Atlas geography is not applied to reported origin. Distinct name candidates and duplicates remain visible. Existing PR #275 covers archive calendar statistics; the two branches need integration review of the shared coverage sentence. No deploy or owner acceptance implied. Local clone/dependency install unavailable in this environment; hosted Quality, screenshot inspection and independent approval required.
