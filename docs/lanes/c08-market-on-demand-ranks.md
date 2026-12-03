# C08 — avoid unused Market ranking work

Counts, maps, ranks, scope, row order and CSV use the same digest-checked facts. Summaries aggregate each dimension as before but sort a rank once, only when a visible chart or directory asks. Records and Sources no longer sort six lists just to show counts. The company and product directories keep their existing count order and literal tiebreaker; the week series stays chronological. No backend, data, asset allowlist, scope or authorization changes.

Paired local Chromium 158 production previews at 1440×900, 4× CPU, 80 ms round-trip, 10/5 Mbps and offline Atlas. Latest interleaved A/B blocks, 15 contexts per build, one India filter and reset each. Percentiles use nearest rank throughout:

| Measurement | Exact baseline | On-demand ranks |
|---|---:|---:|
| Open India to rendered count, median / p75 | 213 / 239 ms | 200 / 220 ms |
| Reset to rendered count, median / p75 | 83 / 94 ms | 84 / 91 ms |
| Both actions pooled p95 | 419.5 ms | 230.2 ms |
| Initial Market Records count p75 (local uncompressed HTTP) | 10.89 s | 10.85 s |
| Initial JS, gzip | 1,075,956 bytes | 1,075,995 bytes |

Small sample and variable tails: an earlier interleaved comparison put pooled p95 at 218→180 ms while nearest-rank pooled p50 rose 85→99 ms. This is evidence of avoiding unnecessary work and a modest benefit when applying an origin filter, not a field performance or startup claim; the 200 ms p95 target is not verified. An origin-index prototype was not included: its second comparison did not improve p95. A separate lossless row dictionary experiment reduced raw Market shards 5.70→3.32 MB, but gzip only 993,480→960,816 bytes (3.3%); actual Pages negotiates gzip, so no schema change for that pilot.

Regression: three unit cases (counts, tie/order, memo reuse and empty results) plus production Market/Registry Chromium (cross-filter, export, cache recovery and separate NDC context). Keep #318 provenance and recovery protections.
