# QStat K251404 source comparison: verified public demo

Verified 2026-12-09 UTC.

[Product 360](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/products?q=K251404&country=US) and [Regulatory Exposure](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/regulation?q=K251404&country=US) show sources for one U.S. decision, not two clearances. The FDA reviewer reports 99% (242 of 245 compared samples); the applicant summary reports 92% without a matching published denominator. The reader does not resolve or average the two figures. Individual study groups, including the separate TEG comparison, are not added together.

The decision and source counts do not identify a current site, exact UDI, current authorization outside the dated decision, or a shipment. The comparison describes evidence, not clinical advice. [Exact source audit](j-us-qstat-fda-review-cohorts-2026-12-08.md).

- [Reviewed PR #605](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/605), exact source 51e24bff3f77ea401062aef812dbd82cec54484f; [main Quality](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48204985119).
- [Staged build](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48206307529), request bc464fc5c55832ee07434e6604ba631edce6d8a9; artifact 16238641247 SHA-256 e8dd6f746bac6831dad3d8a3c74b8522e3e760909e88a72e1ad30d4ee1fa6637. Staged Atlas archive 16238136824 SHA-256 ae89aa3147d12a0c3c5ae1f510b67d826b93406077c7c45cf7259371a3fa5498 verified four rendered scopes.
- [Public Pages and hosted Atlas](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48206859321), request 83232a09f17359919f7d786bacf28f3da837319c; actual HTTPS root and six assets match manifest 1c3d1bcf5bc95f2734ab6fefe536227e47cee38cf2526bcfb2c50ac21b6c9181.
- Independent desktop and mobile checks passed in stage and live for the exact source records and exclusions. Live Atlas artifact 16239291471, SHA-256 6a1e49a24067d5f287385aa5b94923cd4d9b7b039aaa8cb066aee4dd33fe382e, confirmed four rendered views without unexpected requests.

Canonical data, maps and exports remain unchanged. Public demo only.
