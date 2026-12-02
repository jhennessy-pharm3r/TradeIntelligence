# D/H/I — San Antonio purchase-order supporting reader

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7332923650) · branch `dot/uthealth-stago-po-supporting-reader` · base `52ad8ed3b8480478d77797e54f6db420bf37a2fe`.

In **Products & materials**, use **U.S. purchase-order evidence** or open `#/products?q=0001360170&country=US`. The local scope link uses the existing **Evidence jurisdiction** and preserves the search text. Match the exact PO number, printed item, buyer/vendor name, approval date or report month using case-insensitive literal search. A missed query is not a search of all orders; other topics, other jurisdictions and canonical finding details never show the supporting line.

## Bounded display

The [reviewed #89 receipt](d-h-i-uthealth-stago-po.md) supports exactly one line: the January 2024 report of **The University of Texas Health Science Center at San Antonio**, PO `0001360170`, line **1**, Approval Date **2024-01-11**, vendor **DIAGNOSTICA STAGO INC**, item **STA-R Max3 with Cap Piercing**, quantity **2 EA ordered**. Line 2 freight and line 3 discount stay excluded. The reader distinguishes quantity ordered from receipt or delivery. No prices, addresses, contacts, operating information, documents or broader bank of orders are shown. Neither the wording on the order nor the reported organizations are used to join, infer or endorse a commercial reference, UDI, related equipment, regulatory status, sales, site, movement/trade, agreement, current relationship or external trading partner.

The [runtime allowlist](../../lanes/d-h-i-uthealth-stago-po-reader/runtime.json) admits those order fields plus the single pinned January register URL, page, checked date and SHA-256. It does not import or ship the source receipt, annual financial report context, unrelated source pins or original bytes. The original report is an optional audit link at physical page 79; the app does not request it.

## Verification

Canonical release `integrated-2026-12-02-1126c277b2e0` is unchanged: 107 findings / 37 sources, public JSON SHA-256 `d12e977a850735201d11d27d7dafcea330d8b923f3fb9bfe5d5d922cd04fba35`. The PO is not added to the canonical list, source counts, Trading Partners, or downloads. Runtime allowlist SHA-256 `40da21d1205821baaede036f16a0a2c37bcda7f2bd7a4622af2acbedd0a1a899`; candidate local manifest SHA-256 `d5486fdc28cdee047caf8761679d56ae3617c82a4672dd4249061f88b255ce79`. This candidate is not queued or deployed.

```sh
npm run validate && npm test && npm run build
npx playwright test tests/uthealth-stago-po-reader.spec.ts
```

The unit check compares the exact allowed shape to #89 and excludes out-of-scope fields, false joins, canonical exports and stale paths. The production browser checks 320px, keyboard open, true offline Back, exact audit path, query/jurisdiction, local-only assets and negative bundle/routes. It records a screenshot of the scoped screen. Next: independent UI and bundle review. Existing release, workflow pin, Pages and upstream are untouched.
