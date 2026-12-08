# Japanese Quantra cartridge notifications: public demo release

Verified December 8, 2026 UTC. [Product 360](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/products?q=Quantra&country=JP) and [Regulatory Exposure](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/regulation?q=13B1X00161000026&country=JP) show the PMDA-hosted QStat notification 13B1X00161000026 and separate QPlus notification 13B1X00161000025. The companion analyzer ID is a separate citation, the document date is a revision, and the older QPlus recall lot stays separate. No approvals, shipments, installations or canonical count changes are inferred.

- [PR #563](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/563); exact source `894bfb31d392f171c1a62635ba7ca5d34f5866c6`; [successful main Quality](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48099274803).
- [Stage](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48101323632), request `f55ba47c5b6e32057980e8ea2c7eef8f0da71c05`, ZIP 16186063749, SHA-256 `4fbc5919e120092ca3dc1dafd2504768dde2cc135c668585b85e303c4e508c61`.
- [Successful Pages and actual live Atlas](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48105158300), request `2f9c81ad8517f2aface9e0e8f26b00b299d11943`; manifest SHA-256 `49fd97f8861cfa73bd066055b9d030ca80bac82dc84c988c5970251c1d0ed1c4`. Served HTTPS root and six assets matched the staged bytes.
- Independent Chromium checks at 320 and 1440 px exercised both exact notice identifiers, country scope, keyboard source links and physical-lot separation without unexpected requests. Verified live map artifact 16187253405, SHA-256 `a9178c5c99f2a26b1125994399ff49e37f5e4ad8bb730a0f34487f14c9f86cc8` with four vector views and no unexpected requests.

Public demo only; final client release is separate.
