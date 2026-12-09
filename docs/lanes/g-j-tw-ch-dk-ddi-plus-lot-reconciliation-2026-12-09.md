# STA-LIATEST D-DI Plus: exact Taiwan, Swiss, Danish, and Brazilian lot comparison

The [Swissmedic original](https://fsca.swissmedic.ch/mep/api/publications/Vk_20260130_20/documents/2#page=3) and [Danish Medicines Agency original](https://laegemiddelstyrelsen.dk/da/udstyr/sikkerhedsmeddelelser/2026/02/diagnostica-stago-informerer-om-sikker-og-korrekt-brug-af-sta-liatest-ddi-plus-ivdr-class-c/~/media/E2A709A30F7A4D18B88FDA6F9F3F5D0A.ashx#page=3) are separate regulator-hosted files, but both carry the January 30, 2026 manufacturer notice RC-25-0050. Appendix 1, PDF page 3 of each, has **nine identical** full UDI tuples for REF 00662 / DI 03607450006629. The sources are scope evidence, not independent checks of separate shipments.

The local [Taiwan FDA notice 50785](https://www.fda.gov.tw/tc/siteListContent.aspx?id=50785&sid=4275) lists two lots for this product, 272742 and 273230. They match both European appendix copies. The already published 600 affected units is a Taiwan-only combined figure for those two lots; neither European notice supplies its own quantity. The older Taiwan notice 49657 (271330 and 271410, 373 units) matches none of these nine. The [prior Taiwan source receipt](../../lanes/tw-ddi-plus-import-notices-20261208/receipt.json) documents both source snapshots and exact identifiers.

| Pinned source | Bytes | SHA-256 |
|---|---:|---|
| Swiss original | 428,840 | `3c0b1ed63dd96c2d1e647745c241785cdab4c4bed2c744f0a66cb20774b5f447` |
| Danish original | 413,137 | `47ea62ed77849abaf845bd0aa33d1f31b3b7a8500ec44d01955b06fb6912a62e` |

Only reference, date, location of original and identifier tuples are republished, not publisher images or letter text. Later production caveats in RC-25-0050 do not specify additional lot identifiers and are not converted to rows. No shipment observations, border routes, current authorization, lot-level counts, or customs importer roles are inferred, and no canonical total or export changes.

Reproduce the appendix comparison with `python scripts/verify-tw-europe-ddi-lots.py /path/to/originals` (Poppler required). Save the European original bodies as `ch-ddi.pdf` and `dk-ddi.pdf`. A byte mismatch requires requalification.

## Brazil: broad letter and local attachment are different

[Anvisa alert 5172](https://consultas.anvisa.gov.br/#/alertas-sanitarios/5172?numeroAlerta=5172), published March 12, 2026 (received Feb. 19), names registration 80102511286, VR Medical as the registration holder and entity responsible for the field action, and Diagnostica Stago S.A.S. as the manufacturer. The regulator lists 14 reported Brazilian jurisdictions, not a lot-by-location distribution, route or quantity. The supplier’s legal name is not evidence of a customs importer role.

Both original attachments downloaded from the alert:
- Manufacturer customer letter (Feb. 2, PDF p. 3): 943,714 bytes, SHA-256 `efcdd30b3b65435f3085051ede8855224727ecaf242818787943f09bb04230ed`. All nine full UDI tuples match the Swiss and Danish copies.
- Brazil affected-product attachment (PDF pp. 1–5): 244,286 bytes, SHA-256 `23d63f70806ece64ef2445990c70ca4980d3ee73d5ae9fda826cb48a13547b12`. It lists 98 repeated table entries but only three distinct lots for the exact registration and reference: 272627, 272742 and 273170. Only 272742 overlaps Taiwan’s two lots. Repeated entries have no quantities or shipment identifiers and are not countable as units, customers, or movements. The broad nine-lot letter does not establish nine lots in Brazil.

Save the official Brazil attachments as `br-ddi-official-letter.pdf` and `br-ddi-official-list.pdf` alongside the two European originals for complete replay.
