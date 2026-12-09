# Atlas and Regulatory exposure accessibility — verified public demo release

[PR #638](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/638) hides decorative Atlas label containers from assistive technology while keeping their labels visible and preserving interactive evidence tooltips. Two dark research actions in Regulatory exposure now have contrasting text. Data, evidence links, count and downloads are unchanged.

- Runtime `363d9a1157ae24d122c32127a9a990a3d8b0893a`; [exact main Quality](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48421892188) passed full Chromium and targeted Firefox.
- [Stage Pages](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48425439796), control `c0f14156440ca713c957193768aab2b6cfb0a600`, manifest `f630c63ccb63fc091c443375c5c321be6143a4064f12bf77f4238ac79c9cfe3c`; both artifact ZIPs verified, including six runtime assets and four real vector map checks.
- [Public Pages and clean browser Atlas](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48426291945), control `b02a532d9a4ec1e3d3a1da83eb082a6a5f0e312a`. The exact HTTPS root, marker and six served assets matched. Four real Atlas vector views were checked on the deployed site.
- Independently audited all six primary workspaces at 320px and 1440px against the staged and served runtime. The targeted automated rules did not raise confirmed violations at either width. Checks requiring manual judgment, assistive technology, real mobile hardware and client acceptance remain open.
- Generated JSON and CSV matched the prior served bytes at both widths, including all 122 published findings.
