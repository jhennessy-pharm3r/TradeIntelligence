# EU comparison coverage — verified public demo release

[PR #650](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/650) reconciles the original December 9 EUDAMED extract against four existing Product 360 panels. The three exact manufacturer IDs have 294 source rows containing 286 distinct primary IDs. The panels show 50 rows, representing 42 distinct IDs; 244 rows are not displayed in these comparisons. No new device records, raw undisplayed rows, portfolio count, authorization or canonical export change.

- Runtime `ab16d159479afb7968b83d4eaa5853058f486ee0` and [exact main Quality](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48516258356).
- [Stage Pages](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48519462420), control `db119f2565c1c5edda9c1392b42f5bcc56605f6e`, manifest `462d98cb48433ddc96a410e89f7804ef0427da4621235f89c5df488872f8d3d6`; both artifact ZIPs verified, including six runtime assets and four real vector map checks.
- [Public Pages and browser Atlas](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48520366300), control `1e20f9467f4bf9c4c94c9a5ae5f2b411350ea8b7`. Exact HTTPS root, marker and six served assets matched.
- Independent browser checks at 320px and 1440px verified the dated coverage disclosure, four exact routes, heading focus, Back focus restoration, and five negative controls. Export bytes and all 122 published findings are unchanged.
