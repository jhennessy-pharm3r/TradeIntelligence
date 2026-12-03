# C02 — BIOCYTEX exact public Sirene administrative denominator

One French legal unit, **BIOCYTEX SIREN 347897985**, independently checked against the public [DINUM exact SIREN result](https://recherche-entreprises.api.gouv.fr/search?q=347897985) and its three individually retrieved SIRETs. The official [Annuaire record](https://annuaire-entreprises.data.gouv.fr/entreprise/347897985) was used only to discover candidate identifiers, not as the proof of admitted row values. This is a separate entity from Diagnostica Stago SIREN 305151409 and does not establish a parent/subsidiary or operational relationship.

The one unit-level denominator of **three registry entries, one administratively open**, reconciles to **one A / two F**. Its repeated outer total is counted once. No rejected entries within this fixed exact-ID set:

| SIRET | Municipality as filed | Creation field | Status at capture | Closure field | Project treatment |
| --- | --- | --- | --- | --- | --- |
| 34789798500029 | ALLAUCH | 1990-06-02 | F | 1992-07-15 | New exact secondary registry key |
| 34789798500037 | MARSEILLE | 1992-07-15 | F | 1992-11-01 | New exact secondary registry key |
| 34789798500045 | MARSEILLE | 1992-11-01 | A | Not supplied | Prior-reviewed registered seat, STAGO-013; not counted again |

The prior [organization reconciliation](b-c-h-organization-facility-eligibility.md) retained only the seat. A same-day predecessor closure and next record creation do **not** establish succession, relocation, operations beginning or ending, or physical identity. No FEI, technical/activity data, ownership, trading role, physical site, or street/coordinates, contacts, or personal data were projected. No runtime/canonical/export admission.

## Provenance and reuse

Both ordinary HTTPS passes retrieved all four exact selectors, totaling eight HTTP 200 responses. Each pair was byte-identical. The [machine receipt](../../lanes/c02-biocytex-sirene-denominator/receipt.json) contains only allowlisted corporate administrative fields, original URLs/locators, hashes and byte counts. Original bodies remain outside Git. Original capture date was 2026-12-03 UTC, separate from the outer legal-unit update strings retained as supplied without offsets: DINUM index field 2026-12-03T09:52:25, Insee field 2025-12-06T08:35:36, RNE field 2026-09-22T16:08:11. Their official API and index implementation references are pinned in the receipt. The DINUM index field is set during index processing according to the published builder. None of the matched nested records gives an update timestamp; no separate seat-object field or unit clock is copied to an establishment.

Attribute [Insee Base Sirene](https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret) under [Licence Ouverte 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0) and [DINUM access terms](https://www.data.gouv.fr/dataservices/api-recherche-dentreprises). Parent and all matched rows show public dissemination O. The distinct RNE prospecting-opposition flag is false in the fixed captures; that does not constitute consent or authorize prospecting, personal data use, or lead generation. The sole use here is administrative evidence verification.

```sh
lane=lanes/c02-biocytex-sirene-denominator
python -B "$lane/replay_biocytex.py" "$CAPTURE_A"
python -B "$lane/replay_biocytex.py" "$CAPTURE_B"
BIOCYTEX_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```

Before integration: independent originals/rights replay, scope-aware coverage audit, and approved UI/CI/release checks. Do not add this cohort to the distinct SIREN 305151409 denominator.
