# Publisher labels for Canadian importer categories, 2012–2024

This source-only audit compares the [Stago Canada named category rows](../g-ca-major-importer-evidence/README.md) and the [older reports](../g-ca-major-importer-history/README.md) to the accompanying annual Innovation, Science and Economic Development Canada code descriptions. It uses the same year, exact code and exact number of digits. It does not infer an HS classification for any Stago device, ingredient, product, dosage, shipment or route.

- The 26 official dictionary files (six-digit and ten-digit, 13 years) were retrieved twice and matched exactly. All 26 parsed.
- Of 101 distinct year × code × width combinations observed in the reviewed named company lists, 98 have an exact publisher description. The label for 9027800090 is absent in the 2020 and 2021 ten-digit files and the label for 382219 is absent in the 2023 six-digit file. The original listed codes remain unchanged, and the analyst should see an unavailable label rather than a borrowed label.
- A by-origin named product list uses the same year's six-digit description for its own exact code. The all-category city and country reports have no HS fields and are excluded. A label is not a tariff amount, legal classification, product identity, or independent evidence about a source firm.

Read the [paired publisher file pins](pins.json) and [exact description row and worksheet locators](receipt.json). Replay with python -B lanes/g-ca-major-importer-descriptions/replay-descriptions.py ORIGINAL_DESCRIPTION_FILES after both category source receipts are present. No application change or new published finding is part of this audit.

Source: Innovation, Science and Economic Development Canada, Canadian Importers Database. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
