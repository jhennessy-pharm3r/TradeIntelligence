# Eleven exact Tcoag device identifier records replayed from original AccessGUDID

All eleven exact **primary DI + public record key** pairs below were already marked held for original-source review in the [December 4 reconciliation](../parity/stago-product-identity-reconciliation.json). Each was fetched twice by primary DI and once by a separate exact public record-key retrieval from the official [NLM Device Lookup API](https://accessgudid.nlm.nih.gov/resources/developers/v3/device_lookup_api). All three response bodies matched byte for byte for each pair. Every reply states TCOAG IRELAND LIMITED as labeler/company, a separate Version or Model, and a null Catalog Number. No name-only pair was used. [Machine receipt](../../lanes/d-j-udi-tcoag-reagent-replay/receipt.json) pins the exact pairs, labeler, source label, version date, distribution status as filed, original response hashes and scope. This is original-source review of existing held keys, not an update to canonical or global product counts.

| Primary identifier | Brand as filed | Version or Model | Public version date | Reported U.S. label record status |
| --- | --- | --- | --- | --- |
| [05391521420251](https://accessgudid.nlm.nih.gov/devices/05391521420251) | TriniCLOT™ PT Excel S 20 mL | T1103 | 2018-07-06 | In distribution per record; no end date |
| [05391521420268](https://accessgudid.nlm.nih.gov/devices/05391521420268) | TriniCLOT™ PT Excel S 6 mL | T1104 | 2018-07-06 | In distribution per record; no end date |
| [05391521420282](https://accessgudid.nlm.nih.gov/devices/05391521420282) | TriniCLOT™ PT Excel 6 mL | T1106 | 2026-01-07 | Not in distribution; end date 2022-03-20 |
| [05391521420299](https://accessgudid.nlm.nih.gov/devices/05391521420299) | TriniCLOT™ aPTT S 10 mL | T1201 | 2018-07-06 | In distribution per record; no end date |
| [05391521420305](https://accessgudid.nlm.nih.gov/devices/05391521420305) | TriniCLOT™ aPTT S 3 mL | T1202 | 2026-01-07 | Not in distribution; end date 2024-12-14 |
| [15391521420319](https://accessgudid.nlm.nih.gov/devices/15391521420319) | TriniCLOT™ aPTT HS 10 mL | T1203 | 2018-07-06 | In distribution per record; no end date |
| [15391521420326](https://accessgudid.nlm.nih.gov/devices/15391521420326) | TriniCLOT™ aPTT HS 3 mL | T1204 | 2018-07-06 | In distribution per record; no end date |
| [15391521420395](https://accessgudid.nlm.nih.gov/devices/15391521420395) | TriniCLOT™ Factor VII | T1507 | 2018-07-06 | In distribution per record; no end date |
| [15391521420418](https://accessgudid.nlm.nih.gov/devices/15391521420418) | TriniCLOT™ Factor IX | T1509 | 2018-07-06 | In distribution per record; no end date |
| [15391521420814](https://accessgudid.nlm.nih.gov/devices/15391521420814) | TriniCLOT™ Thrombin Time 1ml | T1411 | 2018-07-06 | In distribution per record; no end date |
| [15391521420821](https://accessgudid.nlm.nih.gov/devices/15391521420821) | TriniCLOT™ Thrombin Time 4ml | T1414 | 2018-07-06 | In distribution per record; no end date |

An independent recapture on December 9, 2026 at 00:40 UTC made one ordinary request per primary DI to the original NLM endpoint. All eleven response sizes and SHA-256 hashes matched the dated receipt exactly. This verifies the archived evidence without promoting the underlying distribution statements to present-day market authorization.

## Differences to preserve

- TriniCLOT **PT Excel S** T1103/T1104 is not **PT Excel** T1106. The latter's recorded distribution end date is March 20, 2022; its January 2026 record revision is not the end date.
- **aPTT S** T1201 and T1202 differ by pack and recorded distribution status. T1202's recorded U.S. distribution end is December 14, 2024; its January 2026 revision is separate. **aPTT HS** T1203/T1204 is not aPTT S. The [manufacturer's catalogue](https://www.tcoag.com/fileadmin/user_upload/PDF/Reagents/Catalogue_TCoag_2024-Web.pdf#page=7) additionally names T1212 as aPTT S **5 mL**, not T1202 **3 mL**. The catalogue does not establish replacement, equivalence or current U.S. distribution for T1212.
- [Tcoag's catalogue](https://www.tcoag.com/fileadmin/user_upload/PDF/Reagents/Catalogue_TCoag_2024-Web.pdf) separately supports the labelled ordering codes T1103/T1104 (PDF p. 6), T1201/T1203/T1204 (p. 7), T1411/T1414 (p. 8) and T1507/T1509 (p. 9). The exact catalogue PDF was received twice with identical bytes, SHA-256 `48282018996a51a4beb075b56b33313b370a45482e88591294ac20b52f52c2fa`. Ordering code and U.S. version/model match for these named pairs, but this does not populate the U.S. Catalog Number field.
- The Brazilian snapshot carries the matching broad names in IDs 81457600009, 00012, 00016, 00017, 00018, 00019 and 00022 (each suffix after 814576). It does not print these U.S. primary DIs or pack-level identifiers. No cross-market SKU identity, Brazil status, trade, manufacturing site, or active authorization follows. The FDA Destiny Max instrument decision is not a reagent's clearance. Vietnam-hosted declaration and letter links were discoverable but direct original downloads returned HTTP 503 and were not used as evidence.

The source replay does not redistribute the original responses or catalogue. The separate Product 360 reader shows selected facts for these 11 records without changing canonical rows, exports or portfolio counts. Public version and reported distribution are attributes of the specific NLM record, not confirmation of sales, shipments or a worldwide withdrawal. Retrieved December 8, 2026 UTC.
