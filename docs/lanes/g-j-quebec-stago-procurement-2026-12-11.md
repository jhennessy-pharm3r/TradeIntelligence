# Québec public procurement: original Stago Canada records

Source: [Système électronique d’appel d’offres (SEAO), Données Québec](https://www.donneesquebec.ca/recherche/dataset/systeme-electronique-dappel-doffres-seao), [CC BY 4.0](https://www.donneesquebec.ca/licence/#cc-by). This is an audit of published notice/award and contract fields, not of invoices, shipments, customs importer roles, physical installations, or current purchasing relationships.

## Coverage of this audit

- **Legacy XML, 2009 through February 2021:** all 12 annual archives for 2009–2020 and the January/February 2021 packages. The audit scanned 570,267 notice and final-contract rows, finding 58 exact award-supplier observations across 56 notice/tender/seller keys and 12 final-contract observations. Seventeen other mentions were held without an award-supplier claim.
- **JSON, March 2021 through November 2026 plus the week ending December 6:** 71 valid editions, 913,936 release rows, and 22 distinct Stago notice/award pairs across 31 observations. The second February 2025 edition parsed; the first edition was preserved by hash but quarantined because its original bytes were not valid JSON.
- Five notice/tender/seller keys match across the two formats. Do not add the XML notice counts to the JSON award counts; they have different grains. No shipments, imports, or new published findings were inferred.

## What the original records say

[Selected source observations](../../lanes/g-j-quebec-stago-procurement-20261211/selected-examples.json) supply each resource, release and archive-row locator. The original public notice links are the addresses reported by SEAO.

- **CHU Ste-Justine** tender **6174** records Stago Canada Ltée on a CAD **74,000** hemostasis analyzer acquisition signed October 5, 2022. The later source snapshot reports the contract as terminated and gives a recorded end date of October 31, 2024. It does not identify the analyzer model. [Publisher notice](https://seao.gouv.qc.ca/avis-resultat-recherche/consulter?ItemId=64ee2de5-383a-49e5-9a0a-12a6fc7b45ba).
- **CHU Ste-Justine** award **20098646**, tender **1404376**, separately records general laboratory products for CAD **27,659.09**, signed July 30, 2025. The notice release dated October 14 is not the date signed; a repeated register update is not a new contract. No specific catalogue reference is established. [Publisher notice](https://seao.gouv.qc.ca/avis-resultat-recherche/consulter?ItemId=de546c70-957f-4dde-8e79-fa641a68c48b).
- **CHU Ste-Justine** contract **20145749** records CAD **115,800** for service for two STAR MAX analyzers. The title names equipment covered by the service; it does not record two instrument purchases or prove an installation. [Publisher notice](https://seao.gouv.qc.ca/avis-resultat-recherche/consulter?ItemId=54f4f63f-a6a2-4cea-b5a2-dd0a65727a66).
- **CISSS de Laval** award **447526** prints CAD **29,000** in the award amount field and CAD **145,000** in the award total field. A linked contract snapshot prints CAD **130,500** in the contract amount field and a terminated contract status. Keep all three differently labelled values; do not total them or treat any as money paid. [Publisher notice](https://seao.gouv.qc.ca/avis-resultat-recherche/consulter?ItemId=be67af8d-04a9-47e7-b5af-dc773a44b624).
- **Optilab** notice **1433204**, tender **2020-6108-68-80**, identifies the same notice/tender/vendor in the early XML and later JSON. The legacy award amount for Stago Canada Ltée is CAD **1,388,199**. A later JSON contract update prints CAD **2,288,927.99** in the contract amount field. These are two observations of the same procurement, not costs to add together.

## Boundaries and replay

The archive sweep covers released Québec open-data snapshots, not every buy or installation. JSON awards are grouped by provider notice ID and award ID, with release versions retained as observations. Legacy XML names only a notice and reported seller in some editions, so legacy counts use notice number, tender number and exact seller spelling. A cross-format match requires both exact notice and tender identifiers plus the same normalized seller spelling, not product-name similarity. Do not add counts across formats as if they were separate contracts.

The [audit summary](../../lanes/g-j-quebec-stago-procurement-20261211/audit-summary.json), [source pins](../../lanes/g-j-quebec-stago-procurement-20261211/source-pins.json) and offline replay retain package identities, locators, hashes, and schema distinctions. Nineteen catalogue listing sizes differed from the exact original HTTP body sizes; the audit stores both, and qualified those bodies only after their HTTP length, expected resource ID inside the package and publisher licence matched. Malformed packages are separately listed; their rows are not parsed. No raw archives, names of individual contacts, source text, or runtime findings are published in this change.

Reproduce from original downloads using `python lanes/g-j-quebec-stago-procurement-20261211/replay.py /path/to/originals`. Save each original using the corresponding manifest file name, distinguishing duplicate edition names by their resource ID. The replay checks original hashes and fails closed if an archive differs.
