# C04 — HemoSonics FDA filing references and reported role

This source-only batch covers the **three exact FDA listing relationships** under the already reviewed HemoSonics FDA establishment anchor FEI 3014240198. The [reviewed FDA identity receipt](../../lanes/c-fda-identity/registration-identity-receipt.json) separates FEI, registration key and the FDA's filed address type; the original Registration logical record is **19780**. These addresses and other establishment details are not repeated here. The prior [ordinary-equipment review](d-ordinary-equipment-cohort.md) did not assess these three QFR listings in its JPA scope.

Replayed the five [FDA source ZIPs](https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/establishment-registration-and-medical-device-listing-files-download) already retained for the [original listing comparison](d05-fda-original-tuple-parity.md). They share a member packaging day of **November 30, 2026** (unzoned); this is not a filing, role, operational event or FDA decision date. On each exact registration-key × listing-ID join the original `listing_estabtypes` member reports type **5**, which the FDA's layout defines as “Manufacture Medical Device.” It is the role stated in this listing archive, not independently verified production, manufacture at a particular physical site, corporate ownership, trade, an importer or current regulatory status.

| Existing directory row | Application as filed | Filing/role logical records (including header) | Separately reviewed historical decision |
|---|---|---|---|
| registration-index-0335 | K213917 | 213729 / 284744 | 510(k), 2022-11-29; prior archive logical row 69790 |
| registration-index-0336 | K201513 | 213731 / 284746 | 510(k), 2020-08-21; prior archive logical row 64929 |
| registration-index-0337 | DEN180017 | 213730 / 284745 | De Novo, 2019-03-12; prior exact FDA decision page |

**Three exact filing references, two previously reviewed 510(k) decisions and one previously reviewed De Novo decision. Zero new standalone instrument identities.** The match is the exact as-filed premarket key and QFR code, not an inferred product link based on brand. No new decision documents were downloaded: exact date/code and decision locators came from the [existing 510(k) receipt](../../lanes/d-i-fda-other-510k/receipt.json) and [existing De Novo receipt](../../lanes/d-i-fda-den180017/receipt.json). The [earlier AccessGUDID receipts](d-i-accessgudid-hemosonics-equipment.md) distinguish an analyzer label from a same-brand desktop-viewer label; no exact version-level crosswalk to these filings is demonstrated. The three-row filed scope is not a company portfolio, a product count, or a finding of no other records, instruments, registrations, authorizations or shipments. No printed product labels, technical specifications, materials, contacts or raw archive contents are republished.

FDA is the source of the attributed administrative facts; [FDA website reuse and third-party boundaries](https://www.fda.gov/about-fda/about-website/website-policies) apply. Only this derived audit is added; no app, canonical, exports, trade/partner ledger, release, or external-source writes.

## Offline replay

The [receipt](../../lanes/c04-hemosonics-fda-listing-application-role/receipt.json) pins five outer ZIP digests from the previous verified vintage and six existing Git input digests. Both locally retained exact archive sets replay to the same derived receipt. Use the pinned local originals, not the moving weekly endpoints. A changed source, scope, key, published code or role requires review.

```sh
lane=lanes/c04-hemosonics-fda-listing-application-role
python -B "$lane/replay.py" "$ORIGINALS" --check "$lane/receipt.json"
HEMOSONICS_FDA_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```
