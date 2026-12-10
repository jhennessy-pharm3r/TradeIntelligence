# Asserachrom HPIA: exact device identity across EUDAMED and U.S. records

The December 9, 2026 [European Commission device extract](https://api.datalake.sante.service.ec.europa.eu/eudamed-udi-full?format=csv&api-version=v1.0) prints one exact Asserachrom HPIA record for manufacturer **Diagnostica Stago (FR-MF-000017089)**, **REF 00615**, primary DI **03607450006155**, basic identifier **B-03607450006155**. The full-extract replay checked the exact DI and manufacturer/reference pair.

| Original U.S. source | Exact join | Bounded interpretation |
| --- | --- | --- |
| [AccessGUDID, 03607450006155](https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di=03607450006155) | DI **03607450006155** and submission **K003767**. The NLM record prints **00615** as the version/model number; its separate catalogue field is null. | Identifies the U.S. device record. The company name as filed is DIAGNOSTICA STAGO. |
| [FDA, Z-1084-2026](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRes/res.cfm?id=217753) | FDA event **98163** independently prints REF **00615**, DI **03607450006155**, lot **271288** and **K003767**. | Joins to the existing recall record. Neither device register expands the affected lot or country scope. |
| [FDA premarket record K003767](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPMN/pmn.cfm?ID=K003767) | Same submission number; named applicant is Diagnostica Stago, Inc. FDA records the substantial-equivalence decision on **February 12, 2001**, separate from receipt on **December 6, 2000**. | Historical decision at product/application grain. The DI join is via NLM and the recall, not a device identifier printed in the 2001 decision. |

This supplements the [existing FDA, Canadian and Danish notice comparison](j-i-asserachrom-00615-exact-lot-comparison-2026-12-09.md) without adding a recall, country-lot assignment, shipment, facility role, or current market status. The [MHRA index](https://www.gov.uk/drug-device-alerts/field-safety-notices-for-05-09-january-2026#diagnostica-stago-asserachrom-hpia) lists an Asserachrom HPIA notice, but its exact lot is not verified here and is not joined to this comparison.

The [source receipt and replay](../../lanes/d-i-eudamed-asserachrom-hpia-20261210/receipt.json) keep original locations and hashes. Only factual identity, lot and dated decision fields are retained. No raw documents or clinical text are redistributed and canonical/runtime files do not change.
