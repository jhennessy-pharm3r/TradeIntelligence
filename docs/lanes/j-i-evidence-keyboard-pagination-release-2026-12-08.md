# Evidence keyboard pagination: verified public demo release

Verified December 8, 2026 UTC. [Open Evidence](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/evidence). Moving to a new page and immediately opening a source with Enter now retains the selected page. Back returns focus to the exact source row without broadening filters or changing any evidence records, counts, or exports.

- [PR #576](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/576), exact source `21432d23f2ef616fb0f964659c5e24c7c763f1ba`; [main Quality](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48128778731).
- [Staging](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48130809567), request `4ef103e9494769143444a58abc0dca9dd5f51859`; stage ZIP 16197859425, SHA-256 `0598e0d9aaa81a54a13dc1ebc3e5971c5f336461a3df402c593d593cf0c617d5`.
- [Public Pages and live Atlas](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48131457161), request `1cbc3bf53bb86ebe2f2facd33d0863de5c57c31b`; served HTTPS root and all six assets matched manifest `6aea1de6c15cf15c0370051f47ea56ffd1dc8be532132bde7d1dd1f427726198`.
- Independent Chromium witnesses at 320 and 1440 px confirmed exact direct linking and exact source-row focus after two Back operations. Live Atlas artifact 16199289942, SHA-256 `4127edb57c2e1018d72f8e6edad63412ded1e9851540c5ca792fb9cb67adeab9`; four rendered map views, zero unexpected requests.

Next: [Brazil registry expansion #570](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/570), then [Spanish hospital contracts #574](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/574). Public demo verification is separate from final client approval.
