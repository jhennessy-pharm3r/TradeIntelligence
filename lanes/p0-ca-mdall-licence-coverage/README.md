# Canada licence-to-device coverage across the filed-company cohort

The follow-up replays the same December 8 original Health Canada MDALL responses pinned in [the initial receipt](../p0-ca-mdall-licence-cohort/receipt.json), against all 106 captured parent licences. Each of the five independently repeated device queries returns 304,314 unfiltered agency rows; the exact known parent IDs select the same 530 licence–device pairs in every body. Do not add five copies of the same observations.

| Filed company | Parent licences | Exact licence–device pairs | Issued/active parent with no child end shown | Issued/active parent with child end shown |
| --- | ---: | ---: | ---: | ---: |
| Diagnostica Stago SAS | 40 | 388 | 200 | 175 |
| Tcoag Ireland Limited | 64 | 140 | 7 | 1 |
| BioCytex | 2 | 2 | 0 | 0 |

All 106 parent licence IDs had at least one matching device row in each of the five captured responses. The 530 pairs represent 443 distinct regulator-internal device IDs; 68 IDs occur under multiple licence numbers, accounting for 87 of the pairs beyond one per ID. The repeated IDs have the same filed name in these exact source arrays; that does not establish transfer, contemporary authorization, commercial SKU, or current availability. Some 176 device rows already have a child end date despite an issued/active parent. Keep the company, licence, device-pair and product grains separate; do not count 443 or 530 as distinct commercial products. The 10 individually reviewed device pairs are included in these totals, not added to them. No wider scope, exports, maps or trade records change.

Health Canada — Medical Devices Active Licence Listing. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). Reuse is limited to normalized evidence and aggregate counts; no raw rows, unrelated contents or issuer contact information are redistributed.

```sh
lane=lanes/p0-ca-mdall-licence-coverage
python -B "$lane/coverage.py" lanes/p0-ca-mdall-licence-cohort/receipt.json ORIGINALS --check "$lane/coverage.json"
```
