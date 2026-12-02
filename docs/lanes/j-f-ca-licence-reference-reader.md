# J/F: Canadian licence record reference in Regulatory Exposure

Uses only the [reviewed source receipt](j-f-ca-licence-record-scope.md), reviewed head `d2bd67c22c49e8fb415c132c8e59009833646b57`, unchanged receipt SHA-256 `b66ed75c1ec75f9fa2be275dfb86b69d6a45455e31c6793390ab89ca702ed3fe`. Source-only squash `d8233fcd7dd5a3218686b27c266c57b595dcbb56` is the exact main used for this port. No source additions, retrieval or legal interpretation added.

Regulatory Exposure opens a short Canadian guidance entry; **Read the Canadian licence record reference** opens `#/regulation?country=CA`. Exact authority/topic queries such as MDALL or MDEL can still reach it; unrelated entity or product queries, other jurisdictions, individual findings and pages cannot. Keyboard entry, Back-to-opener and Forward-to-heading use native hash history. The standalone original links are optional audits.

The two explicit record grains and active/archived listing distinction are side-by-side with project-written scope limits. Justice Laws consolidation cutoff, document-level latest amendment, law page modification, the separate Health Canada page facts and capture are retained; the legal effective and individual record validity intervals are unknown. Four bounded source anchors and hashes and two reuse links are included. No source text, third-party records, actual licence/status, individual product data, permissions, compliance, procedural inputs or runnable rules are included. Canonical sources/findings/exports remain unchanged.

```sh
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/ca-licence-reference.test.mjs
npm run validate && npm run build
npx playwright test tests/ca-licence-reference.spec.ts --workers=1
```

Local verification on that base: seven existing offline source tests (all six retained originals), four targeted model/route tests, release validation and production build, and six focused Chromium/Firefox cases at 320 and 1440 px. Build manifest SHA-256 `fe1aa6844ec16840de2b6e83c9081641f990646a47212739c26816dd9dffc2ef`; canonical JSON SHA-256 unchanged, and the legacy JSON export still has 110 records. These are browser viewport checks, not physical-device or manual assistive-technology acceptance.

[Issue #1 implementation claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7355258744). This is a later candidate, outside the first dashboard, Eurostat and verified geographic workspace Pages artifacts. Do not use the current app/demo as proof this new reader is deployed.
