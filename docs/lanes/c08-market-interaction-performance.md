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

## Cold-route assets and package inventory

This is a separate receipt using the same measurement script for both verified Pages packages:

- **Current Pages:** runtime `f1ae3b2f211d19d90fd9ac3d54493df2acf493e7`, manifest SHA-256 `08f3a197bd05773e15830978e62aa62b71d4e86fe87aaadf9705dcd6b4a9523f`.
- **Pre-split reference:** runtime `5c021f0b8912c261c48b5c423cabce7cebda646e`, manifest SHA-256 `e443cbda764a41ac79d81273f7f90729a5a4061d7282fd28673871f4475c4fb7`.

Serve each exact static package under `/TradeIntelligence/` on loopback, then run `CHROMIUM_PATH=/path/to/chromium node scripts/measure-market-performance.mjs http://127.0.0.1:PORT/TradeIntelligence/ 10` sequentially. Chromium 158.0.8127.0, Node 24.22.3, 1440×900, offline Atlas, HTTP cache disabled, 4× CPU slowdown, 80 ms latency, and 10/5 Mbps down/up. Ten fresh browser contexts per route per package. The requested set counts unique manifest-listed JS and CSS through the Overview heading and observed LCP or Market Records KPI, plus two animation frames. Data requests and later interactions are outside this byte count.

**Byte accounting.** The all-assets row sums raw lengths declared in the pinned manifest (excluding the manifest, which does not list itself); the script does not re-fetch all data files for the total. It reads JS and CSS, verifies each length and SHA-256, then gzips each verified asset individually with Node’s default `gzipSync` settings and sums those estimates. Repeated Node compression of the verified JS and CSS in both packages returned byte-identical gzip output. The same verified sizes are counted once per path in the browser-requested set. `gzipJsBytes` remains a legacy alias for **all packaged JS gzip estimate**, not cold-route JS. The local server is uncompressed; no row measures response transfer size, Pages compression or production bandwidth.

| Byte metric (raw / estimated gzip where shown) | Pre-split reference | Current Pages package |
|---|---:|---:|
| All manifest-declared files / raw bytes | 9 files / 15,757,025 B | 11 files / 15,750,924 B |
| All packaged JS | 3,833,001 / 1,087,118 B | 3,826,711 / 1,084,994 B |
| JS requested on either cold route (per navigation) | 3,833,001 / 1,087,118 B | 2,741,932 / 788,706 B |
| All packaged CSS | 162,263 / 28,825 B | 162,452 / 28,420 B |
| CSS requested on either cold route (per navigation) | 162,263 / 28,825 B | 92,534 / 18,366 B |

Each route had one consistent request set across its ten samples. In the current package neither route requested the deferred online Atlas JS or CSS. The six shipped data files are unchanged between the two pinned packages.

**Separate observed lab timings (not field Web Vitals):**

| Timing | Pre-split reference | Current Pages package |
|---|---:|---:|
| Cold Overview LCP p75 (10 samples) | 4,084 ms | 3,064 ms |
| Warm Market Records origin change/reset p95 (20 samples) | 169.3 ms | 212.3 ms |

These are small local samples of distinct release builds, not an isolated causal benchmark or a production-speed claim. They are not interchangeable with the historical timing receipt above.
