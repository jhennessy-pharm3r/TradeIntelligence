# C08 — Market interaction and verified document reuse

This increment updates the existing [Market Records workspace](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/market?view=records). It does not alter the selected FDA industry codes, any source datum or evidence tier, source counts, archive or export grain, or the release allowlist. The same 82,875 grouped intersections and 291,602 weighted FDA archive line observations are used; these are not unique shipments, Stago product links, or company transactions.

- Summarize unfiltered data once. A sole selected shard already checked against its index period can reuse its original rows when the period is the only filter. Source row order and weighted totals are unchanged.
- Skip searches for tables that are not displayed and reuse the memoized table result during pagination. Local text search stays table-only; the global filters still direct counts, charts, exports and the market map.
- Retain the index only after the same build-pinned digest and schema checks. A failed index check shows no count and drops the cached promise. Retry uses the same pinned URL and bypasses the local HTTP cache. Returning via Back to market reuses its verified in-document index; a full reload still verifies fresh bytes. Shards retain their existing checks.

## Controlled local measurements

Baseline build: f47e78daacadd5b588a92202424892e4f5f44132. Use identical production build steps and start each build with `python -m http.server PORT --bind 127.0.0.1 --directory DIST`. Run `CHROMIUM_PATH=/path/to/chromium node scripts/measure-market-performance.mjs http://127.0.0.1:PORT/ 10` sequentially on the same host. For each build, ten fresh desktop browser contexts (1440×900), Chromium 158.0.8127.0, Node 24.22.3, offline atlas, 4× CPU slowdown, 80 ms latency and 10/5 Mbps down/up. A cold overview sample captures the latest LCP entry observed at the end of the initial render; it is not field Web Vitals. Warm timings pool applying the IN origin filter and clearing it, until the expected records-view KPI is painted. Local server responses were uncompressed; the JS column is a package gzip estimate, not bytes transferred or timing on Pages.

| Metric | Baseline | Exact candidate | Budget |
|---|---:|---:|---:|
| Estimated compressed JS | 1,070,395 bytes | 1,070,429 bytes | ≤350 kB |
| Cold observed LCP p75 (10 navigations each) | 4,248 ms | 4,184 ms | ≤2,500 ms |
| Warm filter p50 (20 interactions each) | 362.0 ms | 104.8 ms | — |
| Warm filter p95 (20 interactions each) | 661.4 ms | 263.2 ms | ≤200 ms |

The final retry-enabled candidate shows a warm filtering improvement, not a size or meaningful startup improvement. It still misses the desktop warm p95 target; full viewport sweep, settled online map timings, memory profiling and coordinated release-manifest-aware route splitting remain separate. Small pooled laboratory samples should not be represented as a measured production-speed gain.

Verification: compare source grains in the market model test; production browser cases exercise the real reviewed-upstream data, the separate NDC registry, invalid index retry, no-results local filtering with unchanged global KPIs, and verified reuse on native Back. The exact local build manifest SHA-256 is `38b17186b3a87b182ef3eab4b185ab9d73a124dca25fe50728489c084dd7b23d`. The preceding build without explicit local HTTP-cache bypass measured 218.5 ms warm p95 under the same lab method, illustrating run-to-run variation. No network/source expansion or deployment in this PR.
