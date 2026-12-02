# E/I: SDS index reconciliation and ordinary accessory catalogue evidence

- Scope claim: [issue #1](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7344617167). Feature branch: `dot/e-i-physical-accessory-document-cohort`. Main base: `0237d9385998cf8637b2b23543ef627fa0a0149d`.
- Part of Priority 1 E/I in the [next-phase directive](../LAWRENCE_NEXT_PHASE_2026-12-02.md). See the [existing exact index-original and historical public lookup receipt](sds-index-coverage.md) for first-party PDFs and observed access behavior.
- Only the non-identifying SDS source and page count breakdown is included in the application. The accessory review is recorded as bibliography and aggregate counts only; the project does not publish item-level source facts in the application or current source tree without an eligible display-rights basis.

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

Ten selected catalogue edition/reference pairs, covering five distinct exact strings and 28 page-locator occurrences, were checked. These historical administrative review counts are not a product count, a market, a data reuse basis or new SDS coverage; no per-item outputs are in the current public projection. Neither original is independent of the common publisher.

**Access versus reuse:** the PDF colophons reserve rights. The [corporate](https://www.stago.com/additional-topics/disclaimer/) and [Swiss-host](https://webch.stago.com/fr/rubriques-complementaires/mentions-legales/) legal notices restrict source copying or reuse. No eligible basis was independently established for reproducing item-level extracts. The current [catalogue receipt](../../lanes/e-i-physical-accessory-documents/catalogue-bibliography.json) is bibliographic metadata and aggregate review counts only, is not used by the application and does not include row-level locators or any material assertions. No source PDF, image, quoted description, item-level parser or observation projection is tracked in this tree. The next safe source increment uses independently eligible regulator-authored facts, without reusing this catalogue cohort.

## Replay and quality

The index replay needs Python and an ImportDemo checkout containing the exact pin. It does not read PDF page text. An optional fingerprint flag compares only the original bytes of already-retained catalogue files (no new retrieval or per-item replay required).

```sh
python -B lanes/e-i-physical-accessory-documents/replay.py --upstream <pinned-ImportDemo-checkout>
python -B -m unittest discover -s lanes/e-i-physical-accessory-documents -v
npm run validate && npm test && npm run build
npx playwright test tests/sds-index-coverage.spec.ts --workers=1
```

The SDS replay fails closed on changed pinned inventory or allocation and compares the tracked aggregate. Browser checks cover hidden-under-search behavior, Back, 320px, and the absence of catalogue receipt IDs and portal-probe details in the bundle. Canonical release and queries are unchanged. No main, settings, upstream, Pages pin, rollout, or live change.
