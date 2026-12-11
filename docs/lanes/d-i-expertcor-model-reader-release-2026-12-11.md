# ExpertCor Routine model and catalogue references: verified public demo release

[PR #730](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/730) compares the U.S. NLM device record and version/model against the exact North American catalogue reference. The NLM catalogue field stays blank as filed, no device identifier is assigned to the separate global reference, and the labeler role is not treated as a manufacturing or importing role.

- Runtime `f31efec727355294270d1f32b2b57c2a7b16aadd`; [exact main Quality](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48734253178).
- [Stage Pages](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48735750295), control `e401c537c5cc5b3febbeced7e45546f075315cd0`, manifest `40ec8623677772a22942b6cb4eb20040b2bc193b11c2559c67c8e5acbaa564f7`; six exact runtime assets and four real map views.
- [Public Pages and browser Atlas](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48736671343), control `483cda31b83be9d4578e821e496d62b7f76cbf4b`; fresh HTTPS marker, root and six assets matched.
- Independent checks passed 402 browser tests. All 164 feature screenshots matched stage to live, plus six unchanged offline Atlas views. The 122 findings and downloads are unchanged.
