# C/B/I: French Sirene establishment-identity receipt

[Master issue claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7333130457) · branch `dot/fr-sirene-establishment-scope-receipt` · base `bf31e75f7721e8c7053bfb0953cc959d9b785b00`. Source-only; not runtime, canonical or deployment evidence.

## Accepted facts and grain

Four distinct exact-key requests, each repeated across two captures (eight HTTP 200 responses total): three SIRET observations and one common SIREN legal-unit observation. Each SIRET query returned exactly one target row nested under the same SIREN; duplicated outer legal-unit metadata across those three queries was checked for consistency, not counted again. No target row was rejected or deduplicated. The key is SIRET, never the street or commune; no evidence for unqueried establishments. No runtime rows published.

| SIRET (NIC = last 5 digits) | Registered municipality | Registry creation date | NAF 2008 | NAF 2025 |
| --- | --- | --- | --- | --- |
| 30515140900094 | Gennevilliers | 2006-01-01 | 21.20Z | 21.20Y |
| 30515140900128 | Gennevilliers | 2012-05-01 | 82.19Z | 82.10Y |
| 30515140900144 | Taverny | 2023-07-17 | 72.19Z | 72.10H |

All three are reported as secondary establishments of legal unit SIREN `305151409`, DIAGNOSTICA STAGO, legal-form code `5710` (SAS); the legal unit itself has two separately reported NAF edition codes, not site evidence. The two Gennevilliers keys' registered labels share Avenue Louis Roche but differ in the original strings. The projection does not export street numbers, building labels, raw addresses or coordinates. It does not resolve physical site co-location/separation, geographies beyond registered municipality, FEI matches, ownership, relationships or trade. Creation date is a registry date, not inauguration, operations, or code effective date. The SIREN response's date field was not admitted as a founding date; the Annuaire page does not supply one. [Insee explains the SIRET format](https://www.insee.fr/fr/metadonnees/definition/c1841) and [NAF transition](https://www.insee.fr/fr/information/8181066): at capture the 2008 revision was in use, and NAF 2025 advance codes were exposed before the 2027-01-01 nomenclature transition. Neither edition proves actual work at a site.

## Provenance and permissions

Pinned originals are the four [DINUM public API](https://recherche-entreprises.api.gouv.fr/docs/) response bodies listed with exact URLs, original-byte SHA-256s and keyed JSON locators in [receipt.json](../../lanes/c-b-i-fr-sirene/receipt.json); captured 2026-12-02 at 02:44:24Z and again at 02:44:49Z (request starts). Both captures matched byte-for-byte. The exact three Annuaire establishment routes and one legal-unit route are recorded as indexed audit locators only. The officially indexed rendered pages corroborate the three SIRETs, dates, establishment type and codes; direct unauthenticated HTML retrieval returned repeat same-URL redirects and those bodies were not captured or hashed. No claim about independent data suppliers or a version of the live HTML. The [Annuaire source inventory](https://annuaire-entreprises.data.gouv.fr/donnees/sources) credits Insee and the [Sirene underlying dataset](https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret) declares Licence Ouverte / Open Licence 2.0. That licence statement applies to the source data, not arbitrary HTML or other datasets included in the API. Only selected corporate register facts and provenance are retained; no original files, narrative, contact or personal fields, registry administrative status, names of materials, operational descriptions or claims of current activity.

## Reproduction and next step

Download only the four URLs in the receipt into a temporary private directory as `<queryKey>.json`, using ordinary HTTPS, and do not commit the bodies. Then:
```sh
python -B lanes/c-b-i-fr-sirene/replay.py "$RAW_DIR" | cmp - lanes/c-b-i-fr-sirene/receipt.json
SIRENE_TEST_ORIGINAL_DIR="$RAW_DIR" python -B -m unittest discover -s lanes/c-b-i-fr-sirene -v
```
Replay fails on changed bytes, even if public facts appear identical; retain a separately reviewed capture rather than weakening the pin. CPU-only checks cover exact key/cohort, same-avenue distinct identifiers, duplicate/wrong records, disclosure boundaries, classification/date shapes and no raw projection. Unit tests can run without sources with the original-replay test explicitly skipped; both verified capture directories passed full replay. Open task: independently review exact provenance and minimum fields before considering any source-only integration; an externally supported exact identity key is needed for a future physical-site or FEI join. No application, canonical source/count/export, stage, workflow, deployment, or upstream change.
