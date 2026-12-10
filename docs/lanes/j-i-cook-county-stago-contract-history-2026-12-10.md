# Cook County Health: historical Diagnostica Stago contracts

Source-only audit, December 10, 2026 UTC. Two contracts, one seller. This is separate from the later Cook County Health [Quantra procurement and payment](j-i-cook-county-quantra-payment-2026-12-09.md), which has a different contract number and payee.

## H18-25-043: prior contract and payment evidence

- The 2023 request form records a May 25, 2018 board approval, a $1,758,084.28 ceiling, and a June 1, 2018–May 31, 2023 term. This is retrospective official documentation; the original 2018 board action and executed contract were not verified.
- The FY2021 mid-year budget report names Diagnostica Stago in two entries under the exact same contract number. One reports $882,927.40 and identifies GBPA 77000033209. The other reports $870,156.88 and describes a reagent-rental agreement for four coagulation analyzers. These are reported line amounts with different start dates, not two contracts, amounts paid, or a replacement for the separate approval ceiling. The report does not name models or confirm installation.
- The exact invoice-register response contains 222 rows, 166 distinct invoice identifiers and 27 distinct purchase orders, all for the same vendor and contract. The register labels 143 rows Stroger Hospital, 75 Provident Hospital, and four Cermak Health Services. These are invoice-accounting labels, not installation or shipping destinations.
- 81 distinct checks are corroborated by check number, vendor ID/name, date, amount and invoice membership. On 70 checks, the reported invoice set matches exactly; the other 11 include 22 additional invoice memberships outside the exact-contract extract. Check totals repeat across invoice rows and shared checks cannot be attributed in full to this contract. This audit therefore does not publish a contract-spend total. The matched checks are dated October 25, 2018 to March 14, 2023.

## H23-25-117: board action, not a payment finding

Request 19 names Diagnostica Stago, Inc., a $900,000 ceiling and a June 1, 2023–May 31, 2026 requested term. It names Stroger and Provident hospitals in the service and supplies scope. The September 29, 2023 minutes record the procurement motion carrying and name request 19 among those pending compliance review at that meeting. The later compliance report repeats the contract, seller and fiscal impact; its aggregate statement does not identify a responsive letter for item 19. The exact invoice-register query returned zero records, which is not proof of no payments. A signed contract, item-specific compliance clearance, current status, models, delivery and installation remain unverified. No trade or ownership relationship is inferred.

## Original-source register

| Publisher record | Locator | Bytes / SHA-256 |
|---|---|---|
| [Cook County FY2021 Mid-Year Budget Review](https://www.cookcountyil.gov/sites/g/files/ywwepo161/files/service/mid-year-review.pdf#page=95) | PDF p. 95, two Diagnostica Stago rows | 1,809,870 / `7b8eb3b45ba698fb1d90883b302d01b7ac9517eb9e2f689367dd4deb2b4d6b9e` |
| [Cook County Health September 14, 2023 finance packet](https://cookcountyhealth.org/wp-content/uploads/Item-IVA-Contracts-and-Procurement-Items-09-14-23.pdf#page=22) | PDF/printed p. 22, request 19 | 1,877,299 / `62fea46900bbe1d5ad379657791ee5342085f95005be53895258f0d0bafef9be` |
| [Cook County Health September 29, 2023 board agenda](https://cookcountyhealth.org/wp-content/uploads/09-29-23-Board-Notice-and-Agenda.pdf#page=9) | PDF p. 9, item IV(E), request 19 | 293,292 / `c3b495e2baa58a9f5b9bc2d48c1f1822c56203ef1f187be6c7f11799c3c68796` |
| [Cook County Health September 29, 2023 board minutes](https://cookcountyhealth.org/wp-content/uploads/09-29-23-Board-Scan-Minutes.pdf#page=2) | PDF/printed p. 2, motion IV(E) and request 19 pending compliance | 6,239,554 / `7d2d547f0341b653d0b7c6f614fd419e5b6a5c74f4674552134dfc9e389b24da` |
| [Cook County Health February 15, 2024 finance minutes and compliance attachment](https://cookcountyhealth.org/wp-content/uploads/02-15-24-Finance-Scan-Minutes-1.pdf#page=120) | PDF p. 120, printed attachment p. 73, request 19 | 6,699,025 / `6ff0df7c4a4a315ff2b7473f5a16888a660712f386d9c0835f991fc697656c7f` |
| [Cook County Invoice Register, exact H18-25-043](https://datacatalog.cookcountyil.gov/resource/exta-e29u.json?contract_number=H18-25-043) | All 222 rows of the returned exact response | 153,774 / `346a4295a4c123f6e699597f72b9aef39a30b029db757e0438e3ed94627a138f` |
| [Cook County Invoice Register, exact H23-25-117](https://datacatalog.cookcountyil.gov/resource/exta-e29u.json?contract_number=H23-25-117) | Successful response, no rows | 3 / `37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570` |
| [Cook County Check Register, single example: check 1842970](https://datacatalog.cookcountyil.gov/resource/4h27-5s9x.json?check_number=1842970) | For the full 81-check capture query this endpoint by all distinct checks of the exact H18-25-043 invoice result, ordered by check_number and vendor_number. Pin is for the complete 81-check response, not this single example. | 15,713 / `4fe0c3baf20573a4a36d4f0bca12e6a2f48e95ad835e132f11e16222347dc245` |

Only catalogued facts, source links and the replay program are retained here. No PDFs, images, signatures, vendor financial line-item dump, canonical findings, exports or runtime changes are published. Any source-byte change requires requalification. To replay, separately save the pinned response files under the names in [the checker](../../scripts/verify-cook-county-stago-history.py) and run the checker against that directory.
