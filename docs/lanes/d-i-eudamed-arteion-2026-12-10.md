# Artéion: two EU records for one primary device ID

The 9 December 2026 [European Commission public device extract](https://api.datalake.sante.service.ec.europa.eu/eudamed-udi-full?format=csv&api-version=v1.0) contains two records under manufacturer ID **FR-MF-000035476**, ARTEION S.A.S. Both report primary device ID **03760356780021**. Keep the original names, reference fields and groupings on separate rows; count one distinct primary device ID.

| Name in source | Reference field | Basic UDI field | Raw legislation code |
| --- | --- | --- | --- |
| sthemA 801 / HERA | 58879 / 21302126 | B-03760356780021 | -55 |
| sthemA 801 | 58879 | 376035678HAEMA0001XY | -198 |

[Stago’s affiliate contact list, p. 1](https://www.stago.com/media/280/#page=1), names Artéion and prints its Paris address. The [French public registry](https://annuaire-entreprises.data.gouv.fr/entreprise/511603987) identifies Artéion SAS as SIREN 511603987 and distinguishes its registered seat, SIRET 51160398700021, from other establishments. Neither source establishes a manufacturing site for the device or a current ownership percentage.

[CHU Angers’ HERA-QUALI page](https://www.chu-angers.fr/etudes/hera-quali) names Artéion as the sponsor and gives 25 January 2024 and 25 December 2028 as the study dates (page updated 25 August 2026). It does not print the model/reference identifiers above. Keep it as separate research evidence, not a procurement, installation or device-ID match. The 10 December exact [AccessGUDID lookup](https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di=03760356780021) returned HTTP 404. That result is limited to the exact query, not a finding about U.S. authorization.

This source audit does not change the four existing Product 360 EU comparisons or their three-manufacturer denominator. It does not add a canonical product, market authorization, recall, shipment or runtime asset.
