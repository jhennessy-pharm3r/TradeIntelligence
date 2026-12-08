# UK MHRA public registry: Stago-group responsible-person roles

This is a narrow factual audit, not a new runtime or catalogue feed. It complements the [existing MHRA PARD guidance audit](../../docs/lanes/j-i-uk-mhra-pard.md). The role and record totals below were observed December 8, 2026, in four exact [MHRA Public Access Registration Database](https://pard.mhra.gov.uk/manufacturer-search/) manufacturer profiles, using their public search and detail responses. Eight first and second captures matched byte-for-byte. The captured profile's “last updated” is not the date a responsible-person relationship took effect.

| Regulator profile | Country | Responsible person displayed | Registry device group rows | Nested brand-name registration rows |
| --- | --- | --- | ---: | ---: |
| [Diagnostica Stago, 49472](https://pard.mhra.gov.uk/manufacturer-details/49472) | France | Diagnostica Stago UK | 90 | 192 |
| [Tcoag Ireland Ltd, 50493](https://pard.mhra.gov.uk/manufacturer-details/50493) | Ireland | Diagnostica Stago UK | 32 | 50 |
| [HemoSonics LLC, 49616](https://pard.mhra.gov.uk/manufacturer-details/49616) | United States | QbD RepS UK Ltd. | 5 | 11 |
| [BioCytex S.a.r.l, 55622](https://pard.mhra.gov.uk/manufacturer-details/55622) | France | Diagnostica Stago UK | 3 | 3 |

The 130 group and 256 nested registration record IDs reconcile without duplicate IDs across these four views. Some displayed names repeat across different rows; this is not 256 distinct product names, models, SKUs, approvals or an exhaustive UK group portfolio. The role printed is **UK Responsible Person**, not a finding about ownership, an importer of record, purchasing, shipment, an operating site or authorization. In particular, a different responsible person for HemoSonics is not evidence of a trading partner or a shipment.

## Replay and publication boundary

Run `python replay.py ORIGINAL_DIRECTORY OUTPUT_JSON` using the eight byte-pinned original responses in `pins.json`. The originals are not redistributed. The receipt contains only manufacturer and responsible-person identifiers and names, as-filed profile update dates and aggregate counts. It does not copy registry product rows, contact details, logos, GMDN codes, terms or related data. MHRA warns that public registration is not accreditation, certification, approval or endorsement and that GMDN commercial reuse is restricted; [see the guidance](https://www.gov.uk/guidance/register-medical-devices-to-place-on-the-market) and [original registry notices](https://pard.mhra.gov.uk/manufacturer-search/). Device-level admission and redistribution remain on hold pending a separate rights and identity review.
