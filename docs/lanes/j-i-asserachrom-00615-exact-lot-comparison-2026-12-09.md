# Asserachrom HPIA REF 00615 / lot 271288 in three regulator records

The exact manufacturer code and lot match [FDA Z-1084-2026](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRes/res.cfm?id=217753), [Health Canada RA-81397](https://recalls-rappels.canada.ca/en/alert-recall/asserachromr-hpia), and the [Danish Medicines Agency case 2025121247](https://laegemiddelstyrelsen.dk/da/udstyr/sikkerhedsmeddelelser/2025/12/diagnostica-stago-tilbagetraekker-asserachrom-hpia-lot-271288/). The FDA document and the [regulator-hosted Stago letter RC-25-0052, p. 1](https://laegemiddelstyrelsen.dk/da/nyheder/senest-opdaterede-indhold/~/media/3DCB85C93E0C458FAA5CB437505093D4.ashx#page=1) print identical full UDI fields; FDA/Denmark base device identifier: 03607450006155. Canada does not print the UDI. There is one lot, not three lots.

The Danish regulator posted its notice December 8, 2025; the manufacturer letter is dated December 5. Health Canada records December 15, 2025 as recall date, published December 23. The FDA gives firm initiation December 15 and FDA posting January 14, 2026. FDA lists 438 units in commerce across a total of 14 U.S. states and 12 non-U.S. countries. This is one FDA aggregate and neither same-lot record supplies a market-specific quantity. No shipment, route, current recall status, full distribution, or local importer role is inferred. The FDA event 98163 is already in the approved recall cohort; this comparison does not add a canonical event or product record. The separate UK index names Asserachrom and a dated letter but does not print the lot and is not shown as an exact fourth source.

| Pinned local original | Bytes | SHA-256 |
|---|---:|---|
| fda-asserachrom.html | 41352 | `3a5bd076e62a812d831f4e3ff35c072580e40259f58cf5507fabf3d13b7e2e12` |
| ca-asserachrom.html | 31707 | `8a4d9a78ee827c31732448e81ce872e4d764f9c4708eb26d41401d05465cc1f1` |
| dk-asserachrom.html | 136639 | `84bae72dfa743b524edab0e9e368b331ea79348d5f7a501c2ac0658e7c5ba8cd` |
| dk-asserachrom.pdf | 237524 | `09c9637e5b3713da6a2aa46442d05c2d5db9ef1c4fee9e881b3f404a4d67ebda` |

Only original-app pointers, dates, identifiers, roles, and source-reported aggregate facts are republished. Raw originals and their wording stay outside the runtime.

Reproduce with `python scripts/verify-asserachrom-recall-lot.py /path/to/originals` (Poppler required). A byte mismatch requires requalification.
