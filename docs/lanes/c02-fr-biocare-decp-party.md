# C02 — Exact DECP holder and buyer fields for one French record

**Source-only; one administrative contract-party observation.** The French Ministry's [DAJ essential public-procurement data](https://data.economie.gouv.fr/explore/dataset/decp-2022-marches-valides/) returns one exact record when filtered by both contract `2026F00222` and buyer identifier `13000501000033`. The candidate is distinct from the earlier [UGAP notice and agreement 417384](c-h-boamp-ugap-roles.md), which remains a separately sourced composite role. None of its fields is updated or backfilled by this record.

| Official field | Exact printed value and grain |
| --- | --- |
| `id`, `acheteur_id` | `2026F00222` and `13000501000033` form the selected buyer/contract key. No separate buyer name or jurisdiction inferred. |
| `titulaire_id_1`, `titulaire_typeidentifiant_1` | `84102571100018`, `SIRET`: holder identifier in position 1. This does not show the number of holders or substantiate sole-holder status. |
| `datenotification` | **2026-01-08**. As-filed notification receipt date, not a signature or performance date. |
| `datepublicationdonnees` | **2026-01-11**. As-filed publication of the essential data, not publication of the original tender or a second contract. |

The [official 22 December 2022 reporting order and annex field definitions](https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000046850496) distinguish holder notification and essential-data publication. The separately reviewed [STAGO BIOCARE Sirene exact-key receipt](c02-biocare-sirene-denominator.md) maps SIRET `84102571100018` to SIREN `841025711`. It corroborates the identity key only, not historical registry status, role, effective ownership, a location or operations. The DECP result is an administrative record as published by the ministry, not a signed underlying procurement instrument. Do not infer purchasing, delivery, payment, performance, shipment, import, current agreement, supplier relationship beyond this record, or any new legal/ownership edge. No source values relating to products, technical specifications, prices, supplies, individuals, contacts, street addresses or coordinates were requested with the exact replay.

## Attribution, rights and replay

**Direction des affaires juridiques (DAJ), French Ministry of the Economy**, dataset `decp-2022-marches-valides`, under [Licence Ouverte 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0). The official metadata record itself identifies the publisher and licence. Its dataset modification timestamp `2026-12-03T17:13:11.717000+00:00` is not a modification date for this row. Captured **2026-12-04 UTC**. The prior Sirene commercial-prospecting opposition is separate: use this identifier strictly for administrative evidence, not prospecting, solicitation or lead generation.

The [receipt](../../lanes/c02-fr-biocare-decp-party/receipt.json) pins only allowlisted facts, response SHA-256 and exact URLs. Two ordinary successful API captures per endpoint yielded byte-identical HTTP-decoded JSON pairs: six-field record **236 bytes** and dataset metadata **14,907 bytes**. No raw bytes, supersession or broader match-denominator claim, runtime data, export or map rows. In separate outside-Git directories save the two receipt-listed responses as `exact.json` and `meta.json` (for example, `curl --compressed -fsSL` on the exact URLs). Changed payloads require review.

```sh
lane=lanes/c02-fr-biocare-decp-party
python -B "$lane/replay.py" "$CAPTURE_A"
python -B "$lane/replay.py" "$CAPTURE_B"
DECP_BIOCARE_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```
