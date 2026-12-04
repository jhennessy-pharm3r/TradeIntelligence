# C02 — exact STAGO BIOCARE French Sirene records

**Source-only.** The [earlier BOAMP review](c-h-boamp-ugap-roles.md#separate-legal-name-and-first-party-controls) had already verified the separate legal unit **STAGO BIOCARE, SIREN 841025711**, and its registry creation date **2018-06-29**. This uses that key for the official public French lookup only. It does not add a SIREN/SIRET to a procurement party or assert group ownership or any effective interval.

DINUM's [exact SIREN response](https://recherche-entreprises.api.gouv.fr/search?q=841025711) reports **one establishment, one administratively open** for the publicly indexed unit. The SIREN response lists the separate registered-seat object but no nested matches. Independently querying its [exact SIRET](https://recherche-entreprises.api.gouv.fr/search?q=84102571100018) returns one nested publicly diffused establishment and the same parent counts. The two envelopes do not represent two establishments.

| Exact SIRET | Role as published | Registry creation | Administrative state at capture | Registry closure | Coverage |
| --- | --- | --- | --- | --- | --- |
| 84102571100018 | Registered seat | 2018-06-29 | A, administratively open | Not supplied | One newly verified exact establishment key |

This reconciles **one public record, one A/zero F** within the exact DINUM coverage at capture. It is not a count of physical sites, past closures nationwide, or proof of actual operation, a location, ownership, FEI, a supply relationship, or shipment. The exact SIRET was not a previous tracked observation. No canonical/runtime/export records added. No address, municipality, coordinate, contact, person, activity, technical or raw body content is retained in Git.

## Capture, rights and clocks

The exact legal-unit and establishment selectors were each captured twice on **2026-12-04 UTC**: **four HTTP 200 responses, two byte-identical pairs**. The [receipt](../../lanes/c02-biocare-sirene-denominator/receipt.json) pins the byte length, SHA-256, URL and locator. Synthetic one-digit near misses at legal-unit, seat and nested SIRET positions are rejected independently; tests also reject duplicate or missing nested rows and denominator changes. These are replay controls, not additional official records.

Three distinct outer legal-unit source timestamps are verbatim and unzoned: index processing field `date_mise_a_jour` **2026-12-03T10:19:20**, Insee legal-unit `date_mise_a_jour_insee` **2025-12-06T06:11:53**, and RNE legal-unit `date_mise_a_jour_rne` **2026-09-25T20:53:50**. None is the UTC capture date or a creation, closure or operations event. The separate seat-object timestamp is not copied to the exact nested record; its own update time is not supplied. See [DINUM field definitions](https://github.com/annuaire-entreprises-data-gouv-fr/search-api/blob/8141d574062152883fa19f008c472f5f39c0596c/app/doc/open-api.yml#L1696-L1775) and [index code](https://github.com/annuaire-entreprises-data-gouv-fr/search-infra/blob/654f1eece7703a730ab42550c507ec3a1d14002c/workflows/data_pipelines/elasticsearch/process_unites_legales.py#L271-L288).

The outer legal unit and exact nested establishment each have public diffusion code **O**. The distinct RNE opposition to commercial prospecting for this legal unit is explicitly **true**. This evidence is restricted to administrative verification, with no prospecting, solicitation, contact reuse or lead generation. Attribute the [Insee Sirene dataset](https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret) under [Licence Ouverte 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0), accessed via [DINUM's public API and privacy terms](https://www.data.gouv.fr/dataservices/api-recherche-dentreprises). Do not redistribute original response bodies. Recheck eligibility and exact originals before admitting newer data.

```sh
lane=lanes/c02-biocare-sirene-denominator
python -B "$lane/replay.py" "$CAPTURE_A"
python -B "$lane/replay.py" "$CAPTURE_B"
BIOCARE_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```
