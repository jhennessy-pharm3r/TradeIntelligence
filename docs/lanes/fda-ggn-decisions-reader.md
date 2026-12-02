# D/I: selected historical U.S. FDA GGN decisions in Products

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7334036210) · branch `dot/fda-ggn-decisions-reader` · base `ed75caef22a14671dda7d8937e9d49bd591454b0` (landed [#102](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/102)).

Products & materials → **View U.S. FDA GGN decisions**, or open `#/products?country=US`. The existing evidence-country route and search are preserved. Literal matching on selected FDA fields narrows the reader. Non-U.S. jurisdictions, selected canonical records, other views and downloads do not expose these records.

Three exact historical observations: K010324 and K010350 (2001-04-09) and K120014 (2013-03-14). Show literal applicant and device names, dated FDA outcome (SESE), submission type, and classification code. One publisher, one decision per key: each foldout shows the original reviewed FDA bulk archive/member/record/date/hash and separately the exact FDA HTML URL and fingerprint. The two formats are not independent publishers or additional findings. Historical audit fingerprints describe the reviewed dates, not future bytes at the moving archive link.

The existing canonical decision adapter and library remain unchanged: their claim contract points to one immutable source record. Adding a new canonical source for each HTML page or reusing the other archive's source identity would either inflate source coverage or discard provenance. This supporting view shows both factual attestations without a canonical change. No product or method content beyond FDA identity labels; no REF/DI/catalogue match, current status/market/authorization, relationship/ownership, physical site/FEI or import/shipment inference. No source documents packaged. External links are optional.

## Local verification

- Source receipt `7856bb168bd69f16dcb8fbef065f49717182d18eb2a2748d7f716bb166cd016f`, scoped projection `f55d4b1659e8029e2de552ccdfb76623f6685525a817236021dd6d32328e8380`. Two original sets reproduced the receipt byte-for-byte, five Python checks per set.
- Integrated canonical replay unchanged `d12e977a850735201d11d27d7dafcea330d8b923f3fb9bfe5d5d922cd04fba35` (107 findings / 37 sources / 24 original-byte receipts); 125 JavaScript tests and five exact F inputs/eight F tests. Four-asset production manifest `90c4101da1dbace6152e038b4e7d85f1b88414c7f44ce1866500dbbf895930c7`.
- All 118 production Chromium tests pass. Scoped production behavior: desktop and 320px, literal dated search, exact keyed audit metadata, keyboard activation, Back/Forward, offline after local load and no outbound attempt. Wrong jurisdiction, canonical record, partner and download negative controls. No workflow, pins, upstream, queue or live change; no new human acceptance result.
