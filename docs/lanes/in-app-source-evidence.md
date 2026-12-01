# In-app catalogue source reader

Branch `dot/in-app-source-evidence` stacks on [reviewed #17 at 6fe8231](https://github.com/jhennessy-pharm3r/TradeIntelligence/tree/6fe8231e879da9db64c9489a38df1cdc59e14feb). It projects only already-admitted catalogue facts from pinned [D/E #3](https://github.com/jhennessy-pharm3r/TradeIntelligence/tree/d9c5c0a7f253b86583f000b513bd9edea1b79fe9/lanes/d-e). No new original source download, partner role, trade, composition, market availability, or regulatory observation was added.

## What is readable without leaving the app

- Every admitted catalogue finding opens an in-app reader from a passport, source register, or finding deep link. It displays the exact REF, normalized catalogue designation, PDF page locator, catalogue file edition, language, publication region, jurisdiction status, publisher and retrieval date.
- Each reader identifies what the entry does and does not support. It can show the recorded file fingerprint, and lists only the other admitted records from the exact same PDF. The existing same-REF links lead to separate edition or partner evidence without conflating them.
- In-app link names include REF and edition context. Out-of-filter file navigation is explicit and browser Back returns to the previous record and filters.
- No original PDF, page image, or unreviewed text is embedded. The optional original link is for audit. The reader uses only the locally served application bundle and release data; no outbound fetch is required.

## Release, replay and QA

Catalogue metadata includes a normalized source designation and strictly ascending 1-based PDF page numbers mapped from the pinned product artifact. The validator rejects mismatched designation, page/locator drift, or unsupported document bodies. The schema is 0.6. The existing source pin and receipt still reconcile: 13 selected catalogue observations (five distinct references, three editions), and 22 findings from 11 source records overall. Release `integrated-2026-12-01-5fcb35863ea0`, SHA-256 `c226fcd6bec4b2737e55c12091ae5e835b6b1e2fdd81392d32396d15886911db`; verified byte-for-byte after pinned replay.

Local coverage checks: 15 unit tests, 14 desktop/mobile Chromium tests and production build. The browser regression blocks all outbound requests and uses the catalogue passport to read REF 58833 in Brazil and alternate English editions, inspect the source locator and fingerprint, and drill to another REF in the same file and back. It asserts no outbound request was attempted. Next: independent exact-head review and CI before any separately gated deployment. No deployment or merge in this lane.
