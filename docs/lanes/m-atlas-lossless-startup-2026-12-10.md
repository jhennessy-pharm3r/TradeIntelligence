# Lossless Atlas startup geometry

This branch resumes the Dec 4 geometry pack on the current map implementation. The checked-in world and Natural Earth regional source JSON remain untouched. Packed paths decode to the exact same ordinate arrays, ordering, shapes and source labels. They are decoded once when needed; regional shapes are not decoded before their existing zoom threshold. Detailed online tiles, public provider policy, map controls, evidence keys, source and URL behavior remain unchanged. No geographic detail is removed. No new dependency, network origin, or runtime asset is introduced.

## Baseline and measured result

The comparison used verified public runtime `b57b706c7f6887b5f3a03354505670029aef95f6` (manifest `7e5e951f887a0bf1ab415177c60122e77382e6f2ba8c1ceb0b75d5ec1fa41939`) and the locally built pack rebased on the subsequent source-only audit. Sizes are bytes; the compression columns apply the same local gzip level 9 and Brotli quality 9 to both files. They are not observed network transfers or latency claims.

| Initial entry JavaScript | Before | After | Change |
|---|---:|---:|---:|
| Raw | 3,184,123 | 2,854,823 | −329,300 |
| gzip | 830,395 | 767,605 | −62,790 |
| Brotli | 726,063 | 680,224 | −45,839 |

The separately requested online-map JavaScript changes by +39 raw bytes. The canonical data hash, styles, six-file asset profile and source JSON are unchanged. This is a size improvement, not a measured improvement in page-load time.

## Verification

- Four codec and regeneration checks: byte-reproducible pack; object-level equality of both source geometries; one lazy decode; exact signed positions and malformed encoding rejection.
- 24 Chromium checks across the Atlas landing route, regional view, compact Overview, deferred assets and the online vector fixture and fallback.
- Six independent baseline-versus-candidate examples matched exactly for SVG geometry and rendered pixels: world outline, Germany regional detail and France mapped-address view, each at 320 and 1440 px. The France table still shows its two reviewed address observations.
- Hosted map validation and actual deployed-site verification are separate release gates; the local fixtures are not those gates.

Reproduce the geometry and lens checks with `node --test tests/atlas-packed-geometry.test.mjs`, `npm run build`, and `npx playwright test tests/atlas-deferred-bundle.spec.ts tests/atlas-regional-detail.spec.ts tests/atlas-online-vector.spec.ts tests/overview-compact-atlas.spec.ts tests/atlas-bare-entry.spec.ts`.
