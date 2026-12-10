# sthemO DDi: the assay and quality control have separate Malaysian records

The December 9, 2026 [European Commission device extract](https://api.datalake.sante.service.ec.europa.eu/eudamed-udi-full?format=csv&api-version=v1.0) prints two distinct records for Diagnostica Stago, **FR-MF-000017089**. Malaysia’s Medical Device Authority independently lists both exact product names and references, in separate registrations:

| Exact catalogue reference | EU primary and basic device IDs | Malaysian Medical Device Register, row 1 |
| --- | --- | --- |
| **01234**, sthemO DDi M | Primary **03607450012347**; basic **36074509DDI00054J** | [IVDC2498724-186850](https://mdar.mda.gov.my/frontend/web?id=105945&r=carian%2Fview), term printed **October 17, 2024 to October 16, 2029**. The two additional rows repeat 01234 and are part of the same listed kit, not additional products. |
| **01245**, sthemO DDi QC 1&2 | Primary **03607450012453**; basic **3607450CTLS0020QX** | [IVDC8147124-187432](https://mdar.mda.gov.my/frontend/web?id=106371&r=carian%2Fview), term printed **October 23, 2024 to October 22, 2029**. The two additional rows have no identifier in the register. |

Both Malaysian records name **All Eights (M) Sdn Bhd** as authorized representative. The country records join to the EU records by exact name and catalogue reference, not by an EU identifier printed in the Malaysian record. Both original Malaysian page pairs were captured twice on December 10 and reproduced the same selected evidence; each page displayed a December 9 data-update date.

REF 01234 appears in the [existing German and Dutch product safety notices](d-i-eudamed-sthemo-ddi-m-2026-12-10.md) for action RC-26-0038, lot 275386. These Malaysian product registrations do not place that lot in Malaysia, extend that action to REF 01245, or establish a shipment, sale, or operating site. They add product identity and local representative evidence only.

The [source receipt and replay](../../lanes/d-i-eudamed-ddi-malaysia-20261210/receipt.json) keep exact dated fields and capture hashes. Only factual product IDs, registration terms, roles, row counts and scope are retained; original webpages and technical or clinical text remain with the publisher. No app or canonical data change is included here.
