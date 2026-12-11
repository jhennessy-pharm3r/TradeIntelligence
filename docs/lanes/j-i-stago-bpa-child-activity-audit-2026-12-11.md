# Stago federal agreement obligations and indexed child orders

Checked December 11, 2026 UTC. This is a bounded administrative evidence audit against the exact two USAspending agreement identifiers. Contract vehicles and their child orders are different records. Obligations are commitments, not confirmed payments.

- [Defense Health Agency agreement HT942525A0004](https://www.usaspending.gov/award/CONT_IDV_HT942525A0004_9700/) identifies Diagnostica Stago Inc., UEI ND7MY2A4ZUE9, and describes a blanket purchase agreement for diagnostic supplies. USAspending reports $1,300,000 base and options and $0 direct obligation. The original transaction is signed March 27, 2025 and records $0; the filed performance period begins March 28, 2025 and ends March 27, 2030. No child award was returned by the activity endpoint for this exact agreement. That is not evidence that no orders occurred.
- [VA agreement 36C25726A0032](https://www.usaspending.gov/award/CONT_IDV_36C25726A0032_3600/) returned one exact child, [36C25726N0423](https://www.usaspending.gov/award/CONT_AWD_36C25726N0423_3600_36C25726A0032_3600/), at $28,341.72 obligated. This is the same call already in the existing reader, not a second order. The activity screen includes zero/negative edge cases and does not reconcile or replace the $215,000 USAspending and $141,708.60 SAM parent values.
- The [October 22, 2024 SAM.gov request for information](https://sam.gov/opp/9c46728557ce4f829d8f9f05a41df0a6/view) names STA R Max in its title and carries notice ID HT942525RFIEMZ01. The public structured RFI record has no related notice returned. Keep it separate from the agreement: the agreement API does not print an instrument model or the RFI identifier. No device variant, current operation, site installation, payment, delivery, shipment, import, regulatory authority or completed work is inferred. No appendices or secondary copies were used.

## Original structured records

| Record | SHA-256 |
| --- | --- |
| USAspending award GET for `CONT_IDV_HT942525A0004_9700` | `56dca06b851b1639bb7d208e5202a7eb5ea47716a2a9ac99ca915fe77cdc8718` |
| USAspending transactions POST for the same award | `27974d573e122600f7b6d348ba908c3a9de95fcf6e97054f9f8f2b2830ced296` |
| USAspending IDV activity POST for `CONT_IDV_HT942525A0004_9700` | `8a8bdac42a46425bef55c504a2acfc766744a3c7f29f6e204718fc2f118bf943` |
| USAspending IDV activity POST for `CONT_IDV_36C25726A0032_3600` | `8de24cfce56a61fe45359511cdc4a003e4a1a791b0c2884adac13dcdf3abd2dd` |
| [SAM.gov original structured RFI](https://sam.gov/api/prod/opps/v2/opportunities/9c46728557ce4f829d8f9f05a41df0a6) | `58191fb974713c910808f6451a634aa92595e9fba9e375c96c9a785d7bf43b36` |

[USAspending public API](https://api.usaspending.gov/docs/endpoints): award GET `/api/v2/awards/{generated ID}/`; transactions POST `/api/v2/transactions/` with award_id, limit 25, page 1, sort action_date, order asc; child activity POST `/api/v2/idvs/activity/` with award_id, limit 25, page 1, hide_edge_cases false. Both activity responses returned a complete first page (hasNext false). API results can change; the counts are dated observations. No original corpus, regulated technical procedures, contacts, runtime, canonical claims, exports or release changes.
