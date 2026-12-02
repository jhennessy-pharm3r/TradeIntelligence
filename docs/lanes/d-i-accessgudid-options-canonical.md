# D/I: three exact AccessGUDID label identities in Products

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7334530319) · `dot/accessgudid-option-identities-canonical` · base `2f930c1b8a88533388222f15da2057f20a0069f5`.

The independently reviewed [#111 receipt](d-i-accessgudid-options.md) qualifies for the existing exact canonical Products reader: one U.S. AccessGUDID primary DI and one issuer source per identity. The byte-identical public-record-key lookup is a second selector of the same record, not a second source or finding. A new immutable **canonical data receipt** pin references its landed commit `d6b473a7df707305c2bc76778c5527e453aa23e4`; the build verifies the receipt SHA, both exact selector URLs, matching response bytes/digests and restricted allowlist. All previous inputs, claims, sources and relative array ordering, including the eight prior DI/key pairs, remain exact. The source-class inventory still has 18 classes. No new raw data or runtime data request.

Under **Products & materials → United States**, search for any exact DI or public record key. For example, `#/products?q=03607450589894&country=US&record=gudid-03607450589894`. Each record shows the literal name/model and separate device publication and public version dates. The three exact primary DIs are **03607450589894**, **03607450590104** and **03607450590272**. Each catalogue field is explicitly null and has no related key; no same-catalogue, other review, alternate-market or physical-site lookup is added. The literal option label is reported identity text, not a statement of actual configuration, compatibility, role, manufacture, operation, availability, approval, customs or shipment. Existing Evidence Library exports keep their fixed factual metadata allowlist, not model-to-REF columns.

## Reproduction

Candidate release `integrated-2026-12-02-1c67106a88e6` SHA-256 `ac39e06fb10e47ce14a5e444659dcc628f0b8eaf7f5fbfc928a5ae39bda4a644`: 110 canonical findings, 40 sources and 27 original-byte receipts (three exact source-backed identities beyond the frozen 107/37/24 release). Same schema 0.11. Eleven total distinct UDI identities, including seven equipment fields with explicit null catalogue; not a catalogue or global market total. Purposely no edit to shared app entry point, shared status, existing pins, workflows, both upstreams, stage or live.

    npm run ingest:integrated
    npm run validate && npm test && npm run build
    npx playwright test

Local checks: both exact #111 capture sets (six Python each), exact canonical release replay, 131 JavaScript, five existing F pins and eight F tests. All 124 production Chromium tests passed, including 1440 and 320px, literal brand and exact key/DI search, source proof, keyboard opening and exact Back focus, country separation and no outbound after local load. Byte-preservation tests verify all prior claim/source/input arrays after excluding only the three newly admitted identities and their one new receipt pin, and reject any model-as-REF or source drift. Local four-asset manifest `65ab436e1fe541486a635f15dca0e62cf9e91953b1e930b7e3b13a02a7ec6b60`. No stage/live or uncoached human acceptance result.
