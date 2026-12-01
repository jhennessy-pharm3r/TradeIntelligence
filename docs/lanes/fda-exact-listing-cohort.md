# D: Exact FDA establishment listing records, selected equipment

One previously verified [#36 FDA facility-address record](c-fda-identity-receipt.md) anchors this scope. Exact FEI **2245451**, registration key **12815**, and address type **F** in the original weekly Registration file. No upstream names, status flags, roles, or product metadata acted as evidence. This complements #36’s facility-only proof; the other eight FEIs and the broader pinned ImportDemo 288 FDA registration/listing records / 386 product-index registration rows were not reconciled here. The upstream counts use separate grains and are not denominators for this cohort.

## Original FDA downloads and joins

Downloaded each official original ZIP twice on 2026-12-01. Each pair matched byte-for-byte by SHA-256. The unzoned member packaging dates were 2026-11-30, not individual listing or effective dates. See the [FDA file layout](https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/establishment-registration-and-medical-device-listing-files-download) and [receipt with publisher URLs, hashes, packaging timestamps, sizes, member CRCs and per-record locators](../../lanes/d-fda-listings/receipt.json).

| FDA archive | Logical data records | How used |
| --- | ---: | --- |
| Registration.zip | 45,129 | Exact FEI + REG_KEY + address type F and logical record 71, matching #36's original digest; no other address or contact field ingested |
| registration_listing.zip | 339,783 | REG_KEY to distinct registration-listing IDs and FILE IDs |
| Listing_PCD.zip | 331,020 | Exact FILE ID to FDA product code; preserves distinct codes per FILE ID |
| Listing_Proprietary_Name.zip | 739,644 | Exact FILE ID to proprietary-name rows; preserve literal source key; compare digits after removing only the export's literal `.0` suffix, never numeric coercion |

Logical record locators shown in app include the header. The delimited source reader uses standard CSV quoting; the count is logical records, not physical line breaks. No other file members, raw archive bytes, form contents, premarket-submission fields, personal contacts, regulatory roles, status/validity fields, investor/facility assertions, material attributes, or unselected code/name rows are included.

## Reconciliation and publication

- **117** exact distinct registration-listing IDs and FILE IDs for this REG_KEY. All 117 had matches in the code file: **129** distinct `FILE ID + product-code` rows, and **7** multi-code listings; **0** unresolved code joins in this snapshot.
- **14** listings show any JPA code. **12** individually verified ordinary-equipment records with sole code JPA are admitted. **105** are not admitted: **103** other-code-only and **2** with JPA outside the reviewed ordinary-equipment cohort (one multi-code). No duplicate listing keys, selected code pairs or selected proprietary-name IDs. None of the 12 reviewed listing keys lack a name row. The other names were not admitted or represented as disproved.
- **23** exact proprietary-name records, representing **15** distinct name strings across those 12 listing IDs. Preserve only the as-filed text, exact source record keys, code, and traceable locators. Repeated names are not resolved to a product, variant, catalogue REF, UDI or 510(k). A listing and classification code establish neither approval nor registration/availability status, manufacturing activity/site, or trade.
- In-app route `#/organization?country=US&record=fda-facility-2245451`: Organization → FDA facility address records → FEI 2245451 → selected equipment. All review fields and source receipts are local; FDA archive links are optional. The panel is U.S. FDA evidence, separate from the company release/metric totals. No changed release JSON, Pages pins, or workflow triggers/settings. No full documents, figures, or copied narrative, just factual public FDA listing IDs, names and code fields.

## Replay and tests

```sh
mkdir -p /tmp/fda-weekly
for stem in Registration registration_listing Listing_PCD Listing_Proprietary_Name; do
  curl -fL "https://www.accessdata.fda.gov/premarket/ftparea/$stem.zip" -o "/tmp/fda-weekly/$stem.zip"
done
python -B lanes/d-fda-listings/replay.py --archives /tmp/fda-weekly
python -B -m unittest discover -s lanes/d-fda-listings -v
npm run validate && npm test && npm run build
npx playwright test tests/fda-listing-evidence.spec.ts
```

The FDA weekly endpoints move. Use the exact captured vintages for replay after refresh; a changed SHA fails closed rather than silently rebuilding. The standalone reader does not call FDA at runtime. Exact original archive outputs remain outside the repository. To broaden the scope, independently review and replay the other positive FEI registration keys before publishing, and keep identity and listing source grains separate.
