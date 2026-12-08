# Quantra laboratory and study evidence: public demo release

Verified December 8, 2026 UTC. [Product 360](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/products?q=Quantra) shows three separate French laboratory method scopes, the dated Estonian hospital record and separately attributed accreditation scope, and the withdrawn Cambridge study (zero actual enrollment). The supporting rows do not change the portfolio, shipment, facility, export or network counts.

- Reviewed [PR #559](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/559); source `93299413f975a60e24145a6e3c5210c3427d853e`; [exact main Quality](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48087633749).
- [Stage](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48089230494), request `9fc744194bd1d377b5cccd7f30aab542762f8073`, ZIP artifact 16181285541, SHA-256 `ba483ce473d83795d7096f2fa873c19d4232f2bcc55125041f138ec72014e588`.
- [Successful deployment and live Atlas](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48089853561), request `efc2156b6ab339055300ccc83ab4498b27f1ce12`; build manifest SHA-256 `63e6bbc8a86bd26de77ddf4405aae72360854dcecab6c14bb62b27fdd9f4a54b`. Verified the served HTTPS root and all six assets against the staged ZIP.
- Independent Chromium checks at 320 and 1440 px exercised the country dropdown (France, Estonia, United Kingdom), exact source disclosures and keyboard focus, and confirmed no unexpected requests. Live Atlas artifact 16180722090, SHA-256 `f1a39b9a614c33203e19a0f6a01209ea2aa713ca0398ffff3487de85cf02f316`, witnessed 54, 4,420, 1,888 and 314 rendered vector features across the four map views. No unexpected requests.

This is a public demo update, not a final client-facing release.
