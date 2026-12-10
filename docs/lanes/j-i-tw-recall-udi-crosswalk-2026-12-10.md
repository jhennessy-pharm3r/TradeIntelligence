# Taiwan and U.S. device identifier cross-check, plus December 10 licence refresh

Three exact identifiers and matched model text are present in the [Taiwan FDA UDI snapshot](https://data.gov.tw/dataset/151955) and [NLM/FDA AccessGUDID](https://accessgudid.nlm.nih.gov/). The Taiwan field is Basic DI and the U.S. field is Primary DI. A literal match does not equate the two jurisdictions' regulatory records or put a historical recall lot in Taiwan.

| Catalogue context | Taiwan licence as filed | Taiwan Basic DI and NLM Primary DI |
|---|---|---|
| 00675 | 衛署醫器輸字第021232號 | [13607450006756](https://accessgudid.nlm.nih.gov/devices/13607450006756) |
| 00678 | 衛署醫器輸字第021232號 | [03607450006780](https://accessgudid.nlm.nih.gov/devices/03607450006780) |
| 00600 | 衛署醫器輸字第021933號 | [03607450006001](https://accessgudid.nlm.nih.gov/devices/03607450006001) |

Four source licence rows represent two licence keys. The applicant and manufacturer are the ones printed in Taiwan's register, not proven customs or site roles. The two U.S. recalls for 00675/00678 print their primary DIs; for 00600 the U.S. recall link remains catalogue/model context only. The 00594 negative control and the U.S. unit-of-use 03607450006759 were not present as literal DIs in the 691,565-row Taiwan UDI export used here; that does not establish absence from Taiwan.

## Licence export changes

The [December 10 TFDA licence export](https://data.gov.tw/dataset/9576) contains 105,388 rows. Restricting the cohort to the same two exact manufacturer names as the prior audit yields **121 rows for 61 licence keys**, compared with 119 rows and 60 keys in the prior snapshot. The only addition is **衛部醫器輸字第039044號**, two official rows under one key, with a filed issue date of **2026-11-03**, a change date of **2026-12-04**, and a printed expiry of **2031-11-03**. The receipt retains the exact regulatory product name as filed, separately from any future approved catalogue cross-reference. A repeat of QSD4951 within one row is not four permits. The older byte-identical Taiwan UDI snapshot has no exact join for this added key; this does not establish that no UDI exists. Do not infer current availability, Taiwan shipment, customs importer or manufacture at a particular site.

The Taiwan Food and Drug Administration published the inputs on Taiwan's Government Open Data Platform under [Government Open Data License v1.0](https://data.gov.tw/license). NLM/FDA data are attributed to [AccessGUDID](https://accessgudid.nlm.nih.gov/terms); neither source endorses this comparison. This is source-only and adds no public runtime or canonical findings. No original bulk byte payloads, GMDN, D&B, clinical, or contact details are included. To reproduce, run `python replay.py <Taiwan capture directory> <#676 receipt JSON> <prior Taiwan source-projection JSON>`; exact capture digests and logical source ordinals are in the new receipt.
