# C02: STAGO HEALTHCARE French Sirene administrative identity

**Source-only** exact [DINUM legal unit](https://recherche-entreprises.api.gouv.fr/search?q=844852087) and separate [exact nested establishment](https://recherche-entreprises.api.gouv.fr/search?q=84485208700015) lookups. STAGO HEALTHCARE (SIREN **844852087**) reports **one administrative establishment, one administratively open** within this publisher's scope at capture. Exact nested SIRET **84485208700015** is a registered seat, registry creation **2018-12-19**, administrative **A** at capture and no closure date supplied. The parent-only lookup has an outer seat summary and no nested matches; it is not a second record. One reported, one exact checked, one new administrative key and zero unresolved within this scope. The exact company and seat are distinct from STAGO HOLDING and prior independent cohorts. Similar names do not establish an affiliation. No operating site, ownership, association, site transfer, FEI, address, product, procurement or shipment evidence is admitted.

**Source clocks, not operating dates.** Legal-unit registry creation is also **2018-12-19** as filed. Index processing `2026-12-03T10:25:03`, Insee unit update `2025-12-06T10:42:35`, and RNE unit update `2026-09-25T23:04:20` are three separate verbatim and unzoned source fields. No nested establishment clock is published by these results. Do not propagate an outer seat clock to the nested record. See source field and index definitions in the [receipt](../../lanes/c02-fr-healthcare-sirene/receipt.json).

**Rights and proof.** Both unit and nested establishment records carry diffusion code **O**. The separate legal-unit RNE commercial-prospecting opposition flag is explicitly **false** at capture; false is not consent. Scope is public administrative verification, not solicitation, prospecting, contact reuse or lead generation. Attribute [Insee Sirene](https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret), [Licence Ouverte 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0), served via [DINUM](https://www.data.gouv.fr/dataservices/api-recherche-dentreprises). Do not repost originals. On **2026-12-04 UTC** the author observed four HTTP 200 responses, two each per exact selector with two byte-identical pairs. Offline replay independently checks the retained bytes, not the original status codes. No personal, contact, municipal, address, activity, technical or raw fields are projected. No runtime/canonical/export changes.

```sh
lane=lanes/c02-fr-healthcare-sirene
python -B "$lane/replay.py" "$CAPTURE_A"
python -B "$lane/replay.py" "$CAPTURE_B"
STAGO_HEALTHCARE_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```
