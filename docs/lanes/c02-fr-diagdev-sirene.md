# C02: DIAGDEV, exact French Sirene administrative establishment cohort

The exact official DINUM [SIREN](https://recherche-entreprises.api.gouv.fr/search?q=503645665) lookup returned one publicly diffused **DIAGDEV** legal unit, registry creation **2008-04-07**, with **two establishments, one administratively open**. The unit lookup has a separate seat object, but no nested matches. Independently query and count each exact nested SIRET once, including the seat. None of these exact keys was in the existing TradeIntelligence evidence ledger at baseline `c2fa3bc`. No corporate affiliation is established by this administrative lookup.

| SIRET | Registry seat flag | Registry creation | Administrative state at capture | Registry closure |
| --- | --- | --- | --- | --- |
| [50364566500012](https://recherche-entreprises.api.gouv.fr/search?q=50364566500012) | Non-seat | 2008-04-07 | F, administratively closed | 2013-06-01 |
| [50364566500020](https://recherche-entreprises.api.gouv.fr/search?q=50364566500020) | Registered seat | 2013-06-01 | A, administratively open | Not supplied |

Two reported and two independently replayed exact establishment records: one A, one F, zero unresolved **within this published administrative denominator at capture**. Same-day closure and creation fields do not prove a transfer event. No company-name affiliation, map/address, actual operations, physical-site history, FEI, ownership, trade, procurement, product or shipment inference. No contact, person, classification, item, original body, app, export or canonical records are published by this source-only receipt.

On **2026-12-04 UTC**, the author observed six HTTP 200 responses across two three-selector passes. The three response pairs are identical by bytes; offline replay does not independently prove the HTTP status. The [receipt](../../lanes/c02-fr-diagdev-sirene/receipt.json) keeps exact query URLs, lengths, hashes and locators. Government records are the sole evidence; external discovery references are not evidence or included in the receipt. The fixed legal-unit clocks are separate verbatim, unzoned source fields: index `2026-12-03T10:10:49`, Insee `2025-12-06T07:27:07`, RNE `2026-11-10T13:34:15`. The nested establishment update clocks are unknown; neither the separate seat object nor any parent clock is assigned to either row. Refer to the API field and index definitions in the receipt.

The legal-unit and exact nested SIRET diffusion codes are **O**; RNE opposition to commercial prospecting is explicitly **true**. Use is limited here to sourced administrative verification: no commercial prospecting, solicitation, contact reuse or lead generation. Attribute [Insee Sirene](https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret) under [Licence Ouverte 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0), accessed via [DINUM public API](https://www.data.gouv.fr/dataservices/api-recherche-dentreprises). Recheck source scope and rights on refresh. Private local captures are not part of this branch.

```sh
lane=lanes/c02-fr-diagdev-sirene
python -B "$lane/replay.py" "$CAPTURE_A"
python -B "$lane/replay.py" "$CAPTURE_B"
DIAGDEV_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```
