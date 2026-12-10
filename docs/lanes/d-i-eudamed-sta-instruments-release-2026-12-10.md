# STA instrument identity comparison — verified public demo release

[PR #648](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/648) compares 19 distinct EU identifiers in two basic-identifier groups. Six U.S. matches were verified on exact primary ID and model; recorded names and variant wording remain separate. The other 13 date-scoped exact lookups returned no record, not a market, authorization or compatibility determination.

- Runtime `409154a19d370f1e1817436f7193a11f67c472c6` and [exact main Quality](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48494019004).
- [Stage Pages](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48496858156), control `776a129dbd89509397aeaa9f083e6ac624f2bd01`, manifest `16c22e996e4411bb3f2adf06f8d46e4bd1c34e8acd55c129276cef7582e4ecc5`; both artifact ZIPs verified, including six runtime assets and four real vector map checks.
- [Public Pages and browser Atlas](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48498015631), control `2274c381e04ec28d8620561423a68765e340f144`. Exact HTTPS root, marker and six served assets matched.
- Independent browser checks at 320px and 1440px verified two EU groups (5 and 14 devices), six exact original U.S. source links, 13 scoped no-record notices, one EU source link, and four negative controls. Export bytes and all 122 published findings are unchanged.
