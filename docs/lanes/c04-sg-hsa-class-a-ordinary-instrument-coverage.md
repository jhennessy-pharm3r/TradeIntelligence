# C04 — Singapore HSA Class A ordinary instrument coverage check

**Source-only gap audit; no records admitted.** Health Sciences Authority (HSA), Singapore, publishes [Class A Medical Devices](https://data.gov.sg/datasets/d_55a59f68de9275077a642024f13f7c3b/view) separately from the Class B/C/D Singapore Medical Device Register. HSA describes these Class A records as dealer self-declarations, not HSA-verified registrations or approvals. The published coverage period is **March 2004–April 2026**, the publisher update is **June 8, 2026**, and the observation date is **December 4, 2026 UTC**. The dated [publisher search API](https://guide.data.gov.sg/developer-guide/dataset-apis/search-and-filter-within-dataset) reported **1,127,580 notification rows** in the unfiltered total; the whole CSV was not acquired or independently enumerated.

| Target check | Completed selectors | Matching rows returned |
| --- | ---: | ---: |
| Exact reported product-owner names | 5 | 0 |
| Search terms in reported product-owner name | 3 | 0 |
| Search term in dealer name | 1 | 0 |
| Exact labels already scoped to ordinary instruments | 10 | 0 |
| Search phrases in the device-name field | 5 | 0 |
| **Total** | **24** | **0** |

Every target response reported a total of zero and returned no rows; none were excluded, held at row level, or admitted. Five controls passed and are not target findings: the API denominator above; exact equality of an unrelated reported owner name and dealer licence (**9** reported, **1** sampled); two separate case variants of an unrelated owner-name field search (**18** reported, **1** sampled each); and exact equality across an unrelated label, owner name and dealer licence (**2** reported and returned, with **2** distinct notification identifiers). These controls are comparisons of query behavior, not additional device counts, exhaustive alias tests or proof of a duplicate-free publisher dataset.

The product-owner field is a reported name without a typed owner company ID. The dealer licence number is a separate role field, not a substitute owner ID, and the target searches identified no dealer licence number. **No exact company-ID cohort was established.** Alternate names, indirect dealer paths, unqueried device labels, other classes and other vintages remain unassessed. The result is not evidence of absence in Singapore or a conclusion about legal identity, affiliations, commercial availability, approval, current status, use, partners or trade.

Only the redacted aggregates are recorded here. The offline audit checks the dated bounded-query receipts, not reconstruction of full response bytes, future source contents or replay of the entire CSV. No source rows, private data, third-party names or identifiers, technical fields, runtime data or exports are added.

**Attribution:** Contains aggregates derived from *Class A Medical Devices*, Health Sciences Authority (Singapore), via data.gov.sg, under the [Singapore Open Data Licence v1.0](https://data.gov.sg/open-data-licence). The licence does not grant third-party, personal-data or trade mark rights.
