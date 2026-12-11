# FDA weekly check: non-registered importers identified by manufacturers

The FDA’s [registration and listing file layout](https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/establishment-registration-and-medical-device-listing-files-download) describes a third publication alongside its two registered reporting directions: **Non-Registered Importers Identified by Manufacturers**. The [official archive](https://www.accessdata.fda.gov/premarket/ftparea/Non_Reg_Imp_ID_by_Manu.zip) returned byte-identical content on two ordinary downloads. The ZIP member was packaged **December 7, 2026** in unzoned archive metadata.

The seven exact, previously verified facility-address registration keys had **no exact match in the aligned establishment-registration-key field of this file**. The other three historical manufacturer FEIs have no exact weekly registration key, so this screen does not assign them a zero. It does not establish whether an entity has, used, or was required to report non-registered importers.

| Source accounting | Count |
| --- | ---: |
| Nonblank physical records | 59,242 |
| Width-aligned records, including nine with only extra empty trailing fields | 59,141 |
| Width-mismatched physical records held | 101 |
| Width-aligned records with invalid/blank leading key | 13 |
| Scoped key tokens on width-held or invalid-key records | 0 |
| Literal matches under the aligned establishment key | 0 |

The source describes these as pipe-separated files. The replay uses literal pipe columns and records nonaligned physical lines as held, not repaired. The nominal CSV-quote parser was not used for this source because it encountered an overlong field. No held record is a hit or an inferred no-hit. The checks are exact to the seven known keys and the dated copy, not an exhaustive history, shipment record, customs importer-of-record determination, trading-partner assertion or current authorization. The two registered reporting directions previously reproduced stay separate; do not add or subtract this zero as a new reporting population.

To replay, pass the capture directory holding `a.zip`/`b.zip` and the hash-pinned December 7 `Registration.zip` from the [weekly listing audit](d-g-i-fda-weekly-listings-dec07-2026-12-11.md):
```
python -B replay.py CAPTURES DECEMBER7_REGISTRATION_ZIP --expect receipt.json
python -B -m unittest -v test_replay.py
```

Output contains aggregated source counts and already scoped FEIs only. No contact, address, DUNS, FILE key, business name or unregistered-party identity is redistributed. No app, current legal claim, or public findings/export change.
