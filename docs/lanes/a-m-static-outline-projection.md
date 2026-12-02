# A/M: remove unrendered geographic bytes from the static browser bundle

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7341765774) · `dot/static-bundle-minimal-projection` · baseline main `919d06e17e305ede2c870935d0c1ed6d42b70737`.

The [filed-address country navigator](cim-filed-address-country-navigator.md) needs only the four reviewed country outlines. It previously embedded the 17,168-byte [public Natural Earth review projection](cim-public-country-boundary-receipt.md) as raw GeoJSON and made paths in the browser. Ship only its identical four display-path objects instead. The generator reuses the existing projector, checks the reviewed GeoJSON SHA-256 `55f7f5963bf7f929597d8ad05dbfdd3f708b05556047cdc72c2504d4f5af5baf` and exact country keys, and emits 7,111 bytes (formatted JSON, SHA-256 `f2ca537aa8c61185d1d4bbb23e69e99b591d815b9baba09d302c1a0cb6ecd035`). Every main path and the France-only French Guiana inset match the preexisting renderer byte for byte, including each closed ring. The public source, receipt, coordinates in the reviewed source file, original evidence scope, attribution, text, inputs, filters and UI are unchanged. Geographic coordinates and the raw GeoJSON parser no longer ship in the browser for this navigator. SVG path coordinates are drawing coordinates only.

| Exact normal production build | Baseline bytes | Projection bytes | Difference |
| --- | ---: | ---: | ---: |
| Single minified JavaScript asset | 588,633 | 576,947 | −11,686 (1.99%) |
| Same JS after `gzip -cn` | 201,110 | 195,444 | −5,666 (2.82%) |
| CSS | 17,594 | 17,594 | unchanged |
| Canonical release JSON | 129,297 | 129,297 | byte-identical |
| HTML | 473 | 473 | same size; references new JS hash |

Manifest SHA-256 `43e36ea12e5718dddce0cf82c92184acef760a2aa43fd0bde43424266793dd13` → `f2991dc53495519b757c22b769d711c8ee758a6675e99e6a881294ba108d7d86`. Both list exactly four assets (HTML, one JS, one CSS, release JSON). Canonical release `integrated-2026-12-02-1c67106a88e6` SHA-256 `ac39e06fb10e47ce14a5e444659dcc628f0b8eaf7f5fbfc928a5ae39bda4a644` is unchanged. Gzip is a reproducible compression comparison, not a claim about served traffic. The build size warning remains; no arbitrary code split, new asset, or runtime request. A read-only Rollup module measurement reproduced the baseline JS hash and identified the used HTS compressed reference and several smaller existing evidence adapters; neither the HTS reader nor those other sources were changed here.

Reproduce offline with:

```sh
node scripts/build-filed-address-outlines.mjs --check
node --test tests/filed-address-country-runtime.test.mjs tests/public-country-boundary.test.mjs
npm run validate && npm run build
gzip -cn dist/assets/index-*.js | wc -c
npx playwright test tests/filed-address-country-runtime.spec.ts
```

Production desktop and 320px checks compare all rendered path strings after going offline, drill to the exact FDA record with keyboard and native Back, and verify no additional requests or raw geometry leakage. The baseline navigator, FEI history and executive entry paths remain covered. No stage, deployment, verifier, workflow, permissions, STATUS, new source or export changes.
