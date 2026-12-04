# P0 Tcoag English and Spanish 2024 catalogue editions

First-party catalogue link: https://www.tcoag.com/products/reagents/. Both PDFs are indexed as 32-page documents. English physical page index 17 ordering summary screenshot reviewed; direct original-byte downloads and Spanish screenshot not available from connector environment. No complete Spanish text inventory claim. All 181 indexed page-level witnesses (70 distinct scoped references; 51 witnessed in both languages) retained with exact edition, zero-based PDF page index, observation kind, and namespace. 2 distinct references have literal source candidates; 68 do not. No inferred equivalent product, current authorization, holder, manufacturer, or shipment.

The same AK Calibrant is shown as `5010004` in the product table (page index 12) and `T5010004` in the ordering summary (17), both language editions. Preserve both as a discrepancy, not a silently normalized SKU. `T6002` is a related-product mention only. Qualiris 01044/01045 are publisher-offered, not inferred Tcoag manufactured products. No raw catalogue PDF/text or private data stored.

- [Indexed seed](../audits/tcoag-catalogue-editions-seed-2026-12-04.json)
- [Pinned source reconciliation](../audits/tcoag-catalogue-editions-crosswalk-2026-12-04.json)
- Offline replay: `node scripts/reconcile-tcoag-catalogue-editions.mjs /path/to/pinned/ImportDemo` at ea81fd570c6f4cadd8531dc827f17dcda5f76f5b; exact source blob verification, literal matches both directions; preserve explicit UDI model versus catalogue field and listing token distinction. Connector-runtime actual-source and fixture checks passed.
- Native original-byte capture checks both official URLs, fingerprints, expected pages and bounded exact identifiers, discovers additional token candidates only. Rights, visual row-level verification and independent review remain outstanding; no runtime admission or release claim.

Related active work: #449 US/Canada Tcoag register boundary, #451 historical Vietnam, #450 original UDI crosswalk, #453 HemoSonics. Vietnam #451 first original-capture run 47349677214 failed with URLError, verified retained artifact 15848472506 ZIP SHA-256 d148b4c6ac6b6d28aa3f15fe7474719e6b5ccb4e36c41c0fc6a484fcc1ab58dc. Do not treat network failure as absence.

## Native original-byte verification

Run [47350492419](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47350492419) succeeded after installing Poppler. Independently downloaded [artifact 15850297761](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47350492419/artifacts/15850297761), verified ZIP SHA-256, CRC and inner JSON digest. [Compact receipt](../audits/tcoag-catalogue-original-receipt-2026-12-04.json): 118/118 English and 63/63 Spanish seeded page witnesses; all 70 investigated refs occur in both originals, identical 127 code/page pairs per edition (254 total; 73 additional page witnesses). H02000 held as possible prefix of H02000 PACK. Original page text is not table-row identity. Independent row-level visual, rights, and exact code review remain required. No runtime admission.
