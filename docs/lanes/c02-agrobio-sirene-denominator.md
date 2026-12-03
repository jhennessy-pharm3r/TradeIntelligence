# C02 — exact AGRO BIO French Sirene records

**Source-only.** France DINUM's [exact SIREN query](https://recherche-entreprises.api.gouv.fr/search?q=304578438) fixes AGRO BIO to SIREN **304578438** and reports **two establishment records, one administratively open**. The [public Annuaire index](https://annuaire-entreprises.data.gouv.fr/entreprise/304578438) was used only to discover selectors. Two independently retrieved exact nested SIRET records reconcile the denominator to **one A and one F**, not two physical facilities. Repeated outer counts across those results were treated as one legal-unit count.

| Exact SIRET | Role shown | Registry creation | Administrative code at capture | Registry closure | Coverage disposition |
| --- | --- | --- | --- | --- | --- |
| 30457843800018 | Secondary establishment | 1975-01-01 | F | 2021-01-08 | Newly verified historical identifier |
| 30457843800026 | Registered seat | 1997-11-03 | A | Not supplied | Previously verified seat; not a new identity |

The [previous roster reconciliation](b-c-h-organization-facility-eligibility.md) supported the exact 00026 seat for STAGO-012 but did not establish a bridge to STAGO-019. The exact 00018 identifier previously served only as a wrong-peer test in that seat-only replay; it was not a sourced establishment row. This review does not create a STAGO-019 link. The overlapping registry dates do not establish a move, a physical location, ownership, ownership effective dates, operating years, an actual cessation of operations, activity types, an FEI, or import/shipment relationships. The existing seat remains distinct. No added runtime, export, maps, or canonical records.

## Public scope and date precision

Both normal HTTPS passes retrieved all three matching selectors: six HTTP 200 responses and three byte-identical pairs. The [receipt](../../lanes/c02-agrobio-sirene-denominator/receipt.json) pins the direct request, path, byte count and SHA-256 for each; the raw response bodies are kept out of Git. No addresses, municipalities, coordinates, contact/personal data, or technical/activity information are projected.

The capture date is **2026-12-03 UTC**, distinct from three verbatim, unzoned **outer legal-unit** response strings: `date_mise_a_jour` 2026-12-03T09:07:35, `date_mise_a_jour_insee` 2025-12-06T05:15:44, and `date_mise_a_jour_rne` 2026-10-05T18:04:31. DINUM's pinned index implementation sets the first at index processing. None is an establishment timestamp, as the matched nested records do not supply update times; no field from the separate seat object is substituted. No update or capture field is an operating event. The [DINUM field definitions](https://github.com/annuaire-entreprises-data-gouv-fr/search-api/blob/8141d574062152883fa19f008c472f5f39c0596c/app/doc/open-api.yml#L1696-L1775) and [index implementation](https://github.com/annuaire-entreprises-data-gouv-fr/search-infra/blob/654f1eece7703a730ab42550c507ec3a1d14002c/workflows/data_pipelines/elasticsearch/process_unites_legales.py#L271-L288) are pinned separately.

The legal unit and both nested establishments are publicly diffused (code O). The separate RNE commercial-prospecting opposition flag for **this** legal unit is false in all three captures, not consent. This is scoped to administrative evidence; no prospecting, solicitation, contact reuse or lead generation. Attribute [Insee Sirene](https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret) under [Licence Ouverte 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0) via [DINUM access and privacy terms](https://www.data.gouv.fr/dataservices/api-recherche-dentreprises). The release of this evidence pack does not imply reuse of the original interface response.

```sh
lane=lanes/c02-agrobio-sirene-denominator
python -B "$lane/replay_agrobio.py" "$CAPTURE_A"
python -B "$lane/replay_agrobio.py" "$CAPTURE_B"
AGROBIO_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```

No other legal unit contributes to this denominator. Reconcile a future update against its own exact originals and review rights/vintage before changing the projection or exposing it in the app.
