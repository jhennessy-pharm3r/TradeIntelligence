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

## Integrated candidate and public publisher review

Combined exact archive-calendar head `4f436e42ee6628b53d71ae8b729fac863fc33a72` and line-register head `31c7c12c68ce1dbcda90657a586570fcb34599c7` on main `a90d96422b4381ab48f1f1ae4bba3fa0e74f8565`. Calendar and canonical release retain their separate grain; Trade headline explicitly distinguishes upstream register rows from independently verified lines. Both constituent heads had green push and pull-request Quality checks (archive: 47098082718 / 47098089034; register: 47098815707 / 47098824386). Combined-tree checks, source rights and independent review remain required.

On 2026-12-03, the official [FDA Imports Entry Data Search](https://datadashboard.fda.gov/oii/cd/impentry-table.htm) exposed the published identifier, arrival/submission, port division, origin, product code/description, manufacturer FEI/name/country, and final disposition/date fields and linked the separate [monthly raw download page](https://datadashboard.fda.gov/oii/cd/imports-shipment-details.htm). The official [Compliance Dashboards](https://datadashboard.fda.gov/oii/cd/index.htm) describes public-cleared source data and monthly ZIP posting. General [FDA Website Policies](https://www.fda.gov/about-fda/about-website/website-policies) describes a public-domain default except where noted; this is not the distinct openFDA API's CC0 grant. The projection does not include the published filer names, address fields, copied documents or private inputs. Official availability-manifest retrieval was unavailable in this review environment; monthly original archives and any archive-specific notices were not independently examined. Source-specific redistribution clearance remains held pending independent review of the actual retained publisher archive/terms and exact upstream evidence. Do not infer permission from public access alone.

## Offline original-archive replay tool (implementation, not original acquisition)

`lanes/g-shipment-original-replay/replay.py` provides a separate no-network, streaming original ZIP verifier. Its input coverage is the exact upstream file SHA-256, its projection is pinned to the twelve exact Git blobs, and it reconciles all 15,496 selected records against 556 member receipts before opening a single requested month. It checks whole ZIP size/SHA-256; exact member names, compressed/uncompressed SHA-256, CRC, byte sizes; original CSV schema and full row counts; selected source record locator, derived evidence ID and all 12 projected raw fields; member and archive totals. It emits only a scope-labelled receipt and aggregates, not raw rows or personal/filer fields. The complement of selected rows is not a new independent FEI/name recall screen: the historical selection criteria must be reviewed separately. The two unknown months are refused; a new original there requires a separate source/vintage review.

To use after a permitted, separately documented publisher acquisition of the exact ZIP:

```sh
python3 -B lanes/g-shipment-original-replay/replay.py --month 2016-01 --archive /local/original/Shipment-Details-2016-01.zip --coverage /local/pinned/ImportDemo/data/stago/historical/coverage.json
python3 -B -m unittest discover -s lanes/g-shipment-original-replay -v
```

The root model test executes 12 synthetic ZIP regressions, including multiline CSV fields, rejected/absent selected rows, changed bytes, member and archive count mismatches. Synthetic tests are not original replay. No original ZIP was obtained by this increment, no rights or independent selection-recall clearance is implied, and no runtime/canonical/export or Pages data changed. The actual original acquisition, receipt capture, independent review and deployment gates stay held.
