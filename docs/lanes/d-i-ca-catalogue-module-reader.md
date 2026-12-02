# D/I: REF 87509 supporting catalogue bibliography

[Master tracker claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7341066533) · [#144 original replay and rights limits](d-i-ca-catalogue-module.md).

In **Products & materials**, search for exactly `87509` with **All in this release** as the evidence jurisdiction, or open `#/products?q=87509`. The card in **Explore catalogue references** sits under the two existing U.S.-hosted 2024 and North America 2025 records. It is visible only when both existing exact catalogue anchors are in scope. No new finding, source in canonical counts, export row, country, or route is added. It does not show under partial, other REF or name searches, a country filter, or a canonical finding detail.

The card reports the Canada-hosted English catalogue and exact page-8 REF/name. The printed edition date is not verified. The comparator reports 29 pages while the checked original has 55 physical pages; this discrepancy was not resolved. The optional offline audit shows the comparator key, file creation date, original date checked, location, byte length and fingerprint. The receipt link is optional; no original page, technical details, Canada market inference, product equivalence, approval, availability, or trade claim.

Run `npm run validate && npm test && npm run build`, then `npx playwright test tests/ca-catalogue-module-reader.spec.ts`. Coverage includes exact filter and frozen row guards, 1440/320 keyboard audit and Back, exact original record coexistence, country and other-REF negatives, no external browser requests, and unchanged export selection. No deployment or stage change.
