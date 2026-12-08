# Comparing Canadian importer categories across the 2022 code change

Canada introduced the revised Harmonized System and its corresponding Customs Tariff on **January 1, 2022**. This affects code comparisons in the Canadian Importers Database. These references explain why older and newer categories can be related. They do not classify a Stago item or turn a company listing into a shipment.

## Six-digit reagent categories: related but not equivalent

In ISED's France group (which includes Monaco and the French Antilles), the Stago Canada record uses **382200** in 2021 and **382219** in 2023 and 2024. These are exact source records, not a merged series:

| ISED data year | Filed six-digit code | Original locator |
| --- | --- | --- |
| 2021 | 382200 | [By-origin report](https://open.canada.ca/data/en/dataset/144f24d9-b00a-429c-b074-c076a991a44e/resource/55fd1dcd-e1ca-4bfe-8e9c-82f9ed70450e), logical row 50080 |
| 2022 | Unavailable | The [by-origin original](https://open.canada.ca/data/en/dataset/2e7c5a58-986f-402c-9dec-a45e0dadf8dd/resource/b8476770-79f4-49ee-84a9-fd8119842ae9) returned an empty body. The other 2022 report views do not fill this gap. |
| 2023 | 382219 | [By-origin report](https://open.canada.ca/data/en/dataset/873cfcb0-1c9b-4a48-a366-076697069bb9/resource/4a3f109f-299f-469f-affa-10391c856b54), HS6_country row 50503 |
| 2024 | 382219 | [By-origin report](https://open.canada.ca/data/en/dataset/e5eae1d4-687c-4db2-9273-a8d2d711144c/resource/cf89f5a6-07af-4a2a-a089-74022b3267cb), first worksheet row 54281 |

The [WCO explanation, PDF p.11](https://www.wcoomd.org/-/media/wco/public/global/pdf/topics/nomenclature/instruments-and-tools/hs-nomenclature-2022/table-i_en.pdf?la=en#page=11) explains why these categories are related but not interchangeable. Canada also publishes an [eight-digit Finance concordance](https://www.cbsa-asfc.gc.ca/trade-commerce/tariff-tarif/2022/concordance/conc-8-finance-2022.xlsx), which has a different level of detail from the WCO's six-digit comparison. Keep the exact filed code in searches and exports; do not silently treat either code as the other.

## Ten-digit instrument example: a specific statistical correspondence

The ISED national ten-digit files list **9027800090** in 2020 (logical row 216059) and 2021 (logical row 271036). Use the [full Canadian 2022 statistical concordance](https://www.cbsa-asfc.gc.ca/trade-commerce/tariff-tarif/2022/concordance/conc-10-stats-2022.xlsx) to check the code change at the Canadian ten-digit level. An older listing does not establish activity under a later code. Do not substitute a concordance code into the filed ISED rows.

- [CBSA effective-date notice](https://www.cbsa-asfc.gc.ca/publications/cn-ad/cn21-19-eng.html), paragraph 1.
- [Archived Canadian 2022 tariff index](https://www.cbsa-asfc.gc.ca/trade-commerce/tariff-tarif/2022/menu-eng.html), T2022 full concordances. Both selected workbooks were downloaded twice and matched. Finance workbook was 63,030 bytes, SHA-256 062440a46717a164aa090bf36c31a48f09dcf02fd6bf9a865c0a94e411ead5ae; Statistics Canada workbook 69,876 bytes, SHA-256 603892b51de702318b85d9ee5b1c1f34d34f0a27bdddfe7f567a7a3a30300cb8.
- [2020–2024 ISED source audit](../../lanes/g-ca-major-importer-evidence/README.md). Canadian importer records contain information licensed under the Open Government Licence – Canada. The concordances are links for reference only. No Canadian or WCO concordance table, descriptions or code mappings have been copied into the app or repository. The linked agency's [reuse terms](https://cbsa-asfc.gc.ca/help-aide/in-ai-eng.html) are separate from ISED's open licence.

This context is not a binding tariff determination, a product identity, an inferred shipment, or an addition to either report's count.
