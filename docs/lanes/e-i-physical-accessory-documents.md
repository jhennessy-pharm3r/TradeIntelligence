# E/I: SDS index reconciliation and ordinary accessory catalogue evidence

- Scope claim: [issue #1](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7344617167). Feature branch: `dot/e-i-physical-accessory-document-cohort`. Main base: `0237d9385998cf8637b2b23543ef627fa0a0149d`.
- Part of Priority 1 E/I in the [next-phase directive](../LAWRENCE_NEXT_PHASE_2026-12-02.md). See the [existing exact index-original and historical public lookup receipt](sds-index-coverage.md) for first-party PDFs and observed access behavior.
- Only the non-identifying SDS source and page count breakdown is included in the application. The physical accessory source receipt is intentionally outside runtime pending independent evidence and rights review.

## Frozen SDS index reconciliation

Pin: ImportDemo `d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf`, `data/stago/sds/index.json`, SHA-256 `92bbf41c5ae7f61a143d8211902b87692243db8b3c4da44289a9d826788e5117`. Read-only. Every normalized row in this replay points to one of two manufacturer indexes; no individual document pointer or original was acquired or recorded.

| Index | Page 1 | Page 2 | Accepted pointers | Pointer rows with literal US suffix |
| --- | ---: | ---: | ---: | ---: |
| Stago, 2025-12-16 | 49 | 14 | 63 | 5 |
| BioCytex, 2023-04-27 | 44 | 11 | 55 | 3 |
| Total | 93 | 25 | 118 | 8 |

All 118 rows reconcile to index IDs, revision dates, URLs, checksums, page ranges and a single index-pointer evidence type. No same-REF duplicate within one source, no rejected rows within the pinned artifact, and zero actual individual URLs. Of 73 exact strings, 45 appear in both indexes, 18 only in Stago, and 10 only in BioCytex. Eight suffix-bearing rows use five distinct literal strings. An overlapping string is not a merged product. Suffix, language and index filename are not market assertions. The recorded six HTTP 503s are historical, scoped lookup attempts; zero individual sheet originals were verified in that check. No new lookup was made here and no result implies a product contains or lacks a material.

## First-party originals: passive physical accessory cohort

The corporate site's [English catalogue](https://www.stago.com/sites/default/files/2024-06/Stago-catalogue-2024-English-version.pdf) (May 2024, 5,473,321 bytes, SHA-256 `e498639526bd79ea5fd3285b030ea8353657f8764cccc21af951102f96756953`) and the Swiss-hosted [English catalogue](https://webch.stago.com/sites/stago_ch/files/2022-12/Stago-Katalog-English-2022.pdf) (July 2022, 5,502,508 bytes, SHA-256 `9a103e45b37912340b8ecdb8a9b4d1eb54ff6bb6818ab53dc96f64265eaf0965`) each opened without credentials on December 2, 2026. Both have 76 PDF pages; dates/publisher were checked at the page-76 colophon (month precision, not asserted effective or availability date). Hosts are bibliographic, not commercial geographies.

The reviewed passive accessory cohort includes one sample container, three reducer sizes and one microcup. Five exact printed REF strings across both editions yielded 10 verified REF-edition observations (0 unresolved, 0 rejected inside this selection); 28 supporting physical PDF page occurrences (pages 7, 12, and 15 across the files). Repeated locators are not new observations. Four REF strings are printed beside descriptions that identify broad plastic, and one beside a description identifying broad glass; the projection admits nothing beyond the coarse physical material class and ordinary accessory role. The catalogue entries are not product-specific SDSs, whole-product material inventories, formulas, ingredient absence, classifications, registration, current supply, permission, or trade. Neither original is independent of the common publisher. No catalogue facts were inferred from the SDS index.

**Access versus reuse:** the PDF colophons reserve rights and both [corporate](https://www.stago.com/additional-topics/disclaimer/) and [Swiss-host](https://webch.stago.com/fr/rubriques-complementaires/mentions-legales/) legal notices restrict source copying. No PDF, image, quoted description, or full catalogue dataset is embedded, committed, or served. The exact [staged source receipt](../../lanes/e-i-physical-accessory-documents/material-observations.json) contains only new normalized factual metadata and broad physical classifications. No app import or claimed reuse permission. Independent review must verify field-level provenance and factual display rights before publishing a product/passport panel. Keep separate historical records; an exact REF is not a current-market/device crosswalk. Do not attach a whole-device materials assertion or pass any row into screening.

## Replay and quality

Save the exact manufacturer catalogue downloads outside the repository as `stago-corporate-2024.pdf` and `stago-swiss-host-2022.pdf`. No source bytes are bundled. Python plus `pdfinfo` and `pdftotext` are required.

```sh
python -B lanes/e-i-physical-accessory-documents/replay.py --upstream <pinned-ImportDemo-checkout> --catalogues <temporary-source-directory>
python -B -m unittest discover -s lanes/e-i-physical-accessory-documents -v
npm run validate && npm test && npm run build
npx playwright test tests/sds-index-coverage.spec.ts --workers=1
```

Replay fails closed on changed original bytes/pinned inventory or locator scope, compares both tracked JSON projections, and does not return source text. Local: 4 new Python tests, 165 JS tests, release validation (110 findings / 40 sources / 27 receipt originals, unchanged), production build, and 2 focused Chromium checks passed. Checks cover hidden-under-search behavior, Back, 320px, and the absence of staged material observations and portal-probe details in the bundle. App coverage aggregate SHA-256 `0ac4f7ad8bdd68ff8366ba6fc085770d2f1ef7a829ce3d7c301170f99ce9693b`; staged material receipt SHA-256 `307907a54ac8c622bdc0b7a2b71c01845f39ba57733efadd69e45098093b6c08`. No main, settings, upstream, Pages pin, rollout, or live change.
