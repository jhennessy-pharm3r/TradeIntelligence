# Canadian importer archive: additional names and a false match

The Canadian major-importer originals were also screened for Artéion, DiagDev, Agro-Bio, Gosta, sthemO, Gradipore, BioCytex, Tcoag, American Bioproducts, DSB Hemostasis, Holding Group Hemato, HemoSonics International and Synapse Biomedical. This supplementary scan reviews whole tokens and variants in the company-name column; it does not assign group membership. Of 39 report cells, 37 parsed (9,354,785 company-field occurrences across overlapping reports) and two remained empty. These are not counts of distinct companies or shipments.

The only additional literal was **AGRO-BIO CONTROLE INC** (54 occurrences across 23 files). The [GLEIF original legal record](https://api.gleif.org/api/v1/lei-records/549300I4CU6EENH9BW13) identifies **AGRO-BIO CONTRÔLE INC.** as Québec enterprise 1142897280 in Saint-Hyacinthe. The [Québec company's own page](https://agrobiocontrole.ca/) identifies its agricultural and food business. Stago's [Agro-Bio company page](https://agrobio.stago.com/contact-us/) and the [French government record](https://annuaire-entreprises.data.gouv.fr/entreprise/304578438) instead match French **AGRO BIO** (SIREN 304578438, SIRET 30457843800026) at 2 allée de la Chavannerie, La Ferté-Saint-Aubin. These are different legal entities. Do not treat the 54 rows as listings for the French Stago entity or evidence of affiliation, shipments, ownership or group totals. Other names or records are outside this alias check.

Exact source receipts from December 8, 2026:

- GLEIF JSON above: 2,804 bytes, SHA-256 bfebbb1a1c0bd899de222ca1be6e2fb5a74511a416b784ac325f715a776a196c.
- [French government enterprise-search JSON](https://recherche-entreprises.api.gouv.fr/search?q=304578438&per_page=1): 3,519 bytes, SHA-256 e644c0d6b12809a474d12c838262ea4a416d1af09d21a42155aeecbba18c66af.
- [Per-file screening receipt](alternate-name-screen.json). Verify it from the pinned original bytes with python -B replay-alternate-name-screen.py EARLIER_ORIGINALS LATER_ORIGINALS. The receipt retains only aggregate counts and the exact excluded name.

Source: Innovation, Science and Economic Development Canada, Canadian Importers Database. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
