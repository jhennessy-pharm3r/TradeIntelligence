# Lossless Atlas startup geography — verified public demo release

[PR #690](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/690) replaces only the storage of unchanged Atlas reference geometry. Offline maps retained the same coordinate arrays, shape order, and evidence and routes. The detailed online map stays as a separate asset pair with the same provider. Relative to the immediately preceding verified public build, initial JavaScript is 329,300 bytes smaller raw, 62,883 bytes smaller with deterministic local gzip, and 45,656 bytes smaller with deterministic local Brotli. The size results are not measured network transfers or page latency.

- Runtime `3d44f01c4b8544e52ffa457c52da94c126c8d8ff`; [exact main Quality](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48655318484).
- [Stage Pages](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48657252983), control `7469a90938009dcd80003e96f0b85bff6f3cf078`, manifest `c2ca9dd5a49e7e9d25e3b6086c45491d94a208255e8aa85757b8bed8f8ca3ddb`; six exact runtime assets and four real map views.
- [Public Pages and browser Atlas](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48658372526), control `30979222417c880c69c46bc8eb18587fcb64ee31`; fresh HTTPS marker, root and six assets matched.
- Six map comparisons against the previous served build matched geometry and pixels at 320 and 1440 px; all seventy staged and served regression screenshots also matched. The 122 canonical findings and export bytes are unchanged.
