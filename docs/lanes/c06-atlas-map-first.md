# C06/U08 — dedicated Atlas map-first layout

Branch `dot/c06-atlas-map-first-20261203`, base `5d1fbc17cf4d67649a0bfd25916d8b8a967c9e61`. This changes only the dedicated company Atlas presentation (`at-atlas-view=workspace`), not the embedded dashboard Atlas or Market Explorer. The existing shared masthead, navigation, and page-heading typography remain in place. There is no data, URL contract, provider, attribution, privacy policy, release-request, or publication change.

The evidence layer and geography scope remain above the canvas. Viewport controls, separately scoped Atlas search, optional basemap controls, guide and privacy-safe permalink remain available below it. The published-evidence search and evidence-jurisdiction filter are not substitutes for Atlas geography and are labeled separately. The Atlas/viewport accessible names, heading focus on entry, original opener on exit, evidence-link Back behavior, map-disabled table, evidence tier/counts, and online-to-bundled fallback remain. The dedicated bundled map uses its existing container resize observation and synchronously preserves its geographic center, without Leaflet’s duplicate delayed window resize callback after route exit. A selected Lemgo test checks both center and marker position after desktop→mobile and reverse resizing, table visibility changes, landscape and reload. Before the resize correction, 1440→320 changed the map center from 52,9 to 53,4 and clipped the marker. The regression requires the marker to stay within five CSS pixels of the viewport center without changing country, selection or zoom.

## First-viewport measurement

Chromium at the direct route [Organization → Geographic workspace → France → Mapped business addresses](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/organization?at-atlas-view=workspace&geo=FR&at-atlas-layer=mapped-business-address), comparing exact local production builds at zero scroll. Measurements are CSS pixels rounded from the canvas viewport bounds; clip to the first 900px for visible height. These are layout measurements, not rendering latency or public deployment evidence.

| Basemap and viewport | Baseline map starts | Candidate map starts | Baseline visible at load | Candidate visible at load |
| --- | ---: | ---: | ---: | ---: |
| Bundled, 320 × 900 | 1,466 | 525 | 0 | 375 |
| Bundled, 1440 × 900 | 851 | 348 | 49 | 552 |
| OpenFreeMap, 320 × 900 | 1,505 | 593 | 0 | 307 |
| OpenFreeMap, 1440 × 900 | 891 | 389 | 9 | 511 |

Screenshots inspected at both sizes. The two real-vector comparisons used live OpenFreeMap HTTPS responses relayed unchanged into local Chromium previews. The candidate captured 822 visible vector features at 320px and 3,944 at 1440px, with no page errors, no horizontal overflow, and no unexpected request hosts. These screenshots did not establish all tiles settled. Fixture-based browser tests separately cover the online canvas and forced fallback. Served Pages, physical-device and manual assistive-technology verification remain separate gates. The canonical release payload is byte-identical and the initial JavaScript/CSS file count is unchanged. This is not a startup speed claim.

```sh
npm run validate
npm test
npm run build
npx playwright test tests/atlas-map-first.spec.ts tests/geographic-workspace.spec.ts tests/atlas-online-vector.spec.ts tests/atlas-regional-detail.spec.ts tests/atlas-lemgo-local.spec.ts tests/application-shell.spec.ts
```

For visual replay, open the direct route in the production preview at both viewports, with the saved basemap mode explicitly set before navigation. Use a fresh context, wait for the map region, capture the initial full viewport without focusing/scrolling, and record `.atlas-map.getBoundingClientRect()`. The new desktop/mobile regressions enforce useful initial canvas space, no horizontal overflow, layered map controls, jurisdiction and geography independence, Back, and unchanged embedded heading and filter hierarchy.
