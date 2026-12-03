# C08 proof of concept: defer the online-only renderer

**Local experiment; not releasable and not the public app.** Base `f0d83be44af2b3876655b9ec5ec2faf758cf99bf`. Bundled Leaflet remains synchronous and maintains offline availability. Start the existing same-origin MapLibre module only when a mounted Atlas instance actually requests a detailed online view. Retain the report/table and an accessible loading status during import. Missing bundle returns to Leaflet rather than hiding evidence; no change to provider or URL policy. Only UI module splitting and local fixtures are included.

Initial HTML/JS baseline and prototype same gzip server, headless Chromium 158, 4× CPU, 80ms, 10/5 Mbps, 4 fresh contexts per build/route/width in alternating blocks. Nearest-rank p75 in ms, illustrative local evidence, not field data.

| Route and metric | 320 baseline → split | 1440 baseline → split |
|---|---:|---:|
| Offline Overview LCP | 1616 → 1244 | 1636 → 1216 |
| Evidence LCP (no Atlas) | 1588 → 1208 | 1636 → 1236 |
| Online Atlas fixture LCP | 1584 → 1276 | 1864 → 1420 |
| Online Atlas fixture vector geometry ready | 2589 → 2713 | 2628 → 2647 |

Encoded initial JavaScript 1,077,058 → 779,739 bytes (27.6% lower on the tested no-vector-load routes); online map downloads the deferred 296 kB JS and 10 kB CSS. Online latency is real MapLibre fixture rendering, not actual provider latency. Candidate passes local online geometry, fixture/fallback, 320/1440 layout, Leaflet lifecycle and a blocked deferred-chunk fallback retaining both France evidence rows. The browser attempts the same chunk URL more than once under forced failure (module loading/preload); no automatic provider calls were made in that failure test.

**Release gate stayed closed.** Typecheck and Vite compilation produce exactly the old HTML/data group, main JS/CSS, plus one named OnlineAtlasMap JS/CSS pair; existing manifest generator correctly rejects the 11-file inventory. No allowlist, policy, integrity or release workflows were changed. A future independently reviewed implementation must explicitly declare and hash the exact two additional entrypoint chunks while retaining the existing prohibited-path/bytes and prior legacy profile tests across all packagers and verifier code; must prove full published URL replay before promotion. Several older tests deliberately require the 9-file profile, so prototype success is not combined Quality. No user action or setting change requested at this point.

The [exact exploratory receipt](../audits/deferred-online-atlas-lab-2026-12-03.json) stores the four samples per width/build and route. The [non-applied renderer prototype](../audits/deferred-online-atlas-prototype.tsx.txt) is an experiment only. To reproduce the prototype, use it as `src/atlas/AtlasRenderer.tsx` in a disposable checkout at the stated baseline, not main. Generate the existing data projections, type-check, and run Vite compilation in the two disposable directories; do not stage or publish the prototype. Serve each dist on a gzip-enabled loopback port and run `node scripts/measure-atlas-renderer.mjs http://127.0.0.1:4195/ http://127.0.0.1:4196/ 4`. The CLI is a reproduction of the same capture protocol, not the bytes used to record the initial exploratory samples. It allows only explicit loopback targets and serves online fixture replies from memory.

The same protocol CLI ran 24 fresh test cases against local fixtures as an additional smoke check; it makes no provider requests. A 200 ms cold or online map readiness promise is not supported. The offline switch also holds if chosen during the initial deferred request.
