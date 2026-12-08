# P0 — Canada licence cohorts for three exact filed companies

Health Canada’s [Medical Devices Active Licence Listing](https://open.canada.ca/data/en/dataset/c801a084-210b-4cd2-8513-26a00b66eb6f) reports these records under three exact MDALL company IDs. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). Capture date December 8, 2026 UTC; each included parent row reports the source’s December 7 refresh.

| Company as filed (MDALL ID) | Distinct parent licences | Issued/Active (I) | Discontinued at Renewal (O) | Cancelled (C) |
| --- | ---: | ---: | ---: | ---: |
| Diagnostica Stago SAS (103099) | 40 | 30 | 10 | 0 |
| Tcoag Ireland Limited (131868) | 64 | 3 | 46 | 15 |
| BioCytex (138033) | 2 | 0 | 2 | 0 |

The 106 parent licence numbers do not repeat across the three captured responses. Counts describe the three exact company IDs and the regulator’s codes at that refresh, not 106 products, a complete Canadian group inventory, or commercial availability. The company lookup is not an operating-site or ownership record.

## Five exact licence controls

| Company | Licence | As-filed name | First licence date | Status in Dec 7 refresh | Recorded end date |
| --- | ---: | --- | --- | --- | --- |
| Tcoag Ireland Limited | 13243 | PLATELIN REAGENTS | 1999-10-19 | I | Not supplied |
| Tcoag Ireland Limited | 63757 | BIOPOOL RISTOCETIN COFACTOR ASSAY | 2004-02-11 | I | Not supplied |
| Tcoag Ireland Limited | 68819 | KC4 DELTA COAGULATION ANALYZER | 2005-07-11 | I | Not supplied |
| BioCytex | 92654 | CY-QUANT VASP/P2Y12 | 2014-01-22 | O | 2015-11-03 |
| BioCytex | 93112 | PLT VASP/P2Y12 | 2014-04-08 | O | 2015-11-03 |

These first licence dates are not company acquisition dates. No claim is made about commercial model/REF equivalence, contemporary equivalents, compositions, jurisdictional applicability, trade or shipments. A system or family counts once at licence grain and may contain several devices. Do not join the BioCytex records to current catalogue references or merge KC4 Delta with a same-name filing in another country. Existing Canadian equipment evidence at device × parent licence grain is unchanged. No public app data, totals, scope, site or export changes.

## Ten exact children, not ten licences or commercial products

Every documented device-by-licence request returned 304,314 rows, including off-target licences. The five response hashes differ across queries. For each request, both original bodies were byte-identical, and all five responses agreed on the same ten exact licence × device tuples after local filtering; rows outside the five known parent IDs were dropped. The receipt retains each target's zero-based locator in that parent's request, not the first returned row.

- **13243:** PLATELIN (device 165256) has a recorded 2010-11-01 device end date even though the parent licence is listed Issued/Active. The TRINICLOT APTT S and APTT HS REAGENT child rows have no end date supplied.
- **63757:** One as-filed BIOPOOL RISTOCETIN COFACTOR ASSAY child (428973).
- **68819:** One filed KC4 DELTA instrument (214096), with separate starter kit, cuvettes/balls and Combitips children on the same parent. These are filed names, not inferred material or model equivalences.
- **92654 / 93112:** One respective device child each (597760 and 794716); both child records separately show 2015-11-03 as their end date.

## Verification

[Official API guide](https://health-products.canada.ca/api/documentation/mdall-documentation-en.html) defines the status codes and exact company, company-licence and licence-number selectors. The [receipt](../../lanes/p0-ca-mdall-licence-cohort/receipt.json) lists 16 public request URLs with original byte lengths and SHA-256 fingerprints. Both acquisitions matched byte-for-byte for all 16 requests. The five exact licence object responses matched their source array rows; the table is not a second population. The module checks the exact company, rejects duplicate licence numbers and contradictory status/end-date combos, and retains no source addresses or raw responses. The device children remain a separate grain from the 106 parent licences.

```sh
lane=lanes/p0-ca-mdall-licence-cohort
python -B "$lane/replay.py" /path/to/two-original-response-sets --check "$lane/receipt.json"
python -B -m unittest discover -s "$lane" -v
```

For an exact replay, save each recorded URL’s two original responses as `<requestPins key>.1.json` and `<requestPins key>.2.json` outside the repository. Each device response is approximately 44 MB; only review the documented exact, bounded requests. If the database has refreshed, verify new results separately; do not silently substitute new bytes for this capture.
