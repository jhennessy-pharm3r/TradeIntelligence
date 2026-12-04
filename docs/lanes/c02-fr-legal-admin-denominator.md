# C02 — Four separate French administrative registry denominators

**Source-only.** Four already verified exact SIRENs were checked in one dated [DINUM Recherche d’entreprises](https://www.data.gouv.fr/dataservices/api-recherche-dentreprises) source family. They are distinct legal units with no common ownership, succession or operating claim in this audit. Prior anchors: [GOSTA and separate STAGO HOLDING](b-c-fr-gosta-legal-identity.md), [ARTEION registry lead](b-c-h-organization-facility-eligibility.md), and [Holding Groupe Diagnostic deposit notices](c02-fr-account-deposit-notices.md). Those source roles are unchanged and not backfilled with new seat data.

| Independent legal unit | Publisher’s total / administratively open | Exact nested SIRETs checked (A / F) | Additional exact keys unresolved |
| --- | ---: | ---: | ---: |
| GOSTA · 401011168 | 3 / 1 | 2 (1 / 1) | 1 |
| ARTEION · 511603987 | 4 / 2 | 1 (1 / 0) | 3 |
| HOLDING GROUPE DIAGNOSTIC · 808514277 | 1 / 1 | 1 (1 / 0) | 0: complete in this source |
| STAGO HOLDING · 989844345 | 3 / 1 | 1 (1 / 0) | 2 |
| **Bounded total** | **11 / 5** | **5 (4 / 1)** | **6** |

Four exact keys were known; one new key verifies the administrative seat of **HOLDING GROUPE DIAGNOSTIC, 80851427700017**, with registry creation 2014-12-12, state A and no closure supplied. The prior/new GOSTA pair remain separate: **40101116800028** (registry creation 2014-04-14, F and closure field 2026-10-28) and **40101116800036** (registered seat, registry creation 2026-10-28, A). The ARTEION seat **51160398700021** is A with registry creation 2011-07-15, and the separate STAGO HOLDING seat **98984434500037** is A with registry creation 2026-05-01. These are administrative fields as captured, not activity start/end, address continuity, issuer or acquisition chronology, coordinates, actual operation, a physical site or a contract. The earlier GOSTA seat history is not a name-effective determination; the ARTEION roster mismatch is not repaired by this check. No reuse of the third-party owning-company hypotheses, and no ownership/market, external partner, FEI or shipment joins.

## Complete evidence at the stated grain only

Four exact SIREN plus five exact SIRET requests, each retrieved twice on **2026-12-04 UTC**: **18 HTTP 200 responses, nine byte-identical pairs**. The [receipt](../../lanes/c02-fr-legal-admin-denominator/receipt.json) pins both denominator evidence and exact nested row locators, lengths and SHA-256. The first legal-unit response repeated the seat object but returned no nested matches; identity/status is counted only once from each separate exact SIRET response. The official Annuaire discovery path had an unresolved redirect loop, so no new selectors or identities were admitted from that path and it was not bypassed. The six additional exact keys remain unresolved as rows, not inferred from source totals or their counts. The fixed legal-unit count does not promise a complete registry nationwide or establish undisclosed overlaps.

The four legal units and five checked establishments explicitly carry public diffusion code **O**. This is separate from RNE commercial prospecting opposition, **true** for GOSTA, HOLDING GROUPE DIAGNOSTIC and STAGO HOLDING, **false** for ARTEION at capture; false is not consent. Do not prospect, solicit, find contacts, re-use contact data or generate leads. Attribute the [Insee Sirene data](https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret) under [Licence Ouverte 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0), via DINUM and its privacy/access terms. No municipal, street, person, activity, identifier other than the scoped legal/establishment keys, or original response body is retained in Git.

The machine receipt preserves the three source-supplied legal-unit clocks separately and without a timezone: DINUM index processing, Insee legal-unit update and RNE legal-unit update. They are neither 2026-12-04 UTC capture nor register creation or closure dates. No nested establishment update is supplied; separate seat-object clocks are not copied. [DINUM field semantics](https://github.com/annuaire-entreprises-data-gouv-fr/search-api/blob/8141d574062152883fa19f008c472f5f39c0596c/app/doc/open-api.yml#L1696-L1775) and [index code](https://github.com/annuaire-entreprises-data-gouv-fr/search-infra/blob/654f1eece7703a730ab42550c507ec3a1d14002c/workflows/data_pipelines/elasticsearch/process_unites_legales.py#L271-L288) are pinned.

```sh
lane=lanes/c02-fr-legal-admin-denominator
python -B "$lane/replay.py" "$CAPTURE_A"
python -B "$lane/replay.py" "$CAPTURE_B"
FR_LEGAL_ADMIN_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```

No runtime, export, canonical data, app or release changes.
