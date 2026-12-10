# sthemO DDi M: exact EU device identity and one lot in two hosted notices

The December 9, 2026 [European Commission device extract](https://api.datalake.sante.service.ec.europa.eu/eudamed-udi-full?format=csv&api-version=v1.0) contains one exact match for **sthemO DDi M, REF 01234**, Diagnostica Stago **FR-MF-000017089**, primary device ID **03607450012347**, basic device identifier **36074509DDI00054J**. The audit checked both the exact primary identifier and the exact manufacturer/reference pair across all 8,156,374 source rows.

| Original source, page 1 | Printed notice date | Manufacturer action | Exact recorded scope |
| --- | --- | --- | --- |
| [Germany, BfArM-hosted letter 35007-26](https://www.bfarm.de/SharedDocs/Kundeninfos/DE/08/2026/35007-26_kundeninfo_de.pdf?__blob=publicationFile#page=1) | July 29, 2026 | RC-26-0038 | REF 01234, lot 275386 |
| [Netherlands, IGJ-hosted letter FAME-2607-01052](https://www.igj.nl/site/binaries/site-content/collections/documents/fsn-2026/11/18/diagnostica-stago-sthemo-ddi-m/fame-2607-01052-diagnostica-stago-sthemo-ddi-m.pdf#page=1) | July 31, 2026 | RC-26-0038 | REF 01234, lot 275386 |

The two letters have different dates and files but the same manufacturer action and full product/lot tuple. Both show the device identifier as **3607450012347**. Adding the leading zero for a 14-digit comparison gives the exact EU primary ID, without changing the printed source value. Both also print the same manufacture and expiry dates for this lot. This is one manufacturer action in two hosted notices, not two recalls or evidence of shipment routes, local quantities, current availability or country-by-country distribution.

The December 10 [exact U.S. AccessGUDID lookup](https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di=03607450012347) returned no row. This does not establish U.S. authorization status. The separately checked [FDA record Z-1585-2026](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRES/res.cfm?id=218462) prints **REF 00515 / DI 03607450005158**, not REF 01234. Do not join that FDA record by the shared DDi name.

The two official PDFs were each retrieved twice with matching bytes. The [source receipt](../../lanes/d-i-eudamed-sthemo-ddi-m-20261210/receipt.json) records public originals and hashes. This audit adds no runtime records or canonical findings. It reproduces only factual identifiers, dates, role and scope; it does not redistribute the PDFs or clinical text.
