# Free Protein S lot comparison: verified public demo release

Verified December 8, 2026 UTC. [Product 360](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/products?q=Free%20Protein%20S) and [Regulatory Exposure](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/regulation?q=Free%20Protein%20S) show four exact FDA lot and device-identifier matches in the broader Dutch and Swiss copies. The two copies are one manufacturer notice. The UK stays index-only; no UK lot is assigned. FDA's aggregate is not a per-lot or per-country quantity. No canonical events, exports, product counts or trade routes change.

- [PR #565](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/565); source `243032657fd37db8ddba487df3b042ddb5e98a6a`; [exact main Quality](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48106291571) passed on retry.
- [Stage](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48111463617), request `2662c4540b8c8482c72e1803e77d169fd21043e1`, ZIP 16190082903, SHA-256 `3c05f439bc1cbeabc99e33caefb92fed655a894d8d6026b4b22f4bd051ae5858`.
- [Successful Pages and live Atlas](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48112160825), request `0dc06e0a138a981eabac41df0e5ddcc94a128a4c`, manifest SHA-256 `48192ffd31938ab54f1b05de00c48154760179e73b1f97c2d92df0bdb6a5f66e`. Served HTTPS root and all six assets matched stage.
- Independent Chromium checks at 320 and 1440 px verified the four matches, dropdown country isolation, keyboard source disclosure and the UK index hold. Verified live Atlas artifact 16189269273 SHA-256 `a66b28927282f380ccad1a90a6d836e1b9356c01803477ee671ef9fbfb9276fc`, with four rendered vector views and no unexpected requests.

Public demo, not the final client release.
