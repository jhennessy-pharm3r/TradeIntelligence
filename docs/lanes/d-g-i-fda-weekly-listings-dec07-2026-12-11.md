# FDA weekly listing refresh: exact Stago dRVV listing, with older model records kept separate

Seven public [FDA registration and listing archives](https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/establishment-registration-and-medical-device-listing-files-download) were acquired twice. Both byte captures matched; all seven members were read through ZIP CRC validation. The members are packaged **December 7, 2026**, in unzoned archive metadata. That is not a listing, role, trade, or effective date.

## What changed

| Measure | Pinned November 30 package | December 7 package |
| --- | ---: | ---: |
| Scoped FEIs with an exact facility-address registration key | 7 of 10 | 7 of 10, same exact pair set |
| Additional candidate FEIs matched in the aligned FEI field | 0 of 30 | 0 of 30 |
| Registration listing IDs / public archive FILE IDs | 288 / 286 | 289 / 287 |
| Distinct literal establishment/name/code/application tuples | 386 | 388 |
| Positive scoped manufacturer/importer reporting pairs | 4 of 49 | 4 of 49; same per-direction counts, overlap counts and union counts |

The existing published index still matches 384 literal tuples. Two pre-existing K895255 decimal-string differences remain deliberately separate. The two additional literal tuples belong to **one** newly observed listing key **1037823**, FILE key **1151127414**. The source records label it **STA®-Staclot® dRVV Screen** and **STA®-Staclot® dRVV Confirm**, with exact application **K263879**, product code **GIR**, and FEI **2245451**. The exact listing’s establishment type is **11, Complaint File Establishment**, from the FDA publisher’s field definitions. It is not a manufacturing, shipment or importer-of-record claim. One width-mismatched Registration row is quarantined outside the exact cohort; it is not repaired or treated as a valid observation.

The earlier four positive registration reporting pairs reproduce the same measured counts, not cross-week identity of every raw FILE key. They remain as-filed reporting observations rather than completed trade. Three previously unmatched FEIs and candidate-only counterparties remain unverified as identities.

## What the decision, registry and catalogue do not yet connect

- [FDA review K263879, page 1](https://www.accessdata.fda.gov/cdrh_docs/reviews/K263879.pdf#page=1) confirms the exact decision and separate analyzer K212183. The review bytes match the prior accepted original. [The indexed summary exclusion](d-i-fda-k263879-2026-12-10.md) remains in place.
- The three direct NLM records for [Screen 5](https://accessgudid.nlm.nih.gov/devices/13607450003335), [Confirm](https://accessgudid.nlm.nih.gov/devices/13607450003342) and [Screen 2](https://accessgudid.nlm.nih.gov/devices/13607450003397) each print **K061805**, the separately documented earlier application. Their public NLM model strings **00333**, **00334**, and **00339** agree with the corresponding variant-level catalogue references on [Stago’s 2025 North American catalogue, PDF page 36, printed page 35](https://www.stago-us.com/sites/stago_us/files/2025-03/2025%20DSI%20Product%20Catalog%20-%20NA_PROM_24_0112.pdf#page=36). The NLM catalogue-number field itself is blank in all three records; primary and unit-of-use DIs are separate.
- The December 7 K263879 listing does not print a Screen 2 versus Screen 5 variant, catalogue number, or device identifier. Do not transfer the older model/DI references to K263879 or promote a dated catalogue and source listing into an assertion of current availability or import activity.

This is a source-only audit, not an update to the canonical register, device models, public counts, material evidence, or trade conclusions. The receipts retain factual fields, exact source paths, hashes and logical record locators only. Raw archives, personal fields and original documents are not redistributed.

Replay from the lane directory using Python and Poppler:

```sh
python -B replay.py CAPTURE_DIRECTORY REPOSITORY_ROOT --expect weekly-receipt.json
python -B replay-related-records.py CAPTURE_DIRECTORY --expect related-receipt.json
python -B -m unittest -v test_replay.py
```
