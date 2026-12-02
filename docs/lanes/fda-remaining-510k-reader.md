# D/I: complete the fixed K-number archive cohort in Products

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7334267311) · `dot/fda-510k-archive-supporting-reader` · base `a1f89209a80a64484c5c8b9e729514a245dd8dc4`.

**Products & materials → View U.S. FDA decision evidence**, or `#/products?country=US`. This extends the existing [#104 path](fda-ggn-decisions-reader.md). The same scope switch also reveals the [separate De Novo reader](fda-den180017-reader.md) when its own literal filter matches; it never adds to the 510(k) list. Search is case-insensitive and literal across selected FDA fields, including key, date and classification code. Each exact K number is counted once; the same existing URL country/query semantics preserve Back and Forward.

| Scope | Verified records in the supporting reader | Original evidence shown |
| --- | ---: | --- |
| #102 / #104 GGN | 3 | One shared exact archive and per-key locators; separately captured FDA detail page and SHA-256 for each key. Same FDA publisher and same three decisions, not independent corroborating issuers. |
| [#107 additional K records](d-i-fda-other-510k.md) | 23 (14 Traditional and 9 Special) | Exact same archive and per-key logical record; **no individually checked FDA pages for this cohort**. No guessed or per-row direct page links. |

The shared archive foldout appears once per nonempty view, with original vintage and SHA-256. Raw bytes are not packaged or fetched by normal navigation. Historical FDA type and dated SESE outcome do not establish current authorization, operations, ownership, relationships or shipment; no composition, methods, DI/REF, catalogue, product or site crosswalk. A K-number match to another lane does not attach that lane's evidence. For example, K260214 gains an archive metadata row here, not another named-analyzer review or a canonical finding.

The pinned legacy list has 35 candidates: 8 existing canonical JPA decisions, these 26 separate supporting decisions, and one De Novo key outside this scope. This is not a global company total or claim that all 34 have direct FDA HTML evidence. The canonical library, metrics and exports do not count supporting rows, and known UK/France and other Products contexts are unchanged. No stage/live, pin, workflow or upstream change.

## Local verification

- #107 exact source receipt SHA-256 `dfd2a9479e59d85bc81f2f83e17aa98cd9c1cd54329b91a0031b703250b32567`; minimal 23-row runtime allowlist `6895ebe1a5d35015043fb4a38294599b20e5798f743d81c5105b01ffd5a82366`. Both exact source sets replayed; four Python checks each. #104 projection bytes unchanged.
- 126 JavaScript tests including archive linkage, counts, exact date/key/code filtering and duplicate or foreign-key negatives. Canonical replay unchanged `d12e977a850735201d11d27d7dafcea330d8b923f3fb9bfe5d5d922cd04fba35` (107 findings / 37 sources / 24 original-byte receipts); five F pins and eight F tests. Exact four-asset local manifest `46003b088fe817141d38ce08e7b1dc94d3b0996d6bb7673d5de33bef0b104a48`.
- All 119 production Chromium tests pass. They verify the shared archive versus original GGN audit, archive-only no-link scope, 1440 and 320 px keyboard and browser history, literal searches and empty cases, mismatched jurisdiction, De Novo and separate canonical/cross-lane/download negatives. Offline after initial local asset load, no outbound requests. This is local build QA, not deployed verification or a participant comprehension test.
