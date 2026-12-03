# C06/C08 — bundled Atlas resize and route lifecycle

This is a narrow follow-up to the map-first dedicated layout (#321). A public transition smoke of 19 routes at five widths passed 93/95; the other two reported a Leaflet exception. On the exact prior public runtime (15200de5), purpose-built Chromium checks reproduced the same `_leaflet_pos` error in four of four viewport resize → immediate route exit cases: Organization, Trade, Market Atlas and dedicated Atlas. The dedicated case was addressed by #321; the other three still failed against the exact #321 local production build.

The bundled renderer now uses its single container ResizeObserver throughout, including embedded Organization/Trade and Market Atlas. This replaces Leaflet's debounced window resize handler. The observer preserves the current geographic center and zoom while mounted; teardown removes the observe listener and disconnects before destroying the pane. MapLibre online behavior, map/data claims, offline scope, styles, routes and release configuration are unchanged.

Three browser regressions assert resize, unchanged center/zoom, navigation away before the former delayed callback, no asynchronous browser exceptions and Back. Exact isolated production Chromium: 3/3 new cases reproduced the error before the fix; after the fix all 20 targeted cases passed, including the dedicated selected marker and real renderer fixture/fallback paths. No hosted or live result is implied by local tests.

```sh
npm run validate && npm run build
npx playwright test tests/atlas-resize-navigation.spec.ts tests/atlas-map-first.spec.ts tests/geographic-workspace.spec.ts tests/atlas-online-vector.spec.ts tests/atlas-regional-detail.spec.ts tests/atlas-lemgo-local.spec.ts
```
