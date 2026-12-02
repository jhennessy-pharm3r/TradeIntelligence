# D/I — canonical AccessGUDID equipment reader

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7332604822) · branch `dot/accessgudid-equipment-canonical-reader` · base `ac430ee4cc519e61f353ccf64a900a2210ddb7d0`.

## Admit only the reviewed rows

The [independently reviewed #85 receipt](d-i-accessgudid-equipment.md) is the authority: four exact GS1 primary DIs from eight checked AccessGUDID v3 responses (two selectors per record, each pair byte-identical). The build checks landed receipt bytes against SHA-256 `e5ab71b8487bac38ba95d8eaa3392b77adb46437708804aafeef4279969afadf` from `0fb84ea7fb6e3c8b3e9b431e5d286f937a1acbe2`, then compares every reviewed browser field to the receipt. The release validator independently requires one exact claim and one exact source per admitted DI, with exact source URL, capture date/hash, fields and scope. No new source request is required to build or use the app, and no original JSON, contact, licensed vocabulary, clinical, material or method fields are in distributable assets.

**Products & materials:** search by exact DI or printed brand under US evidence jurisdiction. For example, `#/products?q=03607450590265&country=US&record=gudid-03607450590265` opens one specific record. Both STA R Max records remain separately navigable by their own DI and official version/model. No catalogue field is supplied in **any** of the four equipment records: `udiScope.catalogNumber` is explicitly `null`, `relatedKey` is `""`, and the reader shows “Not supplied in this record,” not a blank string, zero, guessed REF, or same-name suggestion. Software observations retain their exact catalogue strings and existing same-number links. The optional hypothetical UDI screen remains attached only to the prior software records; none of the equipment observations is a regulatory assessment.

Device publication date, public version date/number and reviewed source capture date are independent database fields. The app renders the original capture SHA-256, reported labeler, issuing agency and public record key, with a secondary official link and [NLM reuse terms](https://accessgudid.nlm.nih.gov/terms). A labeler, brand, DI and model observation does not establish catalogue identity elsewhere, clinical or functional correspondence, manufacture, current authorization/availability, commercial ties or movement. Shared label text allows search, not a product/variant/market join.

## Compatibility and reproducibility

- Schema **0.11** replaces 0.10 for this new app/data pair. Only the UDI catalogue value is newly nullable, and public version number is present for the equipment cohort where checked. The 0.11 validator does not load a 0.10 asset; each older stage/live app remains paired with its own immutable 0.10 data and validator. No change to any queue, publications or publication controls.
- Expected release `integrated-2026-12-02-1126c277b2e0`, JSON SHA-256 `d12e977a850735201d11d27d7dafcea330d8b923f3fb9bfe5d5d922cd04fba35`, local build manifest SHA-256 `f21e7b1ac4e498d0640254aadcc814d9f410901b3074ec76cc71da9ecc420218`. Exact delta: +4 claims, +4 sources, 107 claims / 37 sources (24 original-byte, 6 official-index, 7 first-party-record). All preceding 103 claims, all 33 source rows (including their dates), the four prior manifest inputs, trade coverage and non-Products coverage compare field-for-field to the base. The release evidence cut-off advances to the checked 2026-12-02 capture; this is not a recheck of older observations.
- The [canonical path inventory](i-m-canonical-evidence-path-inventory.md) keeps 18 classes and assigns all eight AccessGUDID sources once to the same public identity class. The existing software representative still runs; all four equipment records have separate direct checks. The scoped evidence download keeps its existing metadata-only keys, containing each selected canonical finding, not structured model, catalogue, raw record or receipt fields.

```sh
npm run ingest:integrated && npm run validate && npm test && npm run build
python -B -m unittest discover -s lanes/d-i-accessgudid-equipment -v
npx playwright test tests/accessgudid-equipment-canonical.spec.ts tests/canonical-evidence-path-inventory.spec.ts tests/udi-labeler-screen.spec.ts
```

The browser tests cover 320px, truly offline after release load, keyboard open and Back focus, exact fields and hashes, negative jurisdiction and link scopes, and real CSV/JSON downloads. The validator tests omitted/null/fake REF, leading-zero drift, model swap, wrong source/date/hash, role and country tampering. Next: independent source and build replay; do not repin the existing reviewed Pages artifact for this unqueued build.
