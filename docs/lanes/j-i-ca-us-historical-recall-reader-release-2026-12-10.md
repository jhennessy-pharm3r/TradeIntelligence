# Historical Canadian and U.S. recall comparisons — verified public demo release

[PR #675](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/675) displays the exact dated notice comparisons qualified by #674. RA-68488 and RA-71861 contain 14 unique reference-and-lot matches to three FDA product records. RA-72725 is product-only because the Canadian notice does not enumerate lots. The 00594 item within FDA event 81678 is excluded from the 00600 match. No recall activities, clinical procedures, current compatibility, shipment quantity, route or payment are inferred.

- Runtime `e37b57495d3f1d3552651cba77d7f0c3b6730658`; [exact main Quality](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48599251425).
- [Stage Pages](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48601550806), control `2a0e05c1200ff88b461996f6388d8d3847f0f297`, manifest `e2ced58a11e5d02a1c043aed1f7b618a4034424de0cba9ce2543fcdb74931363`; six exact runtime assets and four real map views.
- [Public Pages and browser Atlas](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48603343487), control `460370627b4de75adfbdf44902cc80a747cf792e`; fresh HTTPS marker, root and six assets matched.
- Independent desktop and mobile checks matched the three notices, 14 catalogue-and-lot pairs, single product-only context, duplicate-system row handling and six exclusions. Thirty-six stage and live screenshots matched exactly. All 122 findings and public export bytes are unchanged.
