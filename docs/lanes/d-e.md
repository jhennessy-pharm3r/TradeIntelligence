# D/E handoff: public catalogue and document pilot

**Status:** Implemented pilot; lanes D/E remain **IN PROGRESS**. Branch `dot/d-e-products`, started from `57cf15168fcbc9946f19c666010adf6e52863d24`. This pilot uses original public sources, not a reused upstream snapshot. Nothing has been deployed or merged by this lane.

## Coverage and receipt

| Input or output | Result |
| --- | ---: |
| Commercial catalogue PDFs/American FDA page/FDA-hosted summary/AccessGUDID original downloads | 7 |
| Vietnam official declarations verified via indexed official text, direct HTML failed | 3 |
| Direct byte-retrieval failures among the ten published source descriptors | 3 |
| Total selected source descriptors accepted/rejected | 10 / 0 |
| Selected catalogue line occurrences/deduplicated repetitions/accepted REF-edition observations | 28 / 15 / 13 |
| Product families/products/variant observations | 3 / 7 / 17 |
| Regulatory or identifier observations | 6 (2 FDA 510(k), 1 UDI-DI, 3 Vietnam declarations) |
| Components/generic material classes/material observations | 3 / 1 / 3 |
| Source-cited evidence claims | 20 |
| Directly reviewed original IFU/SDS | 0 in this pilot, not a worldwide zero |
| Exact SKU-level shipments, taxons, chemical identities or compliance conclusions | Not assessed; no records generated |

Original URLs, observed dates, pinpoint locators, access status, retrieval date, byte lengths and SHA-256 digests (when retrieved) are in `lanes/d-e/release.json`. An English-language catalogue hosted by Stago France is not presumed to be evidence of country-specific availability. Physical pages are 1-based PDF pages; variants preserve the edition and all matched pages. Records are curated and normalized for an explicit allowlist, not all pages/catalogues/registrations. Original PDFs/HTML are not committed; viewer rights are link and factual summary only. No personal fields or copied proprietary definitions are published.

## Verification and replay

Run from the repository root with Python 3, `curl` and Poppler `pdftotext`:

```sh
python -B lanes/d-e/build.py --source-dir /tmp/ti-de-sources --fetch --output /tmp/ti-de-rebuilt.json
python -B -m unittest discover -s lanes/d-e -p 'test_*.py' -v
cmp lanes/d-e/release.json /tmp/ti-de-rebuilt.json
sha256sum lanes/d-e/release.json
```

Dec 1 pilot: six tests passed; replay against the same seven downloaded originals was byte-identical. SHA-256: `7b8f2d534e39a65d0c44cb79cc5bd5e6a1770fc2acb816b1d55b016ccb5d84bb`. A fresh original response may change; review changed hashes against the output before refreshing and update the retrieval date only for an actual refreshed review. The directly retrieved documents are parsed for confirming markers; the three Vietnam declarations in `source-plan.json` are reviewed indexed observations, with no SHA-256 assigned. The build does not claim to download those declarations or their attachments. Repeated records and an ambiguous attachment are explicitly separated.

## UI integration

Read `release.json` at build time; do not fetch branch HEAD from the browser. Use `tables.product_variants.product_id`, `product_registrations.product_id`, and `evidence_claims.subject_id` links as keys; `evidence_claims.document_id` resolves to the source. Each row preserves its own grain. Display `scope`, source market, limitations, document locator and original link at drill-down. The variants include catalogue observations, three Vietnam declarations, and one UDI device model; do **not** use a total as a SKU count. Identifier strings preserve leading zeroes. The UDI expressly does not display a premarket number. Do not hand down the named device's K130090 to model 58990 or attach the older predicate to the current model. For REF 00801 and 58832, the Vietnam manufacturing statements are market-bound; only another explicit, corroborated join can add a canonical facility ID or confirmed U.S. evidence.

## Next actions and blockers

- Obtain direct originals or a stable lawful archive for Vietnam declarations and separately verify original IFU/SDS authorship, revision/version, and device reference. Dossier 721083 says **58833 (TA-4V)**; its listed document name mentioning **58832 (TA-8V)** is not proof of applicability to 58833 or a substitute registration for 58832.
- Extend actual catalogue coverage, registration editions, labeler/manufacturer mapping and validated exact-reference crosswalks. Preserve candidates and unresolved links. Extend product documents without copying rights-restricted works into the release.
- Integrate compatible rows into the common reviewed release and add desktop/mobile UI checks. No lane or launch gate is closed based on this pilot.
