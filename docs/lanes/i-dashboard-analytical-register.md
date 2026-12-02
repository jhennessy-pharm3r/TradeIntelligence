# I / Dashboard: analytical table foundation and Evidence Library

[Scope claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7350892803). This lane adds a reusable native React/TypeScript table using the project's existing runtime. The in-repo implementation avoids duplicating registries, installing equivalent engines, adding a remote runtime dependency, or changing the approved release. At today's bounded size, stable client-side filtering and pagination are sufficient; revisit a pinned open-source engine or windowing if profiling growing cohorts justifies it.

## Evidence and counting

| View | Eligible input at default scope | Grain |
| --- | ---: | --- |
| Published findings | 110 | One canonical claim, not a distinct product, entity or confirmed partner |
| Published source records | 40 (27 original-byte checks) | One canonical source linked to one or more qualifying findings; claim links reconcile to 110 |
| Held role leads | 6, no confirmed external partner | One lead in the separately reviewed fixed cohort; no promotion or market-absence claim |

Page-level search and evidence jurisdiction first select eligible canonical findings. The source register projects the distinct sources supporting those same findings and counts their linked findings in that page scope. The separate held cohort cannot accept canonical geography or evidence search; it explains that incompatibility rather than showing zero. Each displayed record can be inspected in-app. The source register opens a qualifying original finding with publisher, exact locator and provenance; this is not a new source download.

## Interaction and integration

`src/analytics/AnalyticalTable.tsx`: use `id` (URL-namespace slug), `title`, `rows`, `columns`, optional `facets`, `scope`, optional `empty`. Rows carry a stable `id`, typed `cells` (`string | number | boolean | null`), and optional in-app `detail` (href/label/openerKey). The primary label column remains shown. Table search, exact faceted filters, stable source/alphanumeric sort with unknown last, paging and column selection are independent of dashboard-wide controls; implement a shared cross-panel cohort explicitly when another dashboard consumes table options. Desktop uses a semantic table with sticky header; narrow layouts show labeled row cards and a native sorting selector.

`EvidenceLibraryRegister({release,route,visible})` and `CanonicalFindingRegister({release,route,visible})` accept the current page's exact canonical filtered claims. Integrate in the dashboard table slot only on non-record routes. Existing `q/country/record` grammar remains authoritative; shareable `at-<id>-*` values carry table state, `at-view/at-lead` select evidence registers and separate held detail. Native Back/Forward replays state. For an explicit canonical Close link, optionally use `carryAnalysisParams(href, currentHash)` in the host; existing in-app finding focus uses the stable opener marker.

CSV and JSON are separate **table exports** over the complete same filtered selection (not the page) in its sort order and with the visible columns. Export includes the dataset, grain, cohort, release, appropriate filter metadata, scope limit, stable ID and sanitized in-app locator. Unknown cells remain null in JSON and blank in CSV. CSV protects against spreadsheet formulas and quotes every field. Raw global/table search strings are deliberately omitted, including from exported locators; filter metadata records when search applied. Canonical legacy Evidence Library `Download CSV/JSON` continues untouched with its existing contract. No supporting rows enter it.

## QA

```sh
npm run validate && npm run build
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/analytical-table.test.mjs
```

The independent integration rehearsal mounts the exact register components in the app host and runs browser scenarios at 320px/1440px offline. No source read/download, canonical/data/manifest-policy, package/lockfile, workflow, or Pages changes. Production dashboard integration and public verification remain with the release coordinator.
