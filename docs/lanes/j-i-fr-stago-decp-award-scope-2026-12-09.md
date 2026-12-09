# France: exact Diagnostica Stago DECP award denominator, December 9, 2026

[The French government's Annuaire des Entreprises](https://annuaire-entreprises.data.gouv.fr/entreprise/diagnostica-stago-305151409) identifies 13 exact establishment numbers (nine active, four closed in the directory view) for the legal unit 305151409. [DAJ's conforming-contract dataset](https://data.economie.gouv.fr/explore/assets/decp-2022-marches-valides/) returns 64 records under an exact IN filter over the 13 identifiers in all three holder slots. A separate query using only the headquarters SIRET 30515140900136 returns byte-identical rows; its actual match is position 1 with identifier type SIRET. The publisher labels the dataset modification 2026-12-08, not a row or contract revision date. Both source datasets use [Etalab Open Licence 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0).

The records resolve to 61 unique buyer-ID/contract-ID keys across 17 exact buyer identifiers (not necessarily 17 separate institutions). Notification dates in this set run from 2022-01-10 to 2026-12-01. None of the scoped administrative fields confirms payment, installation, delivery, import, present-day contract status or trading-partner admission. Use for exact administrative evidence only, not prospecting or solicitation. Do not infer coverage beyond the queried publisher snapshots and exact identifiers.

| Buyer ID / case | Distinction |
| --- | --- |
| 13000222300027 / 20259179000000 | Same notification date; rows are published September 24, 2025 (€760,000) and December 16, 2025 (€772,000 with source modification ID 1). Keep both values and don't add them. No signed amendment confirmed. |
| 13000501000033 / 2024F10712 | Flers, two same-date fields: €166,494 and €332,988. Same source and identifiers, with no modification ID or independent agreement that would select a value. |
| 13000501000033 / 2024F11451 | Rouen, two same-date fields: €1,500,000 and €3,000,000. Same source and identifiers; no underlying signed instrument reviewed. |

The [publisher's separately excluded records](https://data.economie.gouv.fr/explore/assets/decp-2022-marches-exclus/) return five rows under the same 13 exact holder keys (slot 1 text, slots 2 and 3 numeric), three nonoverlapping buyer-contract keys. These stay held; publisher quality exclusion isn't a finding of regulatory noncompliance. Earlier snapshots and the original signed instruments were not reconciled. Buyer IDs for the two French Cofrac witness institutions were not found in the conforming results; pooled contracting means this does not prove there was no procurement. Their laboratory evidence is separate.

The exact-ID comparison guards against a false zero from an exploratory prefix query. Replay the six official pinned response files with python replay.py . --output original-receipt-narrow.json. No raw responses, personal fields or prices for held records are shared. No claim yet admitted or pushed.

## Separate earlier reporting schema

The [2019-schema conforming register](https://data.economie.gouv.fr/explore/assets/decp-v3-marches-valides/) yields 18 exact buyer/contract keys across 11 buyer IDs, with notifications from October 25, 2018 through March 6, 2023. The queried 13 identifiers return only the same exact headquarters holder in slot 1. There is no exact buyer/contract overlap with the 61 newer-schema keys. The [2019-schema excluded register](https://data.economie.gouv.fr/explore/assets/decp-v3-marches-invalides/) returns zero exact matches under the three typed holder fields, not proof no excluded record exists under another source format.

Record 20192019F0639100, buyer 26300003600032, reports a March 4, 2019 notification and €520,000 for reagents, consumables and maintenance for Stago GENESIA for the Cévennes Gard Camargue hospital group. The reported term is 84 months. [BOAMP buyer identifier 23-133108](https://www.boamp.fr/telechargements/PDF/2023/BOAMP-J-AO_2023_270009/23-133108.pdf#page=1) identifies the same buyer from an unrelated tender, corroborating the identifier only. This historical GENESIA record is not a sthemO order, installation, or a basis to join to the 2025 Nîmes laboratory method changes. It does not state whether or where an instrument was delivered.

Record 2022701301 under buyer 26790001700018 lists €150,000 in the original amount field and €180,000 separately in the modification amount field, without a modification ID. Keep the two fields distinct; do not infer an amendment date, payment or a new award.

The earlier cohort can be replayed with python legacy-replay.py . --output legacy-receipt-narrow.json on the matching original files. It remains visibly distinct from the newer reporting schema; no spending total combines the registers.

## Separate holder coverage

The 2022 records name STAGO BIOCARE SIRET 84102571100018 in seven exact buyer-and-contract keys. Four are the same underlying cases listed for Diagnostica Stago, with BioCare in holder position 2; the case is not rendered or counted twice in the Diagnostica Stago index. Case 2026F00222 remains in its prior administrative reader. Two distinct keys are shown under BioCare: 2822612 names Quantra for the recipient denoted SSA and reports €69,823.56; buyer 26130008100484 / ID 25 describes reagents linked to Stago hemostasis analyzers, without a specific model. [BOAMP 23-88930](https://www.boamp.fr/telechargements/PDF/2023/BOAMP-N-AO_2023_178004/23-88930.pdf#page=1) and [BOAMP 24-3915](https://www.boamp.fr/telechargements/PDF/2024/BOAMP-J-IC-AA_2024_012009/24-3915.pdf#page=1) corroborate the respective buyer identifiers in separate notices; they are not the two awards. These are as-filed holder positions, not a sole-holder finding, subsidiary ownership or a paid amount.

Three exact BIOCYTEX SIRETs returned no holder matches in the four queried datasets. A separate historical AGRO BIO kitchen-sampling record is outside the coagulation-device reader. These source results do not prove the companies had no procurement activity elsewhere.

The four exact shared cases and two additional BioCare records can be replayed with python related-holder-replay.py <holder-response-folder> <same-capture-Diagnostica-all13.json> --out <private-replay-path>.

## RESAH framework use is not an amount correction

[RESAH's first-party offering 2023-R038](https://espace-acheteur.resah.fr/automates-pre-post-analytiques-reactifs-consommables-et-middleware) lists Stago among suppliers in the broader laboratory portfolio and gives a separate offering period from January 17, 2024 through December 31, 2027. It does not disclose the signed Flers or Rouen child contracts publicly. It does not explain the two amounts for either case. Access to market documents is described as member-only; no contact or access request was made. Public secondary presentations disagree and cannot select a value.

The [current RESAH registry seat](https://annuaire-entreprises.data.gouv.fr/entreprise/13000501000033) has a January 1, 2026 creation field; the [earlier seat](https://annuaire-entreprises.data.gouv.fr/etablissement/13000501000025) has a separate December 31, 2025 closure field. The 2024 Flers and Rouen notifications nevertheless appear under the former's SIRET in the captured register. Preserve those exact buyer fields as filed. The current directory does not prove that the same establishment held this role on those 2024 dates or explain why the register uses that key.
